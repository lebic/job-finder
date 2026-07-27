/** Remotive — API publique, sans clé, CORS ouvert. https://remotive.com/api-documentation */
export const remotive = {
  id: 'remotive',
  label: 'Remotive',
  note: 'Offres remote, majoritairement tech.',

  async search({ query, limit = 50 }) {
    const url = new URL('https://remotive.com/api/remote-jobs')
    if (query) url.searchParams.set('search', query)
    url.searchParams.set('limit', String(limit))

    const res = await fetch(url)
    if (!res.ok) throw new Error(`Remotive: HTTP ${res.status}`)
    const data = await res.json()

    return (data.jobs || []).map((j) => ({
      id: `remotive-${j.id}`,
      source: 'Remotive',
      url: j.url,
      title: j.title,
      company: j.company_name,
      companyLogo: j.company_logo || null,
      location: j.candidate_required_location || 'Remote',
      remote: true,
      contract: j.job_type || null,
      publishedAt: j.publication_date || null,
      description: j.description || '',
      tags: j.tags || [],
      salaryText: j.salary || '',
    }))
  },
}
