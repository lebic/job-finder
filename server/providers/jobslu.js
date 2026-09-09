/**
 * jobs.lu — job board luxembourgeois.
 * Contrairement à Moovijob, il sert ses pages de résultats aux clients
 * automatisés : c'est notre source énumérable pour le Grand-Duché.
 *
 * Pas de JSON-LD sur ce site : on lit la liste (structure stable
 * `article.job-list-item`) puis la page de détail pour la description.
 */
import { fetchText, mapLimit } from '../http.js'

const BASE = 'https://en.jobs.lu'

const strip = (s = '') =>
  s.replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;?/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()

const pick = (block, re) => {
  const m = block.match(re)
  return m ? strip(m[1]) : ''
}

/** Parse une page de résultats en offres normalisées. */
function parseListing(html) {
  return html
    .split('<article class="job-list-item')
    .slice(1)
    .map((block) => {
      const id = pick(block, /id="job-id-(\d+)"/)
      const title = pick(block, /class="job-title"[^>]*>([\s\S]*?)<\/a>/)
      if (!id || !title) return null
      return {
        id: `jobslu-${id}`,
        source: 'jobs.lu',
        url: `${BASE}/ApplyForJob.aspx?Id=${id}`,
        title,
        company: pick(block, /class="recruiter-name"[^>]*>([\s\S]*?)<\/a>/) || 'Non précisé',
        location: pick(block, /<span class="location">([\s\S]*?)<\/span>/) || 'Luxembourg',
        postedLabel: pick(block, /<span class="date">([\s\S]*?)<\/span>/),
      }
    })
    .filter(Boolean)
}

export const jobslu = {
  id: 'jobslu',
  label: 'jobs.lu',

  /**
   * @param {{keywords:string[], withDescriptions?:boolean}} params
   * @returns {Promise<Array>}
   */
  async search({ keywords = [], withDescriptions = true, userAgent }) {
    // jobs.lu ne publie pas de robots.txt et n'expose pas de flux RSS, mais son
    // serveur ne renvoie la liste des offres qu'aux User-Agent de navigateur.
    // On ne décide pas ça tout seul : sans `userAgent` fourni par la config,
    // la source est simplement désactivée (voir sources.jobslu dans la config).
    if (!userAgent) {
      const err = new Error(
        'source désactivée — jobs.lu ne répond qu’aux User-Agent de navigateur (voir sources.jobslu dans config/watch.config.js)',
      )
      err.skipped = true
      throw err
    }
    const byId = new Map()

    for (const kw of keywords) {
      const html = await fetchText(`${BASE}/Jobs.aspx?Keywords=${encodeURIComponent(kw)}`, { userAgent })
      for (const job of parseListing(html)) {
        // Une offre remontée par plusieurs mots-clés : on garde la trace de
        // tous, c'est un signal de pertinence.
        const existing = byId.get(job.id)
        if (existing) existing.matchedKeywords.push(kw)
        else byId.set(job.id, { ...job, matchedKeywords: [kw] })
      }
      await sleep(700) // on ne martèle pas le site
    }

    const jobs = [...byId.values()]
    if (!withDescriptions) return jobs

    // La description ne vit que sur la page de détail : elle est indispensable
    // pour détecter la stack et l'aide au déménagement.
    const details = await mapLimit(jobs, 2, async (job) => {
      const html = await fetchText(job.url, { userAgent })
      await sleep(500)
      const main = html.match(/<div[^>]*class="[^"]*job-description[^"]*"[\s\S]*?>([\s\S]*?)<\/div>\s*<\/div>/i)
      return strip(main ? main[1] : html).slice(0, 12000)
    })

    return jobs.map((job, i) => ({
      ...job,
      description: details[i].ok ? details[i].value : '',
      salaryText: details[i].ok ? details[i].value : '',
    }))
  },
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
