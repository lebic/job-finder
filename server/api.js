/**
 * Endpoints servis par le serveur Vite (dev et preview) :
 *   POST /api/generate-email  → relais vers l'API Claude (clé côté serveur)
 *   POST /api/scrape          → offres lues sur les pages carrière des entreprises
 */
import { readFile } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { ATS, ATS_IDS, parseCareerUrl } from './ats.js'
import { scrapeJsonLd } from './jsonld.js'
import { mapLimit } from './http.js'

const MAX_TARGETS = 40

export function registerApi(server, env) {
  server.middlewares.use('/api/generate-email', jsonHandler((body) => generateEmail(body, env)))
  server.middlewares.use('/api/scrape', jsonHandler(scrape))
  server.middlewares.use('/api/watch/run', runWatchHandler)
  server.middlewares.use('/api/watch', watchHandler)
}

// Une seule veille à la fois : deux exécutions simultanées doubleraient les
// appels sortants et déclencheraient le throttling des sources.
let watchRunning = false

/**
 * Lance la veille à la demande. Rien n'est planifié : aucune requête ne part
 * sans que l'utilisateur ait cliqué.
 */
async function runWatchHandler(req, res) {
  res.setHeader('Content-Type', 'application/json')
  if (req.method !== 'POST') {
    res.statusCode = 405
    return res.end(JSON.stringify({ error: 'Method not allowed' }))
  }
  if (watchRunning) {
    res.statusCode = 409
    return res.end(JSON.stringify({ error: 'Une recherche est déjà en cours.' }))
  }

  watchRunning = true
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
  execFile(
    process.execPath,
    [path.join(root, 'scripts', 'daily.mjs')],
    { cwd: root, timeout: 180000, maxBuffer: 4 * 1024 * 1024 },
    async (err, stdout, stderr) => {
      watchRunning = false
      if (err) {
        res.statusCode = 500
        return res.end(JSON.stringify({ error: String(err.message), log: stdout + stderr }))
      }
      let payload = null
      try {
        payload = JSON.parse(await readFile(path.join(root, 'data', 'daily-latest.json'), 'utf8'))
      } catch {
        /* le log suffit à diagnostiquer */
      }
      res.end(JSON.stringify({ ok: true, log: stdout.trim(), payload }))
    },
  )
}

/**
 * Dernier résultat de la veille quotidienne (`npm run daily`).
 * En lecture seule : le script écrit, l'app affiche.
 */
async function watchHandler(req, res) {
  res.setHeader('Content-Type', 'application/json')
  try {
    const raw = await readFile(new URL('../data/daily-latest.json', import.meta.url), 'utf8')
    res.end(raw)
  } catch {
    res.statusCode = 404
    res.end(
      JSON.stringify({
        error:
          'Aucune veille enregistrée. Lance `npm run daily` (ou attends la prochaine exécution planifiée).',
      }),
    )
  }
}

/** Enrobe un handler : POST + JSON only, erreurs renvoyées proprement. */
function jsonHandler(handler) {
  return async (req, res) => {
    res.setHeader('Content-Type', 'application/json')
    if (req.method !== 'POST') {
      res.statusCode = 405
      return res.end(JSON.stringify({ error: 'Method not allowed' }))
    }
    let raw = ''
    for await (const chunk of req) raw += chunk
    try {
      const result = await handler(JSON.parse(raw || '{}'))
      res.end(JSON.stringify(result))
    } catch (err) {
      res.statusCode = err.status || 500
      res.end(JSON.stringify({ error: String(err?.message || err) }))
    }
  }
}

// ── Rédaction du mail ─────────────────────────────────────────────

async function generateEmail({ system, prompt }, env) {
  const key = env.ANTHROPIC_API_KEY
  if (!key) {
    throw Object.assign(
      new Error(
        "ANTHROPIC_API_KEY absente. Copie .env.example vers .env, ajoute ta clé puis relance `npm run dev`. Le mode template fonctionne sans clé.",
      ),
      { status: 501 },
    )
  }

  const upstream = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: env.ANTHROPIC_MODEL || 'claude-sonnet-5',
      max_tokens: 1500,
      system,
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  const data = await upstream.json()
  if (!upstream.ok) {
    throw Object.assign(new Error(data?.error?.message || 'Erreur API Claude'), {
      status: upstream.status,
    })
  }
  return {
    text: (data.content || [])
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim(),
  }
}

// ── Lecture des pages carrière ────────────────────────────────────

/**
 * Chaque cible est une simple URL de page carrière (ou un couple ATS + slug).
 * On reconnaît l'ATS depuis l'URL quand c'est possible — c'est plus fiable et
 * plus complet que de lire le HTML — et on retombe sur le JSON-LD sinon.
 *
 * @param {{targets: Array<{url?:string, provider?:string, slug?:string, label?:string}>}} body
 */
async function scrape({ targets = [] }) {
  if (!Array.isArray(targets) || !targets.length) return { jobs: [], errors: [] }
  if (targets.length > MAX_TARGETS) {
    throw Object.assign(new Error(`Trop de cibles (max ${MAX_TARGETS}).`), { status: 400 })
  }

  // Concurrence bornée à 4 : on lit des sites d'entreprises, pas une API scalable.
  const settled = await mapLimit(targets, 4, async (target) => {
    const ats = resolveAts(target)

    if (ats) {
      if (!/^[a-zA-Z0-9._-]+$/.test(ats.slug)) throw new Error(`Slug invalide : ${ats.slug}`)
      const jobs = await ATS[ats.provider].fetch(ats.slug)
      return {
        jobs: jobs.map((j) =>
          decorate(j, `${ATS[ats.provider].label} · ${target.label || j.company}`, 'ats'),
        ),
        notes: [],
      }
    }

    const url = String(target.url || '')
    if (!/^https?:\/\//i.test(url)) {
      throw new Error(`URL invalide (elle doit commencer par https://) : ${url || '—'}`)
    }
    const { jobs, notes } = await scrapeJsonLd(url)
    return {
      jobs: jobs.map((j) => decorate(j, `Page carrière · ${target.label || j.company}`, 'jsonld')),
      notes,
    }
  })

  const jobs = []
  const errors = []
  const notes = []
  settled.forEach((r, i) => {
    const t = targets[i]
    if (r.ok) {
      jobs.push(...r.value.jobs)
      notes.push(...r.value.notes)
    } else {
      errors.push({ provider: t.label || t.url || `${t.provider}/${t.slug}`, message: r.error })
    }
  })

  return { jobs, errors, notes }
}

function resolveAts(target) {
  if (target.provider && target.slug && ATS[target.provider]) {
    return { provider: target.provider, slug: String(target.slug) }
  }
  return target.url ? parseCareerUrl(target.url) : null
}

/** Complète les champs que le scoring côté client attend. */
function decorate(job, source, sourceKind) {
  return {
    companyLogo: null,
    ...job,
    source,
    sourceKind,
    tags: job.tags || [],
    contract: job.contract || null,
    remote: job.remote ?? /remote|télétravail|anywhere|à distance/i.test(`${job.location} ${job.title}`),
    salaryText: job.salaryText || job.description || '',
  }
}

export { ATS_IDS, parseCareerUrl }
