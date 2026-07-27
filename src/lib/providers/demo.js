/**
 * Jeu de données de secours : utilisé si aucune API ne répond (hors-ligne, CORS
 * bloqué par une extension, quota…). Ces offres sont fictives — elles servent à
 * garder l'app démontrable, pas à candidater.
 */
const JOBS = [
  {
    title: 'Senior Full-Stack Engineer (React / Node)',
    company: 'Northwind Labs',
    location: 'Berlin, Germany',
    contract: 'full_time',
    tags: ['react', 'node.js', 'typescript', 'postgresql', 'aws'],
    salary: 'Salary: €75,000 - €95,000 per year',
    body: 'We offer a full relocation package and visa sponsorship for you and your family. Stack: React, TypeScript, Node.js, PostgreSQL, AWS. Hybrid, 2 days per week in our Berlin office.',
  },
  {
    title: 'Frontend Developer (React)',
    company: 'Studio Lumen',
    location: 'Paris, France',
    contract: 'full_time',
    tags: ['react', 'typescript', 'graphql'],
    salary: 'Rémunération : 52 000 € - 62 000 € brut annuel',
    body: 'Poste hybride à Paris, 3 jours sur site. Stack React, TypeScript, GraphQL. Équipe produit de 12 personnes. Pas de sponsoring de visa nécessaire (candidats UE).',
  },
  {
    title: 'Software Engineer, Platform',
    company: 'Kestrel Systems',
    location: 'Amsterdam, Netherlands',
    contract: 'full_time',
    tags: ['node.js', 'docker', 'kubernetes', 'python'],
    salary: 'Compensation: €70,000 – €88,000 gross per year',
    body: 'Relocation assistance and the Dutch 30% ruling support are available. You will work on our deployment platform: Node.js, Docker, Kubernetes, some Python.',
  },
  {
    title: 'Full-Stack Developer (Remote, EU timezones)',
    company: 'Tidewave',
    location: 'Remote — Europe',
    contract: 'full_time',
    tags: ['react', 'node.js', 'aws', 'ci/cd'],
    salary: 'Salary range: $80,000 to $105,000 per year',
    body: 'Fully remote within EU timezones. No relocation needed. Stack: React, Node.js, AWS, GitHub Actions. Async-first culture, quarterly onsites.',
  },
  {
    title: 'Backend Engineer (Python)',
    company: 'Aurora Health',
    location: 'Lisbon, Portugal',
    contract: 'full_time',
    tags: ['python', 'fastapi', 'postgresql'],
    salary: 'Salary: €45,000 - €58,000 annual',
    body: 'We help you relocate to Lisbon: flights, first month of accommodation, and paperwork support. Python + FastAPI + PostgreSQL.',
  },
  {
    title: 'Senior React Engineer',
    company: 'Meridian Fintech',
    location: 'London, United Kingdom',
    contract: 'full_time',
    tags: ['react', 'typescript', 'graphql'],
    salary: 'Base pay: £70,000 - £85,000 per annum',
    body: 'Hybrid in London. Unfortunately we are unable to sponsor visas for this role; you must already have the right to work in the UK.',
  },
  {
    title: 'Full-Stack Engineer',
    company: 'Cobalt Analytics',
    location: 'Toronto, Canada',
    contract: 'full_time',
    tags: ['react', 'node.js', 'typescript', 'aws'],
    salary: 'Salary: CAD 110,000 - 135,000 per year',
    body: 'Visa sponsorship and relocation support provided for the right candidate. React, Node.js, TypeScript on AWS.',
  },
  {
    title: 'Développeur Full-Stack JS',
    company: 'Coopérative Ondine',
    location: 'Lyon, France',
    contract: 'full_time',
    tags: ['javascript', 'node.js', 'react'],
    salary: 'Salaire : 45 000 € à 55 000 € selon profil',
    body: 'Coopérative de 20 personnes, 2 jours de télétravail par semaine. Stack JavaScript, Node.js, React. Prime de déménagement de 2 000 € si vous venez d’une autre région.',
  },
  {
    title: 'Software Engineer (Full-Stack)',
    company: 'Helios Robotics',
    location: 'Zurich, Switzerland',
    contract: 'full_time',
    tags: ['typescript', 'react', 'python', 'docker'],
    salary: 'Salary: CHF 130,000 - 155,000 per year',
    body: 'We provide relocation assistance and work permit support. TypeScript, React front end; Python services; Docker everywhere.',
  },
  {
    title: 'Frontend Engineer',
    company: 'Kaiju Interactive',
    location: 'Tokyo, Japan',
    contract: 'full_time',
    tags: ['react', 'typescript'],
    salary: 'Salary: JPY 9,000,000 - 12,000,000 per year',
    body: 'Relocation package including visa sponsorship, flights and 3 months of housing. English-speaking team, Japanese classes provided.',
  },
  {
    title: 'Staff Engineer, Web',
    company: 'Vela Commerce',
    location: 'Barcelona, Spain',
    contract: 'full_time',
    tags: ['react', 'typescript', 'node.js', 'graphql'],
    salary: 'Compensation: €68,000 - €82,000 gross annually',
    body: 'Relocation support available. Hybrid 2 days in Barcelona. React, TypeScript, Node.js, GraphQL federation.',
  },
  {
    title: 'Junior Web Developer',
    company: 'Petit Atelier Numérique',
    location: 'Nantes, France',
    contract: 'full_time',
    tags: ['javascript', 'react'],
    salary: 'Salaire : 34 000 € brut annuel',
    body: 'Premier poste possible. Agence de 8 personnes, projets clients variés. Pas d’aide au déménagement.',
  },
]

export const demo = {
  id: 'demo',
  label: 'Jeu de démonstration',
  note: 'Offres fictives, utilisées uniquement si les API sont injoignables.',

  async search({ query }) {
    const terms = (query || '').toLowerCase().split(/\s+/).filter(Boolean)
    return JOBS.map((j, i) => ({
      id: `demo-${i}`,
      source: 'Démo (fictif)',
      url: '',
      title: j.title,
      company: j.company,
      companyLogo: null,
      location: j.location,
      remote: /remote|télétravail/i.test(j.location) || /remote/i.test(j.body),
      contract: j.contract,
      publishedAt: null,
      description: `${j.salary}. ${j.body}`,
      tags: j.tags,
      salaryText: `${j.salary} ${j.body}`,
      isDemo: true,
    })).filter((j) => {
      if (!terms.length) return true
      const hay = `${j.title} ${j.tags.join(' ')}`.toLowerCase()
      return terms.some((t) => hay.includes(t))
    })
  },
}
