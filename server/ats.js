/**
 * Connecteurs ATS : les offres viennent de la page carrière officielle de
 * l'entreprise, via l'endpoint public que son ATS expose pour l'afficher.
 * Pas de clé, pas de scraping HTML, pas de contournement.
 *
 * Chaque connecteur reçoit un `slug` (l'identifiant de l'entreprise dans l'URL
 * de sa page carrière) et renvoie des offres au format normalisé de l'app.
 */
import { fetchJson, fetchText, unescapeHtml } from './http.js'

const yearly = (min, max, currency) =>
  min || max
    ? { min: Number(min) || Number(max), max: Number(max) || Number(min), currency: (currency || 'USD').toUpperCase(), period: 'year' }
    : null

/** greenhouse — boards.greenhouse.io/<slug> */
async function greenhouse(slug) {
  const data = await fetchJson(
    `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`,
  )
  return (data.jobs || []).map((j) => ({
    id: `gh-${slug}-${j.id}`,
    title: j.title,
    company: prettify(slug),
    url: j.absolute_url,
    location: j.location?.name || (j.offices || []).map((o) => o.name).join(', ') || '',
    publishedAt: j.updated_at || j.first_published || null,
    description: unescapeHtml(j.content || ''),
    tags: (j.departments || []).map((d) => d.name),
    contract: null,
    salaryStructured: null,
  }))
}

/** lever — jobs.lever.co/<slug> */
async function lever(slug) {
  const data = await fetchJson(`https://api.lever.co/v0/postings/${slug}?mode=json`)
  return (Array.isArray(data) ? data : []).map((j) => ({
    id: `lever-${slug}-${j.id}`,
    title: j.text,
    company: prettify(slug),
    url: j.hostedUrl || j.applyUrl,
    location: j.categories?.location || '',
    publishedAt: j.createdAt ? new Date(j.createdAt).toISOString() : null,
    description: [j.description, ...(j.lists || []).map((l) => `${l.text}: ${l.content}`), j.additional]
      .filter(Boolean)
      .join('\n'),
    tags: [j.categories?.team, j.categories?.department].filter(Boolean),
    contract: j.categories?.commitment || null,
    salaryStructured: yearly(
      j.salaryRange?.min,
      j.salaryRange?.max,
      j.salaryRange?.currency,
    ),
  }))
}

/** ashby — jobs.ashbyhq.com/<slug> */
async function ashby(slug) {
  const data = await fetchJson(
    `https://api.ashbyhq.com/posting-api/job-board/${slug}?includeCompensation=true`,
  )
  return (data.jobs || []).map((j) => {
    // Ashby renvoie la rémunération dans des « summaryComponents » typés.
    const comp = (j.compensation?.summaryComponents || []).find((c) => c.compensationType === 'Salary')
    return {
      id: `ashby-${slug}-${j.id}`,
      title: j.title,
      company: prettify(slug),
      url: j.jobUrl || j.applyUrl,
      location: [j.location, ...(j.secondaryLocations || []).map((l) => l.location)]
        .filter(Boolean)
        .join(' / '),
      publishedAt: j.publishedAt || null,
      description: j.descriptionHtml || j.descriptionPlain || '',
      tags: [j.department, j.team].filter(Boolean),
      contract: j.employmentType || null,
      salaryStructured: comp ? yearly(comp.minValue, comp.maxValue, comp.currencyCode) : null,
    }
  })
}

/**
 * workable — apply.workable.com/<slug>
 * Deux endpoints publics coexistent selon l'ancienneté du compte : on tente le
 * widget historique puis l'API v3 du job board actuel.
 */
