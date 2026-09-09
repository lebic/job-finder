/**
 * Évaluation du trajet domicile → lieu de travail.
 *
 * Le score de correspondance métier ne dit rien de l'essentiel quand on est
 * frontalier : une offre parfaite à 1h15 de trajet vaut moins qu'une bonne
 * offre à 20 minutes. Ce module note donc séparément l'accessibilité, à partir
 * de paliers décrits dans la configuration (pas de distance calculée : les
 * temps réels dépendent de la ligne, pas des kilomètres).
 */

/**
 * @param {object} config - `commute` de la configuration de veille
 * @returns {(location:string, opts?:{remote?:boolean}) => object}
 */
export function createCommuteScorer(config) {
  const tiers = (config.tiers || []).map((t) => ({
    ...t,
    re: new RegExp(`\\b(${t.match.map(escapeRe).join('|')})\\b`, 'i'),
  }))

  return function scoreCommute(location = '', { remote = false } = {}) {
    const text = fold(location)

    for (const tier of tiers) {
      if (tier.re.test(text)) {
        return {
          tier: tier.id,
          label: tier.label,
          score: tier.score,
          minutes: tier.minutes,
          how: tier.how,
          matched: true,
        }
      }
    }

    // Lieu non reconnu : on ne l'écarte pas, on le signale. Un lieu inconnu
    // peut être une commune voisine d'une gare comme le bout du pays.
    return {
      tier: 'unknown',
      label: 'Lieu non reconnu — à vérifier',
      score: config.unknownScore ?? 45,
      minutes: null,
      how: null,
      matched: false,
      ...(remote ? { label: 'Non reconnu, mais télétravail possible', score: 60 } : {}),
    }
  }
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const fold = (s = '') =>
  String(s).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/**
 * Score final = correspondance métier pondérée par l'accessibilité.
 * Un poste inatteignable au quotidien n'est pas un bon poste, quel que soit
 * le match technique.
 */
export function combineScores(matchScore, commuteScore, weight = 0.3) {
  return Math.round(matchScore * (1 - weight) + commuteScore * weight)
}
