/**
 * Lecture directe des pages carrière des entreprises ciblées.
 *
 * Le navigateur ne peut pas lire le HTML d'un autre domaine (same-origin) :
 * le vrai travail est fait par /api/scrape dans le serveur Vite, qui reconnaît
 * l'ATS depuis l'URL (Greenhouse, Lever, Ashby…) ou lit le JSON-LD de la page.
 */
export const careers = {
  id: 'careers',
  label: 'Pages carrière ciblées',

  /**
   * @param {{targets:Array, query:string, ignoreQuery:boolean}} params
   * @returns {{jobs:Array, errors:Array}}
   */
  async search({ targets = [], query = '', ignoreQuery = true }) {
    const active = targets.filter((t) => t.enabled !== false)
    if (!active.length) return { jobs: [], errors: [], notes: [] }

    const res = await fetch('/api/scrape', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        targets: active.map(({ url, provider, slug, label }) => ({ url, provider, slug, label })),
      }),
    })
    const data = await res.json()
    if (!res.ok) {
      // Le endpoint n'existe qu'avec le serveur Vite (npm run dev / npm run preview).
      throw new Error(data.error || `HTTP ${res.status}`)
    }

    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const jobs =
      ignoreQuery || !terms.length
        ? data.jobs
        : data.jobs.filter((j) => {
            const hay = `${j.title} ${(j.tags || []).join(' ')}`.toLowerCase()
            return terms.some((t) => hay.includes(t))
          })

    return { jobs, errors: data.errors || [], notes: data.notes || [] }
  },
}
