/**
 * Rédaction du mail de candidature.
 * Deux moteurs :
 *  - 'template' : local, instantané, hors-ligne, déterministe.
 *  - 'claude'   : via /api/generate-email (clé côté serveur, jamais dans le navigateur).
 */

const T = {
  fr: {
    greeting: (company) => `Bonjour l’équipe ${company},`,
    closing: 'Bien cordialement,',
    subject: (title, company) => `Candidature — ${title} chez ${company}`,
    availability: (date) => `Je suis disponible à partir du ${date}`,
  },
  en: {
    greeting: (company) => `Hello ${company} team,`,
    closing: 'Best regards,',
    subject: (title, company) => `Application — ${title} at ${company}`,
    availability: (date) => `I am available from ${date}`,
  },
}

/**
 * Anglais par défaut hors zones francophones.
 * On se base sur le texte de la localisation, pas sur les pays détectés : une
 * offre « Worldwide » couvre la France sans pour autant être francophone.
 */
export function suggestLanguage(job) {
  const loc = `${job.location || ''} ${job.company || ''}`.toLowerCase()
  const francophone =
    /france|paris|lyon|marseille|bordeaux|lille|toulouse|nantes|nice|strasbourg|rennes|belgi|bruxelles|brussels|luxembourg|geneva|genève|lausanne|montreal|montréal|quebec|québec|maroc|morocco|tunis|dakar|abidjan/.test(
      loc,
    )
  return francophone ? 'fr' : 'en'
}

/** Une localisation « Anywhere / Worldwide / Remote » ne désigne pas un endroit où déménager. */
function isPlaceless(job) {
  const loc = (job.location || '').trim().toLowerCase()
  if (!loc) return true
  return /^(anywhere|worldwide|global|remote|international|any location|europe|americas|asia|emea|apac|latam)\b/.test(loc) ||
    job.analysis?.worldwide ||
    (job.analysis?.countries?.length || 0) > 4
}

/**
 * Récupère un champ dans la langue du mail : `field` en français,
 * `fieldEn` en anglais si la variante existe (sinon repli sur le français).
 */
function pick(obj, field, lang) {
  if (!obj) return undefined
  if (lang === 'en') {
    const en = obj[`${field}En`]
    if (en != null && (!Array.isArray(en) || en.length)) return en
  }
  return obj[field]
}

function fmtDate(iso, lang) {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(+d)) return iso
  return d.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    day: 'numeric', month: 'long', year: 'numeric',
  })
}

/**
 * Génération locale par template.
 * @returns {{subject:string, body:string}}
 */
