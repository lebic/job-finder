#!/usr/bin/env node
/**
 * Veille quotidienne : interroge les sources, note les offres, et ne signale
 * que ce qui est NOUVEAU depuis la dernière exécution.
 *
 *   npm run daily          exécution normale
 *   npm run daily -- --all réaffiche tout, pas seulement les nouveautés
 *
 * Réutilise le moteur de l'app (scoring, salaire, géo) et y ajoute
 * l'accessibilité du trajet, qui est le critère décisif en frontalier.
 */
import { writeFile, readFile, mkdir } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import config from '../config/watch.config.js'
import profile from '../src/data/profile.js'
import { refreshRates } from '../src/lib/currency.js'
import { enrichJob } from '../src/lib/scoring.js'
import { createCommuteScorer, combineScores } from '../src/lib/commute.js'
import { detectRelocation } from '../src/lib/relocation.js'
import { jobslu } from '../server/providers/jobslu.js'
import { moovijob } from '../server/providers/moovijob.js'
import { ATS, parseCareerUrl } from '../server/ats.js'
import { resetRequestStats, getRequestStats } from '../server/http.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const showAll = process.argv.includes('--all')
const log = (...a) => console.log(...a)

// ── Collecte ──────────────────────────────────────────────────────

async function collect() {
  const jobs = []
  const errors = []
  const expired = []

  // jobs.lu — la seule source luxembourgeoise réellement énumérable
  try {
    const found = await jobslu.search({
      keywords: config.search.keywords,
      userAgent: config.sources?.jobslu?.userAgent,
    })
    jobs.push(...found)
    log(`  jobs.lu           ${found.length} offres`)
  } catch (err) {
    errors.push({ source: 'jobs.lu', message: err.message, skipped: Boolean(err.skipped) })
    log(`  jobs.lu           ${err.skipped ? 'ignorée (non configurée)' : 'échec : ' + err.message}`)
  }

  // Pages carrière des entreprises suivies (ATS)
  for (const target of config.targets) {
    try {
      const ats = parseCareerUrl(target.url)
      if (!ats) throw new Error('ATS non reconnu dans cette URL')
      // On ne télécharge le détail que des annonces plausibles : le filtre de
      // titre évite des dizaines d'appels inutiles chez les gros employeurs.
      const found = await ATS[ats.provider].fetch(ats.slug, {
        titleFilter: config.search.mustMatch,
      })
      jobs.push(...found.map((j) => ({ ...j, source: `${ATS[ats.provider].label} · ${target.label}` })))
      log(`  ${target.label.padEnd(18)}${found.length} offres`)
    } catch (err) {
      errors.push({ source: target.label, message: err.message })
      log(`  ${target.label.padEnd(18)}échec : ${err.message}`)
    }
  }

  // Offres Moovijob suivies à l'unité (détection d'expiration incluse)
  if (config.moovijobWatch?.length) {
    const watched = await moovijob.watch({ urls: config.moovijobWatch })
    let unreachable = 0
    for (const w of watched) {
      if (w.expired) expired.push(w.url)
      else if (w.status === 'unreachable') {
        // Page illisible ≠ offre retirée : on le signale comme une erreur de
        // source, jamais comme une expiration.
        unreachable++
        errors.push({ source: `Moovijob ${w.url.split('/').pop()}`, message: w.error })
      } else jobs.push(w)
    }
    log(`  Moovijob (suivi)  ${watched.length - expired.length - unreachable} en ligne, ${expired.length} retirée(s), ${unreachable} illisible(s)`)
  }

  return { jobs, errors, expired }
}

// ── Filtrage et notation ──────────────────────────────────────────

const FILTERS = {
  countries: ['LU'],
  remote: 'any',
  relocation: 'any',
  currency: 'EUR',
  salaryMin: 0,
  salaryMax: 200000,
  includeUnknownSalary: true,
  minScore: 0,
  sortBy: 'score',
}

