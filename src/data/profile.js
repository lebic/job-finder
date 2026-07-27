/**
 * ▶︎ C'EST LE SEUL FICHIER À REMPLIR AVEC TES VRAIES INFOS.
 * Tout le reste de l'app (score de matching, mails, filtres) s'appuie dessus.
 */
export const profile = {
  identity: {
    firstName: 'Anthony',
    lastName: 'Nom',
    title: 'Développeur Full-Stack JavaScript',
    // Variantes anglaises (suffixe `En`) utilisées dans les mails en anglais.
    // Si tu les supprimes, la version française est réutilisée telle quelle.
    titleEn: 'Full-Stack JavaScript Developer',
    email: 'anthony__boulanger@hotmail.com',
    phone: '+33 6 00 00 00 00',
    location: 'Paris, France',
    nationality: 'Française',
    // Utilisé pour savoir si un visa/parrainage est nécessaire.
    workAuthorizations: ['EU', 'FR'],
    summary:
      "Développeur full-stack avec une forte appétence produit. J'aime les bases de code lisibles, les tests qui servent à quelque chose et les équipes qui livrent.",
    links: {
      github: 'https://github.com/ton-pseudo',
      linkedin: 'https://www.linkedin.com/in/ton-profil',
      website: 'https://ton-site.dev',
    },
  },

  // Les compétences alimentent le score de correspondance des offres.
  // level: 1 (notions) → 5 (expert). years: années de pratique.
  skills: [
    { name: 'JavaScript', level: 5, years: 6, tags: ['js', 'javascript', 'es6'] },
    { name: 'TypeScript', level: 4, years: 4, tags: ['ts', 'typescript'] },
    { name: 'React', level: 5, years: 5, tags: ['react', 'react.js', 'reactjs'] },
    { name: 'Node.js', level: 4, years: 5, tags: ['node', 'node.js', 'nodejs', 'express'] },
    { name: 'PostgreSQL', level: 3, years: 4, tags: ['postgres', 'postgresql', 'sql'] },
    { name: 'Docker', level: 3, years: 3, tags: ['docker', 'container'] },
    { name: 'AWS', level: 3, years: 2, tags: ['aws', 'cloud', 's3', 'lambda'] },
    { name: 'Python', level: 3, years: 2, tags: ['python', 'django', 'fastapi'] },
    { name: 'GraphQL', level: 3, years: 2, tags: ['graphql', 'apollo'] },
    { name: 'CI/CD', level: 3, years: 3, tags: ['ci', 'cd', 'github actions', 'gitlab'] },
  ],

  experiences: [
    {
      role: 'Développeur Full-Stack',
      roleEn: 'Full-Stack Developer',
      company: 'Entreprise Actuelle',
      location: 'Paris, France',
      start: '2022-01',
      end: null, // null = poste en cours
      highlights: [
        'Refonte du front en React + TypeScript, temps de chargement divisé par 3.',
        'Mise en place de la CI (tests + déploiement automatique), 15 déploiements/semaine.',
        "Conception d'une API REST consommée par 4 équipes internes.",
      ],
      stack: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
    },
    {
      role: 'Développeur Web',
      company: 'Première Boîte',
      location: 'Lyon, France',
      start: '2019-09',
      end: '2021-12',
      highlights: [
        'Développement de features produit de bout en bout sur une app à 50k utilisateurs.',
        "Migration d'un monolithe PHP vers des services Node.js.",
      ],
      stack: ['JavaScript', 'Node.js', 'MySQL'],
    },
  ],

  education: [
    {
      degree: 'Master Informatique',
      school: 'Université Exemple',
      location: 'Lyon, France',
      start: '2017',
      end: '2019',
    },
  ],

  languages: [
    { name: 'Français', level: 'Langue maternelle', code: 'fr' },
    { name: 'Anglais', level: 'C1 — courant professionnel', code: 'en' },
    { name: 'Espagnol', level: 'B1 — intermédiaire', code: 'es' },
  ],

  projects: [
    {
      name: 'Job Finder',
      tagline: "Cette app : agrégateur d'offres avec scoring et mails personnalisés.",
      taglineEn: 'This app: a job aggregator that scores offers and drafts tailored emails.',
      description:
        "Agrège plusieurs job boards, note chaque offre selon mon profil et génère un mail de candidature ciblé.",
      stack: ['React', 'Vite', 'API REST'],
      url: 'https://github.com/ton-pseudo/job-finder',
      repo: 'https://github.com/ton-pseudo/job-finder',
      year: 2026,
      featured: true,
    },
    {
      name: 'Projet Deux',
      tagline: 'Une phrase qui donne envie de cliquer.',
      taglineEn: 'One sentence that makes people want to click.',
      description: 'Ce que fait le projet, le problème résolu, ce que tu as appris.',
      stack: ['TypeScript', 'Node.js', 'PostgreSQL'],
      url: 'https://demo-projet-deux.dev',
      repo: 'https://github.com/ton-pseudo/projet-deux',
      year: 2025,
      featured: true,
    },
    {
      name: 'Projet Trois',
      tagline: 'Side project du week-end devenu utile.',
      description: 'Description courte et concrète.',
      stack: ['Python', 'FastAPI'],
      url: '',
      repo: 'https://github.com/ton-pseudo/projet-trois',
      year: 2024,
      featured: false,
    },
  ],

  // Ce que tu cherches — sert de valeurs par défaut aux filtres.
  preferences: {
    roles: ['Full-Stack Developer', 'Frontend Developer', 'Software Engineer'],
    seniority: 'mid', // junior | mid | senior | lead
    remote: 'hybrid', // onsite | hybrid | remote | any
    noticePeriod: '2 mois',
    noticePeriodEn: '2 months',
    availability: '2026-10-01',
    motivations: [
      'travailler sur un produit utilisé par de vraies personnes',
      'une équipe qui soigne sa qualité de code',
      "l'opportunité de progresser sur l'architecture",
    ],
    motivationsEn: [
      'working on a product real people actually use',
      'a team that takes code quality seriously',
      'room to grow on architecture work',
    ],
  },
}

export default profile
