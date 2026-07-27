/**
 * Aucun job board public n'expose « aide au déménagement » en champ structuré.
 * On le déduit donc du texte de l'annonce, et on assume l'incertitude :
 * 'yes' (mentionné), 'no' (explicitement exclu), 'unknown' (rien trouvé).
 */
const POSITIVE = [
  'relocation package',
  'relocation assistance',
  'relocation support',
  'relocation bonus',
  'relocation help',
  'we relocate',
  'we help you relocate',
  'help you relocate',
  'paid relocation',
  'relocation covered',
  'visa sponsorship',
  'visa support',
  'we sponsor',
  'sponsorship available',
  'work permit support',
  'immigration support',
  'aide au déménagement',
  'aide à la relocation',
  'prime de déménagement',
  'frais de déménagement',
  'parrainage de visa',
  'umzugshilfe',
  'relocatiepakket',
]

const NEGATIVE = [
  'no relocation',
  'relocation is not',
  'we do not offer relocation',
  'no visa sponsorship',
  'we are unable to sponsor',
  'cannot sponsor',
  'unable to provide visa',
  'not able to sponsor',
  'no sponsorship',
  'must already have the right to work',
  'without visa sponsorship',
]

/**
 * @returns {{status:'yes'|'no'|'unknown', evidence:string|null}}
 */
export function detectRelocation(text = '') {
  const t = String(text).toLowerCase().replace(/<[^>]*>/g, ' ')

  for (const phrase of NEGATIVE) {
    const i = t.indexOf(phrase)
    if (i >= 0) return { status: 'no', evidence: excerpt(t, i, phrase.length) }
  }
  for (const phrase of POSITIVE) {
    const i = t.indexOf(phrase)
    if (i >= 0) return { status: 'yes', evidence: excerpt(t, i, phrase.length) }
  }
  return { status: 'unknown', evidence: null }
}

function excerpt(text, index, len) {
  const start = Math.max(0, index - 60)
  const end = Math.min(text.length, index + len + 60)
  return `…${text.slice(start, end).replace(/\s+/g, ' ').trim()}…`
}

export const RELOCATION_LABEL = {
  yes: 'Aide au déménagement mentionnée',
  no: 'Pas d’aide / pas de sponsoring',
  unknown: 'Non précisé dans l’annonce',
}