function evaluate(jobs) {
  const scoreCommute = createCommuteScorer(config.commute)
  const { mustMatch, exclude, stack } = config.search

  return jobs
    .map((job) => {
      const haystack = `${job.title} ${job.description || ''}`
      if (exclude.test(job.title)) return null
      if (!mustMatch.test(haystack)) return null

      const enriched = enrichJob(
        { tags: [], salaryText: job.description || '', ...job },
        { profile, filters: FILTERS },
      )
      const commute = scoreCommute(job.location, { remote: /remote|télétravail/i.test(haystack) })

      return {
        id: job.id,
        title: job.title,
        company: job.company,
        location: job.location,
        url: job.url,
        source: job.source,
        publishedAt: job.publishedAt || job.postedLabel || null,
        validThrough: job.validThrough || null,
        matchScore: enriched.analysis.score,
        commute,
        score: combineScores(enriched.analysis.score, commute.score, config.commute.weight),
        stack: stack.filter((k) => new RegExp(`\\b${k.replace('.', '\\.')}\\b`, 'i').test(haystack)),
        matchedSkills: enriched.analysis.matchedSkills,
        salary: enriched.analysis.salary,
        relocation: detectRelocation(haystack).status,
        // Titre explicitement front : c'est plus rare et plus précieux ici.
        pureFrontend: /front[- ]?end|react|angular|vue|stencil/i.test(job.title),
      }
    })
    .filter((j) => j && j.score >= config.search.minScore)
    .sort((a, b) => b.score - a.score)
}

// ── État (ce qu'on a déjà vu) ─────────────────────────────────────

async function loadSeen() {
  try {
    return JSON.parse(await readFile(path.join(ROOT, config.output.stateFile), 'utf8'))
  } catch {
    return { firstRun: true, ids: {} }
  }
}

async function saveSeen(seen, offers) {
  const ids = { ...seen.ids }
  const today = new Date().toISOString().slice(0, 10)
  for (const o of offers) ids[o.id] = { firstSeen: ids[o.id]?.firstSeen || today, title: o.title }
  await mkdir(path.join(ROOT, path.dirname(config.output.stateFile)), { recursive: true })
  await writeFile(
    path.join(ROOT, config.output.stateFile),
    JSON.stringify({ firstRun: false, lastRun: new Date().toISOString(), ids }, null, 2),
  )
}

// ── Sortie ────────────────────────────────────────────────────────

async function writeOutputs(payload) {
  const dir = path.join(ROOT, config.output.reportDir)
  await mkdir(dir, { recursive: true })
  await mkdir(path.join(ROOT, 'data'), { recursive: true })

  const html = renderReport(payload)
  const day = payload.date.slice(0, 10)
  await writeFile(path.join(dir, `${day}.html`), html)
  await writeFile(path.join(dir, 'latest.html'), html)
  await writeFile(path.join(ROOT, config.output.latestJson), JSON.stringify(payload, null, 2))
  return path.join(dir, 'latest.html')
}

function notify(count, reportPath) {
  if (!config.output.notify || !count) return
  const msg = `${count} nouvelle${count > 1 ? 's' : ''} offre${count > 1 ? 's' : ''} correspondant à tes critères`
  execFile('osascript', [
    '-e',
    `display notification ${JSON.stringify(msg)} with title "Job Finder" subtitle "Veille quotidienne"`,
  ], () => {})
  log(`\n🔔 Notification envoyée. Rapport : ${reportPath}`)
}

// ── Rendu HTML ────────────────────────────────────────────────────

const esc = (s = '') =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

