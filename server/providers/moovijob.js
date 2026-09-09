/**
 * Moovijob — suivi d'offres à l'unité.
 *
 * Moovijob renvoie 403 sur ses pages de liste, son RSS et son sitemap : leur
 * énumération est délibérément fermée aux clients automatisés, et on ne
 * cherche pas à contourner cette mesure. Leurs pages d'offre, elles, sont
 * autorisées par robots.txt et servies normalement — on se limite donc à
 * relire les offres dont on connaît déjà l'URL.
 *
 * Conséquence pratique : Moovijob sert ici à SURVEILLER des offres connues
 * (et détecter leur expiration), pas à en découvrir. Pour la découverte,
 * utilise l'alerte e-mail de Moovijob, qui est leur mécanisme prévu.
 */
import { fetchText, mapLimit, unescapeHtml } from '../http.js'

const strip = (s = '') => unescapeHtml(String(s).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()

function readJobPosting(html) {
  for (const m of html.matchAll(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      const data = JSON.parse(m[1].trim())
      const types = [].concat(data['@type'] || [])
      if (types.includes('JobPosting')) return data
    } catch {
      /* bloc suivant */
    }
  }
  return null
}

export const moovijob = {
  id: 'moovijob',
  label: 'Moovijob',

  /**
   * @param {{urls:string[]}} params
   * @returns {Promise<Array>} offres encore en ligne ; `expired:true` sinon
   */
  async watch({ urls = [] }) {
    // Concurrence 1 + pause : deux requêtes rapprochées déclenchent un 403.
    const results = await mapLimit(urls, 1, async (url) => {
      await sleep(1200)
      const html = await fetchText(url, { headers: { accept: 'text/html' } })
      const ld = readJobPosting(html)

      // Une offre retirée redirige vers la page de l'entreprise : plus de
      // JSON-LD JobPosting, c'est notre signal d'expiration. Une page qui n'a
      // pas pu être lue (403, réseau) n'est PAS une offre expirée : confondre
      // les deux ferait croire à tort qu'une annonce a disparu.
      if (!ld) return { url, expired: true, status: 'removed' }

      const city = ld.jobLocation?.address?.addressLocality || ''
      return {
        id: `moovijob-${slugOf(url)}`,
        source: 'Moovijob',
        url,
        title: strip(ld.title),
        company: strip(ld.hiringOrganization?.name) || 'Non précisé',
        location: city || 'Luxembourg',
        publishedAt: ld.datePosted || null,
        validThrough: ld.validThrough || null,
        description: strip(ld.description),
        salaryText: strip(ld.description),
        expired: false,
      }
    })

    return results.map((r, i) =>
      r.ok ? r.value : { url: urls[i], expired: false, status: 'unreachable', error: r.error },
    )
  },
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const slugOf = (url) => url.split('/').filter(Boolean).slice(-1)[0] || url
