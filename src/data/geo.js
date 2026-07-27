/**
 * Référentiel géographique : pays (unité de filtrage) regroupés en régions
 * (raccourcis de sélection).
 *
 * `match` = termes cherchés dans le champ localisation d'une offre, en plus du
 * nom français, du nom anglais et du code ISO. On y met les grandes villes tech,
 * puisque les annonces écrivent « Berlin » et pas « Allemagne ».
 */

// code ISO2, nom FR, drapeau, région, nom EN, termes supplémentaires
const C = (code, name, emoji, region, nameEn, match = []) => ({
  code,
  name,
  emoji,
  region,
  nameEn,
  match,
})

export const COUNTRIES = [
  // ── Europe de l'Ouest ────────────────────────────────────────────
  C('FR', 'France', '🇫🇷', 'eu-west', 'France', ['paris', 'lyon', 'marseille', 'bordeaux', 'lille', 'toulouse', 'nantes', 'nice', 'strasbourg', 'rennes', 'montpellier', 'grenoble', 'sophia antipolis']),
  C('BE', 'Belgique', '🇧🇪', 'eu-west', 'Belgium', ['bruxelles', 'brussels', 'antwerp', 'anvers', 'gand', 'ghent', 'liège', 'belgi']),
  C('NL', 'Pays-Bas', '🇳🇱', 'eu-west', 'Netherlands', ['amsterdam', 'rotterdam', 'utrecht', 'eindhoven', 'la haye', 'the hague', 'holland', 'hollande']),
  C('LU', 'Luxembourg', '🇱🇺', 'eu-west', 'Luxembourg', []),
  C('DE', 'Allemagne', '🇩🇪', 'eu-west', 'Germany', ['berlin', 'munich', 'münchen', 'hamburg', 'hambourg', 'cologne', 'köln', 'frankfurt', 'francfort', 'stuttgart', 'düsseldorf', 'dusseldorf', 'leipzig', 'deutschland']),
  C('AT', 'Autriche', '🇦🇹', 'eu-west', 'Austria', ['vienna', 'vienne', 'wien', 'graz', 'linz']),
  C('CH', 'Suisse', '🇨🇭', 'eu-west', 'Switzerland', ['zurich', 'zürich', 'geneva', 'genève', 'lausanne', 'basel', 'bâle', 'bern', 'berne', 'lugano', 'schweiz']),

  // ── Îles britanniques ───────────────────────────────────────────
  C('GB', 'Royaume-Uni', '🇬🇧', 'uk-ie', 'United Kingdom', ['uk', 'england', 'angleterre', 'london', 'londres', 'manchester', 'edinburgh', 'édimbourg', 'scotland', 'écosse', 'bristol', 'cambridge', 'oxford', 'leeds', 'birmingham', 'glasgow', 'wales', 'britain']),
  C('IE', 'Irlande', '🇮🇪', 'uk-ie', 'Ireland', ['dublin', 'cork', 'galway']),

  // ── Europe du Sud ───────────────────────────────────────────────
  C('ES', 'Espagne', '🇪🇸', 'eu-south', 'Spain', ['madrid', 'barcelona', 'barcelone', 'valencia', 'valence', 'seville', 'séville', 'bilbao', 'malaga', 'españa']),
  C('PT', 'Portugal', '🇵🇹', 'eu-south', 'Portugal', ['lisbon', 'lisbonne', 'lisboa', 'porto', 'braga', 'coimbra']),
  C('IT', 'Italie', '🇮🇹', 'eu-south', 'Italy', ['rome', 'roma', 'milan', 'milano', 'turin', 'torino', 'naples', 'napoli', 'bologna', 'bologne', 'florence', 'firenze', 'italia']),
  C('GR', 'Grèce', '🇬🇷', 'eu-south', 'Greece', ['athens', 'athènes', 'thessaloniki']),
  C('MT', 'Malte', '🇲🇹', 'eu-south', 'Malta', ['valletta']),
  C('CY', 'Chypre', '🇨🇾', 'eu-south', 'Cyprus', ['nicosia', 'limassol']),
  C('HR', 'Croatie', '🇭🇷', 'eu-south', 'Croatia', ['zagreb', 'split']),
  C('SI', 'Slovénie', '🇸🇮', 'eu-south', 'Slovenia', ['ljubljana']),

  // ── Europe du Nord ──────────────────────────────────────────────
  C('SE', 'Suède', '🇸🇪', 'eu-north', 'Sweden', ['stockholm', 'gothenburg', 'göteborg', 'malmö', 'malmo', 'sverige']),
  C('NO', 'Norvège', '🇳🇴', 'eu-north', 'Norway', ['oslo', 'bergen', 'trondheim']),
  C('DK', 'Danemark', '🇩🇰', 'eu-north', 'Denmark', ['copenhagen', 'copenhague', 'københavn', 'aarhus']),
  C('FI', 'Finlande', '🇫🇮', 'eu-north', 'Finland', ['helsinki', 'espoo', 'tampere']),
  C('IS', 'Islande', '🇮🇸', 'eu-north', 'Iceland', ['reykjavik', 'reykjavík']),
  C('EE', 'Estonie', '🇪🇪', 'eu-north', 'Estonia', ['tallinn', 'tartu']),
  C('LV', 'Lettonie', '🇱🇻', 'eu-north', 'Latvia', ['riga']),
  C('LT', 'Lituanie', '🇱🇹', 'eu-north', 'Lithuania', ['vilnius', 'kaunas']),

  // ── Europe centrale & de l'Est ──────────────────────────────────
  C('PL', 'Pologne', '🇵🇱', 'eu-east', 'Poland', ['warsaw', 'varsovie', 'warszawa', 'krakow', 'cracovie', 'wroclaw', 'gdansk', 'poznan', 'polska']),
  C('CZ', 'Tchéquie', '🇨🇿', 'eu-east', 'Czechia', ['czech', 'prague', 'praha', 'brno']),
  C('SK', 'Slovaquie', '🇸🇰', 'eu-east', 'Slovakia', ['bratislava', 'košice']),
  C('HU', 'Hongrie', '🇭🇺', 'eu-east', 'Hungary', ['budapest', 'debrecen']),
  C('RO', 'Roumanie', '🇷🇴', 'eu-east', 'Romania', ['bucharest', 'bucarest', 'bucuresti', 'cluj', 'timisoara', 'iasi']),
  C('BG', 'Bulgarie', '🇧🇬', 'eu-east', 'Bulgaria', ['sofia', 'plovdiv', 'varna']),
  C('RS', 'Serbie', '🇷🇸', 'eu-east', 'Serbia', ['belgrade', 'novi sad']),
  C('UA', 'Ukraine', '🇺🇦', 'eu-east', 'Ukraine', ['kyiv', 'kiev', 'lviv', 'kharkiv']),
  C('MD', 'Moldavie', '🇲🇩', 'eu-east', 'Moldova', ['chisinau']),
  C('BA', 'Bosnie-Herzégovine', '🇧🇦', 'eu-east', 'Bosnia', ['sarajevo', 'bosnia']),
  C('AL', 'Albanie', '🇦🇱', 'eu-east', 'Albania', ['tirana']),
  C('MK', 'Macédoine du Nord', '🇲🇰', 'eu-east', 'North Macedonia', ['skopje', 'macedonia']),
  C('ME', 'Monténégro', '🇲🇪', 'eu-east', 'Montenegro', ['podgorica']),
  C('GE', 'Géorgie', '🇬🇪', 'eu-east', 'Georgia', ['tbilisi']),
  C('AM', 'Arménie', '🇦🇲', 'eu-east', 'Armenia', ['yerevan']),

  // ── Amérique du Nord ────────────────────────────────────────────
  C('US', 'États-Unis', '🇺🇸', 'na', 'United States', ['usa', 'u.s.', 'us only', 'new york', 'nyc', 'san francisco', 'bay area', 'seattle', 'austin', 'boston', 'chicago', 'los angeles', 'denver', 'atlanta', 'miami', 'portland', 'san diego', 'washington dc', 'california', 'texas', 'remote us']),
  C('CA', 'Canada', '🇨🇦', 'na', 'Canada', ['toronto', 'vancouver', 'montreal', 'montréal', 'ottawa', 'calgary', 'quebec', 'québec', 'waterloo']),

  // ── Amérique latine ─────────────────────────────────────────────
  C('MX', 'Mexique', '🇲🇽', 'latam', 'Mexico', ['mexico city', 'cdmx', 'guadalajara', 'monterrey']),
  C('BR', 'Brésil', '🇧🇷', 'latam', 'Brazil', ['brasil', 'sao paulo', 'são paulo', 'rio de janeiro', 'florianopolis', 'florianópolis', 'belo horizonte', 'curitiba']),
  C('AR', 'Argentine', '🇦🇷', 'latam', 'Argentina', ['buenos aires', 'cordoba']),
  C('CL', 'Chili', '🇨🇱', 'latam', 'Chile', ['santiago']),
  C('CO', 'Colombie', '🇨🇴', 'latam', 'Colombia', ['bogota', 'bogotá', 'medellin', 'medellín']),
  C('PE', 'Pérou', '🇵🇪', 'latam', 'Peru', ['lima']),
  C('UY', 'Uruguay', '🇺🇾', 'latam', 'Uruguay', ['montevideo']),
  C('CR', 'Costa Rica', '🇨🇷', 'latam', 'Costa Rica', ['san josé', 'san jose, cr']),
  C('PA', 'Panama', '🇵🇦', 'latam', 'Panama', ['panama city']),
  C('EC', 'Équateur', '🇪🇨', 'latam', 'Ecuador', ['quito', 'guayaquil']),

  // ── Asie-Pacifique ──────────────────────────────────────────────
  C('JP', 'Japon', '🇯🇵', 'apac', 'Japan', ['tokyo', 'tokio', 'osaka', 'kyoto', 'fukuoka']),
  C('KR', 'Corée du Sud', '🇰🇷', 'apac', 'South Korea', ['seoul', 'séoul', 'korea']),
  C('CN', 'Chine', '🇨🇳', 'apac', 'China', ['beijing', 'pékin', 'shanghai', 'shenzhen', 'guangzhou']),
  C('HK', 'Hong Kong', '🇭🇰', 'apac', 'Hong Kong', []),
  C('TW', 'Taïwan', '🇹🇼', 'apac', 'Taiwan', ['taipei']),
  C('SG', 'Singapour', '🇸🇬', 'apac', 'Singapore', []),
  C('MY', 'Malaisie', '🇲🇾', 'apac', 'Malaysia', ['kuala lumpur']),
  C('TH', 'Thaïlande', '🇹🇭', 'apac', 'Thailand', ['bangkok', 'chiang mai']),
  C('VN', 'Vietnam', '🇻🇳', 'apac', 'Vietnam', ['hanoi', 'ho chi minh', 'saigon']),
  C('PH', 'Philippines', '🇵🇭', 'apac', 'Philippines', ['manila', 'manille', 'cebu']),
  C('ID', 'Indonésie', '🇮🇩', 'apac', 'Indonesia', ['jakarta', 'bali']),
  C('IN', 'Inde', '🇮🇳', 'apac', 'India', ['bangalore', 'bengaluru', 'mumbai', 'delhi', 'hyderabad', 'pune', 'chennai', 'gurgaon', 'noida']),
  C('PK', 'Pakistan', '🇵🇰', 'apac', 'Pakistan', ['karachi', 'lahore', 'islamabad']),
  C('BD', 'Bangladesh', '🇧🇩', 'apac', 'Bangladesh', ['dhaka']),
  C('AU', 'Australie', '🇦🇺', 'apac', 'Australia', ['sydney', 'melbourne', 'brisbane', 'perth', 'adelaide', 'canberra']),
  C('NZ', 'Nouvelle-Zélande', '🇳🇿', 'apac', 'New Zealand', ['auckland', 'wellington', 'christchurch']),

  // ── Moyen-Orient & Afrique ──────────────────────────────────────
  C('AE', 'Émirats arabes unis', '🇦🇪', 'mea', 'United Arab Emirates', ['dubai', 'dubaï', 'abu dhabi', 'uae', 'emirates']),
  C('SA', 'Arabie saoudite', '🇸🇦', 'mea', 'Saudi Arabia', ['riyadh', 'riyad', 'jeddah', 'saudi']),
  C('QA', 'Qatar', '🇶🇦', 'mea', 'Qatar', ['doha']),
  C('BH', 'Bahreïn', '🇧🇭', 'mea', 'Bahrain', ['manama']),
  C('KW', 'Koweït', '🇰🇼', 'mea', 'Kuwait', ['kuwait city']),
  C('OM', 'Oman', '🇴🇲', 'mea', 'Oman', ['muscat']),
  C('IL', 'Israël', '🇮🇱', 'mea', 'Israel', ['tel aviv', 'jerusalem', 'haifa']),
  C('TR', 'Turquie', '🇹🇷', 'mea', 'Turkey', ['istanbul', 'ankara', 'türkiye', 'turkiye', 'izmir']),
  C('EG', 'Égypte', '🇪🇬', 'mea', 'Egypt', ['cairo', 'le caire', 'alexandria']),
  C('MA', 'Maroc', '🇲🇦', 'mea', 'Morocco', ['casablanca', 'rabat', 'marrakech', 'tanger']),
  C('TN', 'Tunisie', '🇹🇳', 'mea', 'Tunisia', ['tunis', 'sfax']),
  C('DZ', 'Algérie', '🇩🇿', 'mea', 'Algeria', ['alger', 'algiers', 'oran']),
  C('SN', 'Sénégal', '🇸🇳', 'mea', 'Senegal', ['dakar']),
  C('CI', 'Côte d’Ivoire', '🇨🇮', 'mea', 'Ivory Coast', ['abidjan']),
  C('ZA', 'Afrique du Sud', '🇿🇦', 'mea', 'South Africa', ['cape town', 'le cap', 'johannesburg', 'durban', 'pretoria']),
  C('NG', 'Nigéria', '🇳🇬', 'mea', 'Nigeria', ['lagos', 'abuja']),
  C('KE', 'Kenya', '🇰🇪', 'mea', 'Kenya', ['nairobi']),
  C('GH', 'Ghana', '🇬🇭', 'mea', 'Ghana', ['accra']),
  C('RW', 'Rwanda', '🇷🇼', 'mea', 'Rwanda', ['kigali']),
  C('ET', 'Éthiopie', '🇪🇹', 'mea', 'Ethiopia', ['addis abeba', 'addis ababa']),
]