export function buildEmailFromTemplate(job, profile, opts = {}) {
  const { lang = 'fr', tone = 'sober', askRelocation = true, mentionSalary = false, extraNote = '' } = opts
  const t = T[lang]
  const a = job.analysis || {}
  const { firstName, lastName, email, phone, links, location } = profile.identity
  const title = pick(profile.identity, 'title', lang)
  const fullName = `${firstName} ${lastName}`

  const skills = (a.matchedSkills || []).slice(0, 4)
  const skillsPhrase = listToSentence(skills, lang)

  const projects = profile.projects.filter((p) => p.featured).slice(0, 2)

  const openings = {
    fr: {
      sober: `Je vous écris au sujet du poste de ${job.title}. ${title} à ${location}, je pense correspondre à ce que vous cherchez.`,
      warm: `Votre annonce pour le poste de ${job.title} m’a immédiatement parlé. ${title} à ${location}, c’est exactement le type de mission que je cherche.`,
      direct: `Objet du mail : je candidate au poste de ${job.title}. Voici en trois points pourquoi ça peut marcher.`,
    },
    en: {
      sober: `I am writing about the ${job.title} position. I am a ${title} based in ${location}, and I believe my profile lines up with what you are looking for.`,
      warm: `Your ${job.title} opening caught my eye straight away. As a ${title}, this is exactly the kind of work I want to be doing.`,
      direct: `Straight to the point: I am applying for the ${job.title} role. Here is why it could work.`,
    },
  }

  const lines = []
  lines.push(t.greeting(job.company))
  lines.push('')
  lines.push(openings[lang][tone] || openings[lang].sober)
  lines.push('')

  if (skills.length) {
    lines.push(
      lang === 'fr'
        ? `Ce que votre annonce demande et que je pratique au quotidien : ${skillsPhrase}. ${experienceLine(profile, lang)}`
        : `What your posting asks for and what I work with daily: ${skillsPhrase}. ${experienceLine(profile, lang)}`,
    )
    lines.push('')
  }

  if (projects.length) {
    lines.push(lang === 'fr' ? 'Deux choses que j’ai construites et que vous pouvez regarder :' : 'Two things I have built that you can look at:')
    for (const p of projects) {
      const url = p.url || p.repo
      lines.push(`• ${p.name} — ${pick(p, 'tagline', lang)}${url ? ` (${url})` : ''}`)
    }
    lines.push('')
  }

  const motivation = pick(profile.preferences, 'motivations', lang)?.[0]
  if (motivation) {
    lines.push(
      lang === 'fr'
        ? `Ce que je cherche de mon côté : ${motivation}. C’est ce qui m’a fait ouvrir votre annonce plutôt qu’une autre.`
        : `What I am looking for: ${motivation}. That is why your posting stood out.`,
    )
    lines.push('')
  }

  const practical = []
  const avail = fmtDate(profile.preferences.availability, lang)
  const notice = pick(profile.preferences, 'noticePeriod', lang)
  if (avail) {
    practical.push(
      `${t.availability(avail)}${notice ? (lang === 'fr' ? ` (préavis de ${notice})` : ` (${notice} notice)`) : ''}.`,
    )
  }

  if (askRelocation && a.relocation?.status !== 'no') {
    const known = a.relocation?.status === 'yes'
    if (isPlaceless(job)) {
      // Poste sans lieu identifiable : on parle mobilité, pas déménagement.
      practical.push(
        lang === 'fr'
          ? 'Je travaille depuis la France (fuseau CET) et je suis mobile si le poste demande une présence sur site.'
          : 'I work from France (CET) and I am open to relocating if the role requires on-site presence.',
      )
    } else if (a.needsVisa) {
      // Pays hors autorisations de travail : autant poser la question du permis
      // tout de suite, c'est le premier motif de refus.
      practical.push(
        lang === 'fr'
          ? known
            ? `Votre annonce mentionne un accompagnement : je suis prêt à m’installer à ${job.location}, avec le permis de travail à organiser.`
            : `Je suis prêt à m’installer à ${job.location} — accompagnez-vous les démarches de permis de travail et l’installation ?`
          : known
            ? `Your posting mentions relocation support — I am ready to move to ${job.location}, with a work permit to arrange.`
            : `I am open to relocating to ${job.location} — do you support work-permit sponsorship and relocation?`,
      )
    } else {
      practical.push(
        lang === 'fr'
          ? known
            ? `Votre annonce mentionne un accompagnement à l’installation : je suis prêt à déménager pour ${job.location}.`
            : `Je suis prêt à m’installer à ${job.location} (aucun visa nécessaire de mon côté) — proposez-vous un accompagnement au déménagement ?`
          : known
            ? `Your posting mentions relocation support, and I am ready to move to ${job.location}.`
            : `I am open to relocating to ${job.location} (no visa needed on my side) — do you offer relocation support?`,
      )
    }
  }

  if (mentionSalary && a.salary) {
    practical.push(
      lang === 'fr'
        ? `La fourchette annoncée (${a.salary.minEur.toLocaleString('fr-FR')} – ${a.salary.maxEur.toLocaleString('fr-FR')} € équivalent annuel) correspond à mes attentes.`
        : `The advertised range (≈ €${a.salary.minEur.toLocaleString('en-GB')}–${a.salary.maxEur.toLocaleString('en-GB')} annual equivalent) matches my expectations.`,
    )
  }

  if (practical.length) {
    lines.push(practical.join(' '))
    lines.push('')
  }

  if (extraNote.trim()) {
    lines.push(extraNote.trim())
    lines.push('')
  }

  lines.push(
    lang === 'fr'
      ? 'Mon CV est joint. Je serais ravi d’en discuter, même brièvement, si le profil vous intéresse.'
      : 'My CV is attached. I would be glad to talk it through, even briefly, if this looks like a fit.',
  )
  lines.push('')
  lines.push(t.closing)
  lines.push(fullName)
  lines.push([email, phone].filter(Boolean).join(' · '))
  lines.push([links.linkedin, links.github, links.website].filter(Boolean).join(' · '))

  return { subject: t.subject(job.title, job.company), body: lines.join('\n') }
}