async function workable(slug) {
  const widget = await fetchJson(
    `https://apply.workable.com/api/v1/widget/accounts/${slug}?details=true`,
  ).catch(() => null)

  const jobs = widget?.jobs?.length
    ? widget.jobs.map((j) => ({
        id: j.shortcode || j.id,
        title: j.title,
        url: j.url || j.shortlink,
        location: [j.city, j.state, j.country].filter(Boolean).join(', ') || (j.remote ? 'Remote' : ''),
        publishedAt: j.published_on || j.created_at || null,
        description: [j.description, j.requirements, j.benefits].filter(Boolean).join('\n'),
        tags: [j.department, j.function].filter(Boolean),
        contract: j.employment_type || null,
      }))
    : await workableV3(slug)

  if (!jobs.length) {
    throw new Error(
      `Aucune offre pour le compte Workable « ${slug} ». Vérifie le slug dans l'URL apply.workable.com/<slug>.`,
    )
  }

  return jobs.map((j) => ({
    ...j,
    id: `workable-${slug}-${j.id}`,
    company: widget?.name || prettify(slug),
    salaryStructured: j.salaryStructured || null,
  }))
}

async function workableV3(slug) {
  const res = await fetch(`https://apply.workable.com/api/v3/accounts/${slug}/jobs`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ query: '', location: [], department: [], worktype: [], remote: [] }),
  })
  if (!res.ok) throw new Error(`Workable: HTTP ${res.status} pour « ${slug} »`)
  const data = await res.json()
  return (data.results || []).map((j) => ({
    id: j.shortcode || j.id,
    title: j.title,
    url: `https://apply.workable.com/${slug}/j/${j.shortcode}/`,
    location: [j.location?.city, j.location?.region, j.location?.country]
      .filter(Boolean)
      .join(', ') || (j.remote ? 'Remote' : ''),
    publishedAt: j.published || j.created_at || null,
    description: j.description || '',
    tags: [j.department, j.function].flat().filter(Boolean),
    contract: j.type || null,
  }))
}

/**
 * smartrecruiters — jobs.smartrecruiters.com/<slug>
 *
 * @param {string} slug
 * @param {{titleFilter?:RegExp}} [opts] - quand il est fourni, la description
 *   n'est récupérée que pour les annonces dont le titre passe le filtre. Un
 *   appel réseau par annonce retenue au lieu d'un par annonce publiée : sur un
 *   employeur qui publie 40 postes, ça fait 40 requêtes ou 3.
 */
async function smartrecruiters(slug, opts = {}) {
  const list = await fetchJson(`https://api.smartrecruiters.com/v1/companies/${slug}/postings?limit=100`)
  const postings = (list.content || []).slice(0, 40)
  const wanted = opts.titleFilter
    ? postings.map((p) => opts.titleFilter.test(p.name || ''))
    : postings.map(() => true)

  const details = await Promise.allSettled(
    postings.map((p, i) =>
      wanted[i]
        ? fetchJson(`https://api.smartrecruiters.com/v1/companies/${slug}/postings/${p.id}`)
        : Promise.resolve(null),
    ),
  )

  return postings.map((p, i) => {
    const d = details[i].status === 'fulfilled' ? details[i].value : null
    const sections = d?.jobAd?.sections || {}
    return {
      id: `sr-${slug}-${p.id}`,
      title: p.name,
      company: p.company?.name || prettify(slug),
      url: `https://jobs.smartrecruiters.com/${slug}/${p.id}`,
      location:
        p.location?.fullLocation ||
        [p.location?.city, p.location?.region, p.location?.country].filter(Boolean).join(', '),
      remote: Boolean(p.location?.remote),
      publishedAt: p.releasedDate || null,
      description: ['companyDescription', 'jobDescription', 'qualifications', 'additionalInformation']
        .map((k) => sections[k]?.text)
        .filter(Boolean)
        .join('\n'),
      tags: [p.department?.label, p.function?.label].filter(Boolean),
      contract: p.typeOfEmployment?.label || null,
      salaryStructured: null,
    }
  })
}

/** recruitee — <slug>.recruitee.com */
async function recruitee(slug) {
  const data = await fetchJson(`https://${slug}.recruitee.com/api/offers/`)
  return (data.offers || []).map((j) => ({
    id: `recruitee-${slug}-${j.id}`,
    title: j.title,
    company: j.company_name || prettify(slug),
    url: j.careers_url || j.careers_apply_url,
    location: [j.city, j.country].filter(Boolean).join(', '),
    publishedAt: j.published_at || j.created_at || null,
    description: [j.description, j.requirements].filter(Boolean).join('\n'),
    tags: [j.department, j.category].filter(Boolean),
    contract: j.employment_type_code || null,
    salaryStructured: yearly(j.salary_min, j.salary_max, j.salary_currency),
  }))
}

