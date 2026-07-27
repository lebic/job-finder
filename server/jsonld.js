/**
 * Lecture d'une page carrière quelconque via son JSON-LD.
 *
 * Google exige le format schema.org/JobPosting pour indexer une offre dans
 * Google Jobs : la plupart des pages carrière embarquent donc leurs offres en
 * JSON dans un <script type="application/ld+json">. On lit cette donnée
 * structurée plutôt que de deviner des sélecteurs HTML — c'est stable et ça ne
 * casse pas à la prochaine refonte du site.
 */
import { fetchText, mapLimit, unescapeHtml } from './http.js'

const SCRIPT_RE = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
const MAX_PAGES = 12

/**
 * @returns {{jobs:Array, notes:Array<string>}}
 */
export async function scrapeJsonLd(pageUrl) {
  const html = await fetchText(pageUrl, { headers: { accept: 'text/html' } })

  // Cas simple : la page est une offre (ou en liste plusieurs en JSON-LD).
  const direct = extractPostings(html)
  if (direct.length) {
    return { jobs: direct.map((p, i) => normalize(p, pageUrl, i)), notes: [] }
  }

  // Cas fréquent : page de liste sans JSON-LD, les données sont sur les pages
  // d'offre. On suit ses liens d'offres — un seul niveau, nombre borné.
  const links = candidateJobLinks(html, pageUrl)
  if (!links.length) {
    throw new Error(
      'Aucune donnée JobPosting (JSON-LD) sur cette page, et aucun lien d’offre identifiable. Elle est probablement rendue en JavaScript — utilise plutôt l’URL de son ATS (Greenhouse, Lever, Ashby…) si elle en a un.',
    )
  }

  const visited = links.slice(0, MAX_PAGES)
  const notes = []
  if (links.length > visited.length) {
    notes.push(
      `${new URL(pageUrl).hostname} : ${links.length} liens d’offres trouvés, ${visited.length} lus (limite pour ne pas marteler le site).`,
    )
  }

  const pages = await mapLimit(visited, 3, async (url) => {
    const postings = extractPostings(await fetchText(url, { headers: { accept: 'text/html' } }))
    return postings.map((p, i) => normalize(p, url, i))
  })

  const jobs = pages.filter((r) => r.ok).flatMap((r) => r.value)
  if (!jobs.length) {
    throw new Error(
      `${visited.length} page(s) d’offre visitée(s) depuis cette liste, aucune n’expose de JSON-LD JobPosting. Utilise l’URL de l’ATS de l’entreprise si elle en a un.`,
    )
  }
  notes.push(`${new URL(pageUrl).hostname} : ${jobs.length} offre(s) lue(s) sur ${visited.length} page(s).`)
  return { jobs, notes }
}

function extractPostings(html) {
  const postings = []
  for (const match of html.matchAll(SCRIPT_RE)) {
    let parsed
    try {
      // Certains sites laissent des commentaires HTML autour du JSON.
      parsed = JSON.parse(match[1].replace(/<!--[\s\S]*?-->/g, '').trim())
    } catch {
      continue
    }
    collectJobPostings(parsed, postings)
  }
  return postings
}

const JOB_PATH_RE = /(job|career|vacanc|offre|emploi|position|opening|hiring|stelle)/i

/**
 * Liens de la page qui ressemblent à des pages d'offre (même domaine).
 * Les pages de détail ont un slug long et descriptif ; les liens de navigation
 * (« /jobs », « /careers ») sont courts. On trie donc du plus détaillé au moins
 * détaillé pour que la limite de pages tombe sur les liens les moins probables.
 */
function candidateJobLinks(html, pageUrl) {
  const base = new URL(pageUrl)
  const basePath = base.pathname.replace(/\/$/, '')
  const seen = new Set()
  const links = []

  for (const m of html.matchAll(/<a[^>]+href=["']([^"'#]+)["']/gi)) {
    let u
    try {
      u = new URL(m[1], base)
    } catch {
      continue
    }
    if (u.hostname !== base.hostname) continue

    const path = u.pathname.replace(/\/$/, '')
    if (path === basePath || !JOB_PATH_RE.test(path)) continue

    const segments = path.split('/').filter(Boolean)
    const slug = segments[segments.length - 1] || ''
    // Un slug de page d'offre est long et composé ; « /jobs » ou « /careers » non.
    const looksLikeDetail = slug.length >= 8 && (/-/.test(slug) || /\d/.test(slug))
    if (!looksLikeDetail) continue

    const key = u.origin + path
    if (seen.has(key)) continue
    seen.add(key)
    links.push({ key, score: segments.length * 100 + slug.length })
  }

  return links.sort((a, b) => b.score - a.score).map((l) => l.key)
}