function experienceLine(profile, lang) {
  const current = profile.experiences[0]
  if (!current) return ''
  const years = totalYears(profile.experiences)
  const role = pick(current, 'role', lang)
  return lang === 'fr'
    ? `Environ ${years} ans d’expérience, actuellement ${role} chez ${current.company}.`
    : `Around ${years} years of experience, currently ${role} at ${current.company}.`
}

function totalYears(experiences) {
  let months = 0
  for (const e of experiences) {
    const start = new Date(`${e.start}-01`)
    const end = e.end ? new Date(`${e.end}-01`) : new Date()
    if (Number.isNaN(+start) || Number.isNaN(+end)) continue
    months += Math.max(0, (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth())
  }
  return Math.max(1, Math.round(months / 12))
}

function listToSentence(items, lang) {
  if (items.length <= 1) return items[0] || ''
  const last = items[items.length - 1]
  return `${items.slice(0, -1).join(', ')} ${lang === 'fr' ? 'et' : 'and'} ${last}`
}

/** Génération via Claude. Lève une erreur si le proxy n'est pas configuré. */
export async function buildEmailWithClaude(job, profile, opts = {}) {
  const { lang = 'fr', tone = 'sober', extraNote = '' } = opts
  const a = job.analysis || {}

  const system = [
    "Tu rédiges des mails de candidature spontanée pour un développeur. Ton objectif : un mail court (150-220 mots), concret, sans flatterie creuse ni superlatifs.",
    "Règles absolues : n'invente aucune expérience, aucun chiffre, aucun diplôme, aucune techno qui ne figure pas dans le profil fourni. Si une information manque, ne la remplace pas par une hypothèse.",
    `Langue de rédaction : ${lang === 'fr' ? 'français' : 'anglais'}.`,
    `Ton : ${{ sober: 'sobre et professionnel', warm: 'chaleureux mais pas familier', direct: 'très direct, structuré en points' }[tone]}.`,
    "Réponds STRICTEMENT au format :\nSUBJECT: <objet>\n---\n<corps du mail avec signature>",
  ].join('\n')

  const prompt = [
    '## Profil du candidat',
    JSON.stringify(
      {
        identite: profile.identity,
        competences: profile.skills.map((s) => `${s.name} (${s.years} ans, niveau ${s.level}/5)`),
        experiences: profile.experiences,
        formation: profile.education,
        langues: profile.languages,
        projets: profile.projects,
        preferences: profile.preferences,
      },
      null,
      1,
    ),
    '',
    "## Offre visée",
    JSON.stringify(
      {
        titre: job.title,
        entreprise: job.company,
        lieu: job.location,
        remote: job.remote,
        contrat: job.contract,
        source: job.source,
        lien: job.url,
        salaire_estime_eur: a.salary ? `${a.salary.minEur}–${a.salary.maxEur} €/an` : 'non communiqué',
        aide_demenagement: a.relocation?.status || 'unknown',
        competences_communes: a.matchedSkills,
        description: (a.plainText || '').slice(0, 2500),
      },
      null,
      1,
    ),
    '',
    a.relocation?.status === 'unknown'
      ? "Inclus une question courte et polie sur l'existence d'une aide à l'installation ou d'un sponsoring de visa."
      : '',
    extraNote ? `## Consigne supplémentaire du candidat\n${extraNote}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  const res = await fetch('/api/generate-email', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ system, prompt }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)

  const text = data.text || ''
  const m = text.match(/SUBJECT:\s*(.+?)\s*\n-{3,}\s*\n([\s\S]+)/i)
  if (!m) return { subject: T[lang].subject(job.title, job.company), body: text.trim() }
  return { subject: m[1].trim(), body: m[2].trim() }
}

export function mailtoLink({ to = '', subject = '', body = '' }) {
  const params = new URLSearchParams({ subject, body })
  return `mailto:${encodeURIComponent(to)}?${params.toString().replace(/\+/g, '%20')}`
}