/** personio — <slug>.jobs.personio.de (flux XML) */
async function personio(slug) {
  const xml = await fetchText(`https://${slug}.jobs.personio.de/xml`)
  const positions = xml.split(/<position>/i).slice(1)
  return positions.map((block, i) => {
    const get = (tag) => {
      const m = block.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'i'))
      return m ? unescapeHtml(m[1].replace(/<!\[CDATA\[|\]\]>/g, '')).trim() : ''
    }
    const id = get('id')
    return {
      id: `personio-${slug}-${id || i}`,
      title: get('name'),
      company: prettify(slug),
      url: id ? `https://${slug}.jobs.personio.de/job/${id}` : `https://${slug}.jobs.personio.de`,
      location: [get('office'), get('subcompany')].filter(Boolean).join(', '),
      publishedAt: get('createdAt') || null,
      description: block.replace(/<[^>]+>/g, ' '),
      tags: [get('department'), get('occupationCategory')].filter(Boolean),
      contract: get('employmentType') || null,
      salaryStructured: null,
    }
  })
}

export const ATS = {
  greenhouse: { label: 'Greenhouse', example: 'boards.greenhouse.io/**stripe**', fetch: greenhouse },
  lever: { label: 'Lever', example: 'jobs.lever.co/**leverdemo**', fetch: lever },
  ashby: { label: 'Ashby', example: 'jobs.ashbyhq.com/**ashby**', fetch: ashby },
  workable: { label: 'Workable', example: 'apply.workable.com/**maboite**', fetch: workable },
  smartrecruiters: { label: 'SmartRecruiters', example: 'jobs.smartrecruiters.com/**Bosch**', fetch: smartrecruiters },
  recruitee: { label: 'Recruitee', example: '**maboite**.recruitee.com', fetch: recruitee },
  personio: { label: 'Personio', example: '**maboite**.jobs.personio.de', fetch: personio },
}

export const ATS_IDS = Object.keys(ATS)

/**
 * Devine l'ATS et le slug depuis une URL de page carrière collée par l'utilisateur.
 * @returns {{provider:string, slug:string}|null}
 */
export function parseCareerUrl(input = '') {
  const raw = input.trim()
  if (!raw) return null
  let u
  try {
    u = new URL(raw.startsWith('http') ? raw : `https://${raw}`)
  } catch {
    return null
  }
  const host = u.hostname.toLowerCase()
  const seg = u.pathname.split('/').filter(Boolean)

  if (host.endsWith('greenhouse.io')) {
    // boards.greenhouse.io/<slug> ou job-boards.greenhouse.io/<slug>/jobs/<id>
    return seg[0] ? { provider: 'greenhouse', slug: seg[0] } : null
  }
  if (host.endsWith('lever.co')) return seg[0] ? { provider: 'lever', slug: seg[0] } : null
  if (host.endsWith('ashbyhq.com')) return seg[0] ? { provider: 'ashby', slug: seg[0] } : null
  if (host.endsWith('workable.com')) {
    if (host.startsWith('apply.')) return seg[0] ? { provider: 'workable', slug: seg[0] } : null
    const sub = host.split('.')[0]
    return sub && sub !== 'www' ? { provider: 'workable', slug: sub } : null
  }
  if (host.endsWith('smartrecruiters.com')) return seg[0] ? { provider: 'smartrecruiters', slug: seg[0] } : null
  if (host.endsWith('recruitee.com')) {
    const sub = host.split('.')[0]
    return sub && sub !== 'www' ? { provider: 'recruitee', slug: sub } : null
  }
  if (host.endsWith('jobs.personio.de') || host.endsWith('jobs.personio.com')) {
    return { provider: 'personio', slug: host.split('.')[0] }
  }
  return null
}

/** stripe-inc → Stripe Inc */
function prettify(slug = '') {
  return slug
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim()
}