function renderOffer(o, isNew) {
  const tierClass = { A: 'good', B: 'good', C: 'warn', D: 'bad', unknown: '' }[o.commute.tier] || ''
  return `<article class="offer${isNew ? ' is-new' : ''}">
  <div class="score"><b>${o.score}</b><span>/100</span></div>
  <div class="body">
    <h3>${o.url ? `<a href="${esc(o.url)}" target="_blank" rel="noreferrer">${esc(o.title)}</a>` : esc(o.title)}${isNew ? ' <span class="tag new">nouveau</span>' : ''}${o.pureFrontend ? ' <span class="tag front">front</span>' : ''}</h3>
    <p class="meta">${esc(o.company)} · ${esc(o.location)} · ${esc(o.source)}</p>
    <p class="commute ${tierClass}">🚆 ${esc(o.commute.label)}${o.commute.minutes ? ` — ${esc(o.commute.minutes)}` : ''}${o.commute.how ? `<br><span class="how">${esc(o.commute.how)}</span>` : ''}</p>
    <p class="tags">${o.stack.map((s) => `<span class="tag">${esc(s)}</span>`).join(' ')}
      ${o.salary ? `<span class="tag sal">${o.salary.minEur.toLocaleString('fr-FR')}–${o.salary.maxEur.toLocaleString('fr-FR')} €/an</span>` : ''}
      ${o.validThrough ? `<span class="tag exp">expire le ${new Date(o.validThrough).toLocaleDateString('fr-FR')}</span>` : ''}</p>
    <p class="sub">Match métier ${o.matchScore}/100 · trajet ${o.commute.score}/100${o.matchedSkills.length ? ` · ${esc(o.matchedSkills.slice(0, 6).join(', '))}` : ''}</p>
  </div>
</article>`
}

