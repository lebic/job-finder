import { remotive } from './remotive.js'
import { arbeitnow } from './arbeitnow.js'
import { jobicy } from './jobicy.js'
import { careers } from './careers.js'
import { demo } from './demo.js'

export const PROVIDERS = [remotive, arbeitnow, jobicy]
export const DEMO_PROVIDER = demo

/**
 * Interroge les job boards en parallèle, y ajoute les offres lues directement
 * sur les pages carrière ciblées, dédoublonne, et retombe sur le jeu de
 * démonstration si absolument rien ne répond.
 *
 * @returns {{jobs:Array, errors:Array<{provider:string,message:string}>, usedDemo:boolean, careerCount:number}}
 */
export async function searchAllProviders({
  query,
  limit = 50,
  providerIds = null,
  targets = [],
  ignoreQueryForTargets = true,
}) {
  const active = providerIds ? PROVIDERS.filter((p) => providerIds.includes(p.id)) : PROVIDERS

  const [boardResults, careerResult] = await Promise.all([
    Promise.allSettled(active.map((p) => p.search({ query, limit }))),
    targets.length
      ? careers.search({ targets, query, ignoreQuery: ignoreQueryForTargets }).catch((err) => ({
          jobs: [],
          errors: [{ provider: 'Pages carrière', message: err.message }],
          notes: [],
        }))
      : { jobs: [], errors: [], notes: [] },
  ])

  const jobs = []
  const errors = [...careerResult.errors]
  boardResults.forEach((r, i) => {
    if (r.status === 'fulfilled') jobs.push(...r.value)
    else errors.push({ provider: active[i].label, message: String(r.reason?.message || r.reason) })
  })

  // Les offres des pages carrière passent en premier : à poste équivalent, la
  // source officielle est plus complète (description entière, salaire réel).
  const all = [...careerResult.jobs, ...jobs]

  let usedDemo = false
  if (!all.length) {
    all.push(...(await demo.search({ query })))
    usedDemo = true
  }

  return {
    jobs: dedupe(all),
    errors,
    notes: careerResult.notes || [],
    usedDemo,
    careerCount: careerResult.jobs.length,
  }
}

/** Deux annonces du même poste chez le même employeur = un seul résultat. */
function dedupe(jobs) {
  const seen = new Map()
  for (const job of jobs) {
    const key = `${norm(job.title)}|${norm(job.company)}`
    const existing = seen.get(key)
    // On garde la version la plus riche (description la plus longue).
    if (!existing || (job.description?.length || 0) > (existing.description?.length || 0)) {
      seen.set(key, job)
    }
  }
  return [...seen.values()]
}

const norm = (s = '') => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
