/** Arbeitnow — job board européen (fort en Allemagne), API publique sans clé. */
export const arbeitnow = {
  id: 'arbeitnow',
  label: 'Arbeitnow',
  note: 'Europe continentale, beaucoup de postes en Allemagne (visa friendly).',

  async search({ query, limit = 50, pages = 2 }) {
    const jobs = []
    for (let page = 1; page <= pages && jobs.length < limit; page++) {
      const url = new URL('https://www.arbeitnow.com/api/job-board-api')
      url.searchParams.set('page', String(page))
      const res = await fetch(url)
      if (!res.ok) throw new Error(`Arbeitnow: HTTP ${res.status}`)
      const data = await res.json()
      const batch = data.data || []
      if (!batch.length) break
      jobs.push(...batch)
    }

    const q = (query || '').toLowerCase().trim()
    const terms = q ? q.split(/\s+/) : []

    return jobs
      .map((j) => ({
        id: `arbeitnow-${j.slug}`,
        source: 'Arbeitnow',
        url: j.url,
        title: j.title,
        company: j.company_name,
        companyLogo: null,
        location: j.location || (j.remote ? 'Remote' : 'Europe'),
        remote: Boolean(j.remote),
        contract: (j.job_types || [])[0] || null,
        publishedAt: j.created_at ? new Date(j.created_at * 1000).toISOString() : null,
        description: j.description || '',
        tags: j.tags || [],
        salaryText: j.description || '', // le salaire est parfois dans le corps de l'annonce
      }))
      // L'API ne filtre pas côté serveur : on filtre côté client.
      .filter((j) => {
        if (!terms.length) return true
        const hay = `${j.title} ${j.tags.join(' ')} ${j.company}`.toLowerCase()
        return terms.some((t) => hay.includes(t))
      })
      .slice(0, limit)
  },
}