function renderReport(p) {
  const fresh = p.offers.filter((o) => o.isNew)
  const rest = p.offers.filter((o) => !o.isNew)
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Veille emploi — ${p.date.slice(0, 10)}</title>
<style>
:root{--bg:#f6f8fa;--card:#fff;--bd:#d8dee4;--tx:#1f2328;--dim:#636c76;--ac:#0969da;--good:#1a7f37;--warn:#9a6700;--bad:#cf222e}
@media(prefers-color-scheme:dark){:root{--bg:#0e1116;--card:#161b22;--bd:#2a313c;--tx:#e6edf3;--dim:#9aa7b4;--ac:#4c8dff;--good:#3fb950;--warn:#d29922;--bad:#f85149}}
*{box-sizing:border-box}body{margin:0;padding:24px;background:var(--bg);color:var(--tx);font:15px/1.55 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}
.wrap{max-width:900px;margin:0 auto}h1{font-size:22px;margin:0 0 4px}h2{font-size:14px;text-transform:uppercase;letter-spacing:.05em;color:var(--dim);margin:28px 0 12px}
a{color:var(--ac);text-decoration:none}a:hover{text-decoration:underline}
.sum{color:var(--dim);margin:0 0 20px}
.offer{display:flex;gap:14px;background:var(--card);border:1px solid var(--bd);border-radius:10px;padding:14px 16px;margin-bottom:10px}
.offer.is-new{border-color:var(--ac);box-shadow:0 0 0 1px var(--ac)}
.score{flex:0 0 54px;text-align:center}.score b{font-size:22px;display:block;line-height:1.1}.score span{font-size:11px;color:var(--dim)}
.body{flex:1;min-width:0}h3{margin:0 0 3px;font-size:16px}
.meta{margin:0 0 8px;color:var(--dim);font-size:14px}
.commute{margin:0 0 8px;font-size:13.5px}.commute.good{color:var(--good)}.commute.warn{color:var(--warn)}.commute.bad{color:var(--bad)}
.how{color:var(--dim);font-size:12.5px}
.tags{margin:0 0 6px;display:flex;flex-wrap:wrap;gap:6px}
.tag{font-size:11.5px;padding:2px 8px;border:1px solid var(--bd);border-radius:6px;color:var(--dim)}
.tag.new{border-color:var(--ac);color:var(--ac)}.tag.front{border-color:var(--good);color:var(--good)}
.tag.sal{border-color:var(--good);color:var(--good)}.tag.exp{border-color:var(--warn);color:var(--warn)}
.sub{margin:0;font-size:12.5px;color:var(--dim)}
.note{border:1px solid var(--warn);background:rgba(210,153,34,.1);border-radius:10px;padding:11px 14px;font-size:13.5px;margin-bottom:16px}
footer{margin-top:32px;color:var(--dim);font-size:12.5px;border-top:1px solid var(--bd);padding-top:14px}
</style></head><body><div class="wrap">
<h1>Veille emploi — ${new Date(p.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h1>
<p class="sum">${p.offers.length} offre(s) retenue(s) sur ${p.scanned} collectée(s) · <b>${fresh.length} nouvelle(s)</b> · départ ${esc(config.commute.home)}</p>
${p.expired.length ? `<div class="note">${p.expired.length} offre(s) suivie(s) ont disparu depuis la dernière exécution :<br>${p.expired.map((u) => `<a href="${esc(u)}">${esc(u.split('/').pop())}</a>`).join('<br>')}</div>` : ''}
${p.errors.length ? `<div class="note">Sources en échec : ${p.errors.map((e) => `${esc(e.source)} (${esc(e.message)})`).join(' · ')}</div>` : ''}
${fresh.length ? `<h2>Nouveautés</h2>${fresh.map((o) => renderOffer(o, true)).join('')}` : '<h2>Aucune nouveauté aujourd’hui</h2>'}
${rest.length ? `<h2>Déjà vues (${rest.length})</h2>${rest.map((o) => renderOffer(o, false)).join('')}` : ''}
<footer>Généré le ${new Date(p.date).toLocaleString('fr-FR')} · ${p.requests?.count ?? '?'} appel(s) réseau · sources : jobs.lu, ATS suivis, Moovijob (offres suivies).<br>
Moovijob bloque l’énumération automatique de ses listes : crée une alerte e-mail sur leur site pour la découverte, cette veille ne la remplace pas.</footer>
</div></body></html>`
}

// ── Main ──────────────────────────────────────────────────────────

const t0 = Date.now()
log(`\n▸ Veille du ${new Date().toLocaleString('fr-FR')} — départ ${config.commute.home}\n`)
resetRequestStats()
await refreshRates()

const { jobs, errors, expired } = await collect()
const evaluated = evaluate(jobs)
const seen = await loadSeen()
const offers = evaluated.map((o) => ({ ...o, isNew: !seen.firstRun && !seen.ids[o.id] }))
const fresh = offers.filter((o) => o.isNew)

const payload = {
  date: new Date().toISOString(),
  home: config.commute.home,
  scanned: jobs.length,
  offers: showAll ? offers : offers,
  expired,
  errors,
  newCount: fresh.length,
  requests: getRequestStats(),
  durationMs: 0,
}

payload.durationMs = Date.now() - t0
payload.requests = getRequestStats()
const reportPath = await writeOutputs(payload)
await saveSeen(seen, offers)

log(`\n${jobs.length} offres collectées → ${offers.length} retenues (score ≥ ${config.search.minScore})`)
if (seen.firstRun) log('Première exécution : tout est marqué comme déjà vu, les prochaines ne montreront que les nouveautés.')
else log(`${fresh.length} nouveauté(s)`)
for (const o of fresh.slice(0, 10)) log(`  ★ ${o.score}/100  ${o.title} — ${o.company} (${o.location}) [${o.commute.label}]`)
if (expired.length) log(`\n⚠︎  ${expired.length} offre(s) suivie(s) ont expiré`)
const rq = getRequestStats()
log(`\n${rq.count} appel(s) sortant(s) : ${Object.entries(rq.byHost).map(([h, n]) => `${h}×${n}`).join(', ')}`)
log(`Rapport : ${reportPath}  (${((Date.now() - t0) / 1000).toFixed(1)}s)`)
notify(fresh.length, reportPath)