/** Parcours récursif : @graph, ItemList, tableaux imbriqués… */
function collectJobPostings(node, out, depth = 0) {
  if (!node || depth > 6) return
  if (Array.isArray(node)) {
    node.forEach((n) => collectJobPostings(n, out, depth + 1))
    return
  }
  if (typeof node !== 'object') return

  const type = node['@type']
  const types = Array.isArray(type) ? type : [type]
  if (types.includes('JobPosting')) {
    out.push(node)
    return
  }
  for (const key of ['@graph', 'itemListElement', 'item', 'mainEntity', 'hasPart']) {
    if (node[key]) collectJobPostings(node[key], out, depth + 1)
  }
}

const UNIT_TO_PERIOD = {
  YEAR: 'year',
  MONTH: 'month',
  WEEK: 'week',
  DAY: 'day',
  HOUR: 'hour',
}

function normalize(p, pageUrl, index) {
  const company = text(p.hiringOrganization?.name) || hostOf(pageUrl)
  const url = text(p.url) || text(p.sameAs) || pageUrl

  return {
    id: `jsonld-${hash(`${url}|${text(p.title)}|${index}`)}`,
    title: cleanTitle(text(p.title), company) || 'Poste sans intitulé',
    company,
    url,
    location: locationOf(p),
    publishedAt: text(p.datePosted) || null,
    description: text(p.description) || '',
    tags: [text(p.occupationalCategory), text(p.industry)].filter(Boolean),
    contract: Array.isArray(p.employmentType) ? p.employmentType[0] : text(p.employmentType),
    salaryStructured: salaryOf(p),
    remote: isRemote(p),
  }
}

/** « [Hiring] Senior Dev @Acme » → « Senior Dev » */
function cleanTitle(title, company) {
  let t = title.replace(/^\s*\[[^\]]*\]\s*/, '')
  if (company) t = t.replace(new RegExp(`\\s*@\\s*${escapeRe(company)}\\s*$`, 'i'), '')
  return t.trim()
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function locationOf(p) {
  const parts = []
  const locs = Array.isArray(p.jobLocation) ? p.jobLocation : [p.jobLocation].filter(Boolean)
  for (const l of locs) {
    const a = l?.address || l
    const bit = [text(a?.addressLocality), text(a?.addressRegion), text(a?.addressCountry?.name) || text(a?.addressCountry)]
      .filter(Boolean)
      .join(', ')
    if (bit) parts.push(bit)
  }

  // Poste ouvert à distance : la zone autorisée est dans applicantLocationRequirements.
  // Certaines annonces y listent 150 pays — on résume au lieu de produire un pavé.
  const reqs = (
    Array.isArray(p.applicantLocationRequirements)
      ? p.applicantLocationRequirements
      : [p.applicantLocationRequirements].filter(Boolean)
  )
    .map((r) => text(r?.name))
    .filter(Boolean)

  if (reqs.length > 6) parts.push(`Remote — ${reqs.length} pays éligibles (${reqs.slice(0, 4).join(', ')}…)`)
  else reqs.forEach((name) => parts.push(`Remote — ${name}`))

  if (!parts.length && isRemote(p)) parts.push('Remote')
  return [...new Set(parts)].join(' / ')
}

function salaryOf(p) {
  const base = p.baseSalary || p.estimatedSalary
  const v = base?.value || base
  if (!v) return null
  const min = Number(v.minValue ?? v.value)
  const max = Number(v.maxValue ?? v.value)
  if (!min && !max) return null
  return {
    min: min || max,
    max: max || min,
    currency: (text(base?.currency) || text(v.currency) || 'EUR').toUpperCase(),
    period: UNIT_TO_PERIOD[String(v.unitText || '').toUpperCase()] || 'year',
  }
}

const isRemote = (p) => String(p.jobLocationType || '').toUpperCase() === 'TELECOMMUTE'

/**
 * Les champs schema.org peuvent être une chaîne, un objet {name} ou un tableau,
 * et contiennent souvent des entités HTML (&amp;) puisqu'ils viennent du HTML.
 */
function text(v) {
  if (v == null) return ''
  if (typeof v === 'string') return unescapeHtml(v).trim()
  if (typeof v === 'number') return String(v)
  if (Array.isArray(v)) return text(v[0])
  if (typeof v === 'object') return text(v.name || v['@value'] || '')
  return ''
}

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return 'Page carrière'
  }
}

function hash(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h).toString(36)
}
