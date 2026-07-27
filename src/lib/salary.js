/**
 * Extraction d'un salaire depuis du texte libre (les job boards ne renvoient
 * quasiment jamais de champ structuré) puis normalisation en EUR annuels bruts.
 */
import { toEUR } from './currency.js'

const SYMBOL_TO_CURRENCY = {
  '€': 'EUR',
  $: 'USD',
  'us$': 'USD',
  'ca$': 'CAD',
  'a$': 'AUD',
  '£': 'GBP',
  '¥': 'JPY',
  '₹': 'INR',
  '₪': 'ILS',
  'chf': 'CHF',
  'zł': 'PLN',
  'kr': 'SEK',
}

const CODE_RE =
  /\b(EUR|USD|GBP|CHF|CAD|AUD|NZD|SEK|NOK|DKK|PLN|CZK|HUF|RON|BGN|JPY|SGD|HKD|INR|BRL|MXN|ZAR|AED|ILS|TRY|KRW)\b/i

export const PERIOD_MULTIPLIER = {
  year: 1,
  month: 12,
  week: 52,
  day: 220, // jours ouvrés
  hour: 1750, // ~35h/semaine sur 50 semaines
}

function detectCurrency(text) {
  const code = text.match(CODE_RE)
  if (code) return code[1].toUpperCase()
  const lower = text.toLowerCase()
  for (const [sym, cur] of Object.entries(SYMBOL_TO_CURRENCY)) {
    if (lower.includes(sym)) return cur
  }
  return null
}

function detectPeriod(text) {
  const t = text.toLowerCase()
  if (/(per hour|\/\s*h(?:our|r)?\b|hourly|horaire|de l'heure)/.test(t)) return 'hour'
  if (/(per day|\/\s*day|daily|par jour|\btjm\b)/.test(t)) return 'day'
  if (/(per week|\/\s*week|weekly|par semaine)/.test(t)) return 'week'
  if (/(per month|\/\s*mo(?:nth)?\b|monthly|par mois|mensuel|brut mensuel)/.test(t)) return 'month'
  return 'year'
}

/** "85k" → 85000 ; "85 000" → 85000 ; "85,000" → 85000 */
function parseAmount(raw) {
  let s = raw.trim().toLowerCase().replace(/\s| | /g, '')
  const hasK = s.endsWith('k')
  if (hasK) s = s.slice(0, -1)
  // Sépare milliers vs décimales : "85,000" → 85000 ; "85,5" → 85.5
  if (/[.,]\d{3}\b/.test(s)) s = s.replace(/[.,](?=\d{3}\b)/g, '')
  s = s.replace(',', '.')
  const n = parseFloat(s)
  if (Number.isNaN(n)) return null
  return hasK ? n * 1000 : n
}

const NUM = String.raw`\d{1,3}(?:[.,\s  ]\d{3})*(?:[.,]\d+)?k?|\d+(?:[.,]\d+)?k?`
const RANGE_RE = new RegExp(String.raw`(${NUM})\s*(?:-|–|—|to|and|à|a)\s*(${NUM})`, 'i')
const SINGLE_RE = new RegExp(String.raw`(?:[€$£¥₹]|\b(?:eur|usd|gbp|chf)\b)\s*(${NUM})`, 'i')

/**
 * @returns {{min:number,max:number,currency:string,period:string,minEur:number,maxEur:number,midEur:number,raw:string}|null}
 */
export function parseSalary(text) {
  if (!text) return null
  const clean = String(text).replace(/<[^>]*>/g, ' ').replace(/&nbsp;?/gi, ' ')

  // On ne garde qu'un extrait autour d'un indice de salaire pour éviter d'attraper
  // « 10 000 utilisateurs » ou « fondée en 2015 ».
  const cueIndex = clean
    .toLowerCase()
    .search(/(salary|salaire|compensation|rémunération|remuneration|package|pay range|base pay|ctc|brut)/)
  const scope = cueIndex >= 0 ? clean.slice(Math.max(0, cueIndex - 40), cueIndex + 220) : clean

  const currency = detectCurrency(scope) || detectCurrency(clean)
  if (!currency) return null

  const period = detectPeriod(scope)
  const mult = PERIOD_MULTIPLIER[period] ?? 1

  let min = null
  let max = null
  const range = scope.match(RANGE_RE)
  if (range) {
    min = parseAmount(range[1])
    max = parseAmount(range[2])
  } else {
    const single = scope.match(SINGLE_RE)
    if (single) min = max = parseAmount(single[1])
  }
  if (min == null || max == null) return null
  if (max < min) [min, max] = [max, min]

  // Garde-fou : une annonce annuelle sous 5 000 dans une devise "forte" est
  // probablement un faux positif (numéro, effectif, etc.).
  const annualMin = min * mult
  if (period === 'year' && annualMin < 5000) return null
  if (annualMin > 5_000_000) return null

  const minEur = toEUR(min * mult, currency)
  const maxEur = toEUR(max * mult, currency)
  if (minEur == null) return null

  return {
    min,
    max,
    currency,
    period,
    minEur: Math.round(minEur),
    maxEur: Math.round(maxEur),
    midEur: Math.round((minEur + maxEur) / 2),
    raw: (range || scope.match(SINGLE_RE))?.[0]?.trim() || null,
  }
}
