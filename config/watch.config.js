/**
 * ▶︎ CONFIGURATION DE LA VEILLE QUOTIDIENNE
 *
 * Ce fichier décrit ce que tu cherches et comment tu t'y rends.
 * Le profil (CV, compétences) reste dans src/data/profile.js.
 */
export default {
  // ── Ce que tu cherches ──────────────────────────────────────────
  search: {
    // Mots-clés interrogés sur jobs.lu (une requête par terme).
    keywords: ['front-end developer', 'frontend', 'react', 'angular', 'vue', 'full stack developer'],

    // Une offre est retenue si son titre OU sa description matche.
    // `title` pèse plus lourd : « Développeur front-end » vaut mieux qu'un
    // poste Java qui cite React en passant.
    mustMatch: /front[- ]?end|react|angular|vue\.?js|stencil|full.?stack|d[ée]veloppeur web/i,

    // Rejette d'emblée ce qui n'est pas un poste de dev.
    exclude: /business developer|sales|commercial|recruit|front office|technicien de maintenance|nettoyage/i,

    // Technos suivies : leur présence est signalée dans le rapport.
    stack: ['React', 'Angular', 'Vue', 'Stencil', 'TypeScript', 'Next.js', 'Svelte', 'JavaScript'],

    // Score minimum (0-100) pour apparaître dans le rapport.
    minScore: 45,
  },

  // ── Ton trajet ──────────────────────────────────────────────────
  // Domicile : Arlon (B). Mode : train ligne CFL 50 / SNCB 162.
  // Les paliers sont des estimations porte-à-porte depuis la gare d'Arlon.
  commute: {
    home: 'Arlon (BE) — gare',
    mode: 'train',
    unknownScore: 45,
    tiers: [
      {
        id: 'A',
        label: 'Sur ta ligne, sans changement',
        minutes: '20-30 min',
        how: 'Train direct Arlon → gare de la commune',
        score: 100,
        match: ['capellen', 'mamer', 'kleinbettingen', 'bertrange', 'strassen', 'sterpenich', 'holzem'],
      },
      {
        id: 'B',
        label: 'Luxembourg-Ville (gare, puis tram/bus si besoin)',
        minutes: '30-45 min',
        how: 'Train direct jusqu’à Luxembourg Gare, tram ligne 1 au besoin',
        score: 85,
        match: ['luxembourg', 'luxembourg-ville', 'luxembourg city', 'kirchberg', 'gasperich', 'cloche d or', 'hollerich', 'bonnevoie', 'belair', 'merl', 'hamilius', 'howald', 'limpertsberg', 'gare'],
      },
      {
        id: 'C',
        label: 'Accessible avec un changement',
        minutes: '50-70 min',
        how: 'Train jusqu’à Luxembourg, puis 2ᵉ train ou tram',
        score: 55,
        match: ['esch-sur-alzette', 'esch sur alzette', 'belval', 'belvaux', 'leudelange', 'findel', 'senningerberg', 'hesperange', 'wecker', 'munsbach', 'dudelange', 'differdange', 'petange', 'sanem', 'schifflange'],
      },
      {
        id: 'D',
        label: 'Trop loin au quotidien',
        minutes: '75 min et +',
        how: 'Plusieurs correspondances ou zone mal desservie',
        score: 20,
        match: ['ettelbruck', 'diekirch', 'wiltz', 'clervaux', 'echternach', 'grevenmacher', 'remich', 'vianden', 'redange', 'contern', 'junglinster', 'kayl', 'foetz', 'livange', 'crauthem', 'windhof', 'steinfort'],
      },
    ],
    // Part du score final attribuée au trajet (0 = ignoré, 1 = seul critère).
    weight: 0.3,
  },

  // ── Sources ─────────────────────────────────────────────────────
  sources: {
    // jobs.lu ne sert sa liste d'offres qu'aux User-Agent de navigateur.
    // Le site ne publie aucun robots.txt et n'offre pas de flux RSS, donc
    // aucune règle n'interdit la lecture — mais s'annoncer comme un navigateur
    // reste un choix qui t'appartient. Renseigne `userAgent` pour activer la
    // source ; laissé à null, elle est ignorée et le rapport te le dit.
    jobslu: {
      userAgent: null,
      // Exemple si tu l'actives :
      // userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0 Safari/537.36',
    },
  },

  // ── Entreprises suivies à la source (leur ATS) ──────────────────
  // Ajoute ici toute page carrière : l'ATS est reconnu automatiquement.
  targets: [
    { label: 'ARHS / Accenture', url: 'https://jobs.smartrecruiters.com/ARHS' },
    { label: 'Aubay BELUX', url: 'https://aubay.recruitee.com' },
  ],

  // ── Offres Moovijob suivies individuellement ────────────────────
  // Moovijob bloque l'énumération automatique de ses listes (403). Ses pages
  // d'offre restent lisibles : colle ici l'URL d'une offre pour la suivre
  // (utile pour savoir le jour où elle expire). Pour la couverture complète,
  // crée une alerte e-mail sur Moovijob — c'est leur mécanisme prévu.
  moovijobWatch: [
    'https://en.moovijob.com/job-offers/sogeti-part-of-capgemini/ai-powered-fullstack-engineer',
    'https://en.moovijob.com/job-offers/nsi-luxembourg-psf/nsi-architecte-java-vue-fr',
    'https://en.moovijob.com/job-offers/intech/developpeurse-full-stack-5776b',
    'https://en.moovijob.com/job-offers/cargolux-airlines-international-sa/fullstack-developer-2d96d',
    'https://en.moovijob.com/job-offers/abalone-luxembourg/developpeur-front-end-c7778',
  ],

  // ── Sortie ──────────────────────────────────────────────────────
  output: {
    reportDir: 'reports',
    stateFile: 'data/seen-offers.json',
    latestJson: 'data/daily-latest.json',
    notify: true, // notification macOS quand il y a du nouveau
  },
}