export const REGION_LABELS = [
  { id: 'eu-west', label: 'Europe de l’Ouest', emoji: '🇪🇺' },
  { id: 'uk-ie', label: 'Îles britanniques', emoji: '🇬🇧' },
  { id: 'eu-south', label: 'Europe du Sud', emoji: '🇪🇸' },
  { id: 'eu-north', label: 'Europe du Nord', emoji: '🇸🇪' },
  { id: 'eu-east', label: 'Europe centrale & de l’Est', emoji: '🇵🇱' },
  { id: 'na', label: 'Amérique du Nord', emoji: '🇺🇸' },
  { id: 'latam', label: 'Amérique latine', emoji: '🇧🇷' },
  { id: 'apac', label: 'Asie-Pacifique', emoji: '🇯🇵' },
  { id: 'mea', label: 'Moyen-Orient & Afrique', emoji: '🇦🇪' },
]

export const REGIONS = REGION_LABELS.map((r) => ({
  ...r,
  countries: COUNTRIES.filter((c) => c.region === r.id).map((c) => c.code),
}))

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]))
export const countryByCode = (code) => BY_CODE.get(code)
export const regionById = (id) => REGIONS.find((r) => r.id === id)
export const ALL_CODES = COUNTRIES.map((c) => c.code)

/** Codes des pays où le profil peut travailler sans visa (voir profile.workAuthorizations). */
export const EU_EEA_CODES = [
  'FR', 'BE', 'NL', 'LU', 'DE', 'AT', 'IE', 'ES', 'PT', 'IT', 'GR', 'MT', 'CY', 'HR', 'SI',
  'SE', 'DK', 'FI', 'EE', 'LV', 'LT', 'PL', 'CZ', 'SK', 'HU', 'RO', 'BG', 'IS', 'NO',
]

