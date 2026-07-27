/** Persistance locale (localStorage) : filtres et suivi des candidatures. */
const KEY = 'job-finder:v1'

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}')
  } catch {
    return {}
  }
}

function write(patch) {
  const next = { ...read(), ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* quota plein ou mode privé : on continue sans persistance */
  }
  return next
}

export const loadFilters = () => read().filters || null
export const saveFilters = (filters) => write({ filters })

/** Entreprises ciblées : [{id, label, url, enabled}] */
export const loadTargets = () => read().targets || []
export const saveTargets = (targets) => {
  write({ targets })
  return targets
}

export const loadApplications = () => read().applications || {}
export function saveApplication(jobId, patch) {
  const applications = { ...loadApplications() }
  applications[jobId] = { ...(applications[jobId] || {}), ...patch, updatedAt: new Date().toISOString() }
  write({ applications })
  return applications
}
export function removeApplication(jobId) {
  const applications = { ...loadApplications() }
  delete applications[jobId]
  write({ applications })
  return applications
}

export const APPLICATION_STATUS = [
  { id: 'draft', label: 'Mail rédigé' },
  { id: 'sent', label: 'Envoyé' },
  { id: 'replied', label: 'Réponse reçue' },
  { id: 'interview', label: 'Entretien' },
  { id: 'rejected', label: 'Refus' },
]
