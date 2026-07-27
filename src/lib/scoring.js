/**
 * Enrichissement + scoring des offres.
 * Le score est volontairement explicable : chaque offre porte le détail des
 * points gagnés/perdus, affiché dans l'UI (`analysis.reasons`).
 */
import { parseSalary, PERIOD_MULTIPLIER } from './salary.js'
import { toEUR } from './currency.js'
import { detectRelocation } from './relocation.js'
import { detectGeo, countryByCode, EU_EEA_CODES } from '../data/geo.js'

const WEIGHTS = { skills: 45, location: 20, salary: 20, relocation: 10, seniority: 5 }

const SENIORITY_HINTS = {
  junior: ['junior', 'entry level', 'graduate', 'débutant', 'stagiaire', 'intern', 'apprenti'],
  mid: ['mid', 'intermediate', 'confirmé', 'developer ii', 'engineer ii'],
  senior: ['senior', 'sr.', 'expérimenté', 'iii'],
  lead: ['lead', 'staff', 'principal', 'head of', 'architect', 'manager', 'director'],
}

const stripHtml = (s = '') => String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')

/** Ajoute salaire normalisé, régions, relocation, score et explications. */
export function enrichJob(job, { profile, filters }) {
  const text = `${job.title} ${job.company} ${job.tags?.join(' ') || ''} ${stripHtml(job.description)}`
  const haystack = text.toLowerCase()

  const salary = normalizeSalary(job)
  const relocation = detectRelocation(text)
  const geo = detectGeo(`${job.location} ${job.remote ? 'remote' : ''}`)
  const seniority = detectSeniority(job.title, haystack)

  const reasons = []

  // — Compétences ————————————————————————————————
  const matchedSkills = []
  const missingSkills = []
  let skillWeight = 0
  let matchedWeight = 0
  for (const skill of profile.skills) {
    const w = skill.level
    skillWeight += w
    const needles = [skill.name.toLowerCase(), ...(skill.tags || [])]
    if (needles.some((n) => haystack.includes(n))) {
      matchedWeight += w
      matchedSkills.push(skill.name)
    } else {
      missingSkills.push(skill.name)
    }
  }
  const skillRatio = skillWeight ? matchedWeight / skillWeight : 0
  // 100 % de recouvrement est irréaliste : on sature à 55 % du profil.
  const skillScore = Math.min(1, skillRatio / 0.55) * WEIGHTS.skills
  reasons.push({
    label: 'Compétences',
    points: Math.round(skillScore),
    max: WEIGHTS.skills,
    detail: matchedSkills.length
      ? `${matchedSkills.length} compétences retrouvées : ${matchedSkills.slice(0, 6).join(', ')}`
      : 'Aucune de tes compétences détectée dans l’annonce',
  })

  // — Emplacement ————————————————————————————————
  const wantedCountries = filters.countries || []
  const matchedCountries = wantedCountries.length
    ? geo.countries.filter((c) => wantedCountries.includes(c))
    : geo.countries
  const geoHit = wantedCountries.length === 0 || matchedCountries.length > 0
  const remoteOk = matchRemote(job, filters.remote)

  let locationScore = 0
  if (geoHit) {
    // Un poste ciblé sur un pays voulu vaut mieux qu'un « worldwide » qui
    // t'inclut par défaut : on récompense la précision.
    const precision = geo.worldwide ? 0.75 : 1
    locationScore += WEIGHTS.location * 0.7 * precision
  }
  if (remoteOk) locationScore += WEIGHTS.location * 0.3

  reasons.push({
    label: 'Emplacement',
    points: Math.round(locationScore),
    max: WEIGHTS.location,
    detail: geoHit
      ? `${job.location}${
          matchedCountries.length && wantedCountries.length
            ? ` — correspond à ${matchedCountries
                .slice(0, 3)
                .map((c) => countryByCode(c)?.name || c)
                .join(', ')}${matchedCountries.length > 3 ? `…(+${matchedCountries.length - 3})` : ''}`
            : ''
        }${geo.worldwide ? ' — offre ouverte au monde entier' : ''}`
      : `${job.location} — hors des pays visés`,
  })

  // — Salaire ————————————————————————————————————
  const targetMinEur = toEUR(filters.salaryMin, filters.currency)
  const targetMaxEur = toEUR(filters.salaryMax, filters.currency)
  let salaryScore = 0
  let salaryDetail = 'Salaire non communiqué'
  if (salary) {
    if (salary.maxEur >= targetMinEur) {
      // Plus le haut de fourchette dépasse ton plancher, plus c'est intéressant.
      const ratio = Math.min(1, (salary.maxEur - targetMinEur) / Math.max(1, targetMinEur * 0.4))
      salaryScore = WEIGHTS.salary * (0.6 + 0.4 * ratio)
      salaryDetail = `${salary.minEur.toLocaleString('fr-FR')} – ${salary.maxEur.toLocaleString('fr-FR')} € /an (source : ${salary.currency})`
    } else {
      salaryDetail = `Sous ton plancher : ${salary.maxEur.toLocaleString('fr-FR')} € /an max`
    }
  } else {
    // Ni bonus ni malus fort quand l'info manque — c'est le cas le plus fréquent.
    salaryScore = WEIGHTS.salary * 0.35
  }
  reasons.push({ label: 'Salaire', points: Math.round(salaryScore), max: WEIGHTS.salary, detail: salaryDetail })

  // — Aide au déménagement ——————————————————————————
  // Le pays de l'offre détermine si un visa est nécessaire : les autorisations
  // de travail du profil (workAuthorizations) couvrent l'UE/EEE ou des pays précis.
  const authorized = authorizedCodes(profile)
  const targetCountries = matchedCountries.length ? matchedCountries : geo.countries
  const needsVisa =
    targetCountries.length > 0 && !targetCountries.some((c) => authorized.includes(c))
  const needsMove = needsVisa || (targetCountries.length > 0 && !targetCountries.includes('FR') && !job.remote)

  let relocScore = 0
  if (relocation.status === 'yes') relocScore = WEIGHTS.relocation
  else if (relocation.status === 'unknown') relocScore = WEIGHTS.relocation * (needsMove ? 0.4 : 0.7)
  else relocScore = filters.relocation === 'required' ? 0 : WEIGHTS.relocation * 0.2

  const visaNote = needsVisa
    ? ' · visa/permis probablement nécessaire'
    : targetCountries.length
      ? ' · pas de visa nécessaire'
      : ''
  reasons.push({
    label: 'Déménagement',
    points: Math.round(relocScore),
    max: WEIGHTS.relocation,
    detail:
      (relocation.status === 'yes'
        ? 'L’annonce mentionne une aide / un sponsoring'
        : relocation.status === 'no'
          ? 'L’annonce exclut explicitement l’aide ou le sponsoring'
          : 'Rien de mentionné — à demander dans le mail') + visaNote,
  })

  // — Séniorité ——————————————————————————————————
  const senioritySame = !seniority || seniority === profile.preferences.seniority
  const seniorityScore = senioritySame ? WEIGHTS.seniority : WEIGHTS.seniority * 0.3
  reasons.push({
    label: 'Séniorité',
    points: Math.round(seniorityScore),
    max: WEIGHTS.seniority,
    detail: seniority ? `Annonce : ${seniority} / toi : ${profile.preferences.seniority}` : 'Non précisée',
  })

  const score = Math.round(
    skillScore + locationScore + salaryScore + relocScore + seniorityScore,
  )

  return {
    ...job,
    analysis: {
      score: Math.max(0, Math.min(100, score)),
      reasons,
      matchedSkills,
      missingSkills,
      salary,
      relocation,
      countries: geo.countries,
      regions: geo.regions,
      worldwide: geo.worldwide,
      matchedCountries,
      needsVisa,
      seniority,
      geoHit,
      remoteOk,
      plainText: stripHtml(job.description).slice(0, 4000),
    },
  }
}