const codesOfRegions = (ids) =>
  COUNTRIES.filter((c) => ids.includes(c.region)).map((c) => c.code)

const EUROPE_IDS = ['eu-west', 'uk-ie', 'eu-south', 'eu-north', 'eu-east']

/**
 * Zones parapluie : une annonce remote annonce souvent « Worldwide » ou
 * « Europe » plutôt qu'un pays. Un poste ouvert à l'Europe est ouvert à la
 * France — sans ces règles, tous les postes remote seraient écartés.
 */
const UMBRELLAS = [
  { terms: ['worldwide', 'anywhere', 'global', 'international', 'any location', 'monde entier'], codes: ALL_CODES },
  { terms: ['europe', 'european union', 'eu only', 'eu timezones', 'cet timezone', 'emea'], codes: codesOfRegions(EUROPE_IDS) },
  { terms: ['americas', 'north america', 'amérique du nord'], codes: codesOfRegions(['na', 'latam']) },
  { terms: ['latin america', 'latam', 'south america', 'amérique latine'], codes: codesOfRegions(['latam']) },
  { terms: ['asia pacific', 'apac', 'asia', 'asie'], codes: codesOfRegions(['apac']) },
  { terms: ['africa', 'afrique'], codes: ['ZA', 'NG', 'KE', 'GH', 'RW', 'ET', 'EG', 'MA', 'TN', 'DZ', 'SN', 'CI'] },
  { terms: ['middle east', 'moyen-orient', 'gcc'], codes: ['AE', 'SA', 'QA', 'BH', 'KW', 'OM', 'IL', 'TR'] },
]

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Supprime les diacritiques : « Genève » et « Geneve », « Suède » et « suede »
 * doivent être équivalents, que ce soit dans une annonce ou dans la recherche.
 */
