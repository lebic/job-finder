/** Jobicy — API publique sans clé, expose de vrais champs de salaire annuel. */
export const jobicy = {
  id: 'jobicy',
  label: 'Jobicy',
  note: 'Remote international, fournit des fourchettes de salaire structurées.',

  async search({ query, limit = 50 }) {
    const url = new URL('https://jobicy.com/api/v2/remote-jobs')
    url.searchParams.set('count', String(Math.min(limit, 50)))
    if (query) url.searchParams.set('tag', query)

    const res = await fetch(url)
    if (!res.ok) throw new Error(`Jobicy: HTTP ${res.status}`)
    const data = await res.json()

    return (data.jobs || []).map((j) => ({
      id: `jobicy-${j.id}`,
      source: 'Jobicy',
      url: j.url,
      title: j.jobTitle,
      company: j.companyName,
      companyLogo: j.companyLogo || null,
      location: j.jobGeo || 'Anywhere',
      remote: true,
      contract: Array.isArray(j.jobType) ? j.jobType[0] : j.jobType || null,
      publishedAt: j.pubDate || null,
      description: j.jobDescription || j.jobExcerpt || '',
      tags: [j.jobIndustry, j.jobLevel].flat().filter(Boolean),
      salaryText: j.jobDescription || '',
      // Fourchette déjà structurée quand elle existe : on évite le parsing texte.
      salaryStructured:
        j.annualSalaryMin || j.annualSalaryMax
          ? {
              min: Number(j.annualSalaryMin) || Number(j.annualSalaryMax),
              max: Number(j.annualSalaryMax) || Number(j.annualSalaryMin),
              currency: (j.salaryCurrency || 'USD').toUpperCase(),
              period: 'year',
            }
          : null,
    }))
  },
}