/** Traduit profile.identity.workAuthorizations en liste de codes pays. */
function authorizedCodes(profile) {
  const auth = profile.identity.workAuthorizations || []
  const codes = new Set()
  for (const a of auth) {
    const key = String(a).toUpperCase()
    if (key === 'EU' || key === 'EEA' || key === 'UE') EU_EEA_CODES.forEach((c) => codes.add(c))
    else codes.add(key)
  }
  return [...codes]
}

function normalizeSalary(job) {
  if (job.salaryStructured) {
    // Fourchette déjà structurée (Ashby, Lever, JSON-LD) : on l'annualise selon
    // sa période au lieu de supposer un montant annuel.
    const { min, max, currency, period = 'year' } = job.salaryStructured
    const mult = PERIOD_MULTIPLIER[period] ?? 1
    const minEur = toEUR(min * mult, currency)
    const maxEur = toEUR(max * mult, currency)
    if (minEur != null) {
      return {
        min, max, currency, period,
        minEur: Math.round(minEur),
        maxEur: Math.round(maxEur),
        midEur: Math.round((minEur + maxEur) / 2),
        raw: `${min}–${max} ${currency}${period !== 'year' ? ` / ${period}` : ''}`,
      }
    }
  }
  return parseSalary(job.salaryText) || parseSalary(job.description)
}

function detectSeniority(title = '', haystack = '') {
  const t = title.toLowerCase()
  for (const [level, hints] of Object.entries(SENIORITY_HINTS)) {
    if (hints.some((h) => t.includes(h))) return level
  }
  for (const [level, hints] of Object.entries(SENIORITY_HINTS)) {
    if (hints.some((h) => haystack.includes(h))) return level
  }
  return null
}

function matchRemote(job, wanted) {
  if (!wanted || wanted === 'any') return true
  const t = `${job.location} ${job.description}`.toLowerCase()
  const isRemote = job.remote || /remote|télétravail|work from home/.test(t)
  const isHybrid = /hybrid|hybride|\d\s*(days?|jours?)\s*(per week|\/semaine|par semaine)?\s*(in|au|sur)?\s*(the\s*)?office/.test(t)
  if (wanted === 'remote') return isRemote && !isHybrid
  if (wanted === 'hybrid') return isHybrid || isRemote
  if (wanted === 'onsite') return !isRemote || isHybrid
  return true
}

/** Applique les filtres durs puis trie. */
export function filterAndSort(jobs, filters) {
  const targetMinEur = toEUR(filters.salaryMin, filters.currency)
  const targetMaxEur = toEUR(filters.salaryMax, filters.currency)

  const kept = jobs.filter((job) => {
    const a = job.analysis
    if ((filters.countries || []).length && !a.geoHit) return false
    if (!a.remoteOk) return false
    if (filters.relocation === 'required' && a.relocation.status !== 'yes') return false
    if (filters.relocation === 'exclude-no' && a.relocation.status === 'no') return false

    if (a.salary) {
      if (a.salary.maxEur < targetMinEur) return false
      if (targetMaxEur && a.salary.minEur > targetMaxEur * 1.5) return false
    } else if (!filters.includeUnknownSalary) {
      return false
    }

    if (a.score < (filters.minScore ?? 0)) return false
    return true
  })

  const sorters = {
    score: (a, b) => b.analysis.score - a.analysis.score,
    salary: (a, b) => (b.analysis.salary?.midEur || -1) - (a.analysis.salary?.midEur || -1),
    date: (a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0),
  }
  return kept.sort(sorters[filters.sortBy] || sorters.score)
}