export const fold = (s = '') =>
  String(s)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

// Une regex par pays, compilée une fois, sur les termes sans accents. \b évite
// que « in » (Inde) matche « Berlin » ou « ma » (Maroc) matche « manager ».
const COUNTRY_RE = COUNTRIES.map((c) => ({
  code: c.code,
  re: new RegExp(
    `\\b(${[c.name, c.nameEn, ...c.match].filter(Boolean).map((t) => escapeRe(fold(t))).join('|')})\\b`,
    'i',
  ),
}))

const UMBRELLA_RE = UMBRELLAS.map((u) => ({
  codes: u.codes,
  re: new RegExp(`\\b(${u.terms.map((t) => escapeRe(fold(t))).join('|')})\\b`, 'i'),
}))

// Les localisations issues du JSON-LD sont souvent des codes ISO nus
// (« Remote — FR / Remote — DE »). On ne les accepte qu'en majuscules pour ne
// pas confondre avec des mots courants.
const ISO_RE = /\b[A-Z]{2}\b/g

/**
 * @param {string} locationText champ localisation de l'offre
 * @returns {{countries:string[], regions:string[], worldwide:boolean}}
 */
export function detectGeo(locationText = '') {
  const text = String(locationText)
  const folded = fold(text)
  const codes = new Set()

  for (const { code, re } of COUNTRY_RE) {
    if (re.test(folded)) codes.add(code)
  }
  // Les codes ISO se cherchent dans le texte d'origine : la casse est le seul
  // indice qui distingue « FR » (pays) de « fr » (mot quelconque).
  for (const m of text.matchAll(ISO_RE)) {
    if (BY_CODE.has(m[0])) codes.add(m[0])
  }

  let worldwide = false
  for (const { codes: umbrellaCodes, re } of UMBRELLA_RE) {
    if (re.test(folded)) {
      umbrellaCodes.forEach((c) => codes.add(c))
      if (umbrellaCodes.length === ALL_CODES.length) worldwide = true
    }
  }

  const countries = [...codes]
  const regions = [...new Set(countries.map((c) => BY_CODE.get(c).region))]
  return { countries, regions, worldwide }
}

/** Libellé court pour l'affichage : « France, Allemagne » ou « 42 pays ». */
export function summarizeCountries(codes, { max = 3 } = {}) {
  if (!codes.length) return 'Localisation non identifiée'
  if (codes.length > max) return `${codes.length} pays éligibles`
  return codes.map((c) => `${countryByCode(c)?.emoji || ''} ${countryByCode(c)?.name || c}`).join(', ')
}
