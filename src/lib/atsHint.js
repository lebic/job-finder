/**
 * Indication d'affichage seulement : dit à l'utilisateur ce que le serveur va
 * probablement reconnaître dans l'URL qu'il colle. La résolution qui compte est
 * faite côté serveur par `parseCareerUrl` (server/ats.js).
 */
const HINTS = [
  { test: /greenhouse\.io$/, label: 'Greenhouse' },
  { test: /lever\.co$/, label: 'Lever' },
  { test: /ashbyhq\.com$/, label: 'Ashby' },
  { test: /workable\.com$/, label: 'Workable' },
  { test: /smartrecruiters\.com$/, label: 'SmartRecruiters' },
  { test: /recruitee\.com$/, label: 'Recruitee' },
  { test: /jobs\.personio\.(de|com)$/, label: 'Personio' },
]

/** @returns {{kind:'ats'|'jsonld'|'invalid', label:string}} */
export function atsHint(input = '') {
  const raw = input.trim()
  if (!raw) return { kind: 'invalid', label: '' }
  let host
  try {
    host = new URL(raw.startsWith('http') ? raw : `https://${raw}`).hostname.toLowerCase()
  } catch {
    return { kind: 'invalid', label: 'URL illisible' }
  }
  const hit = HINTS.find((h) => h.test.test(host))
  return hit
    ? { kind: 'ats', label: hit.label }
    : { kind: 'jsonld', label: 'lecture des données structurées (JSON-LD)' }
}
