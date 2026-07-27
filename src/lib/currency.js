/**
 * Conversion de devises vers l'euro.
 * Taux de repli statiques (approximatifs, mis à jour au besoin) + rafraîchissement
 * optionnel via frankfurter.app (gratuit, sans clé, CORS ouvert, données BCE).
 */
const FALLBACK_RATES_PER_EUR = {
  EUR: 1,
  USD: 1.09,
  GBP: 0.85,
  CHF: 0.94,
  CAD: 1.47,
  AUD: 1.63,
  NZD: 1.78,
  SEK: 11.3,
  NOK: 11.7,
  DKK: 7.46,
  PLN: 4.3,
  CZK: 25.1,
  HUF: 395,
  RON: 4.97,
  BGN: 1.96,
  JPY: 168,
  SGD: 1.46,
  HKD: 8.5,
  INR: 91,
  BRL: 5.9,
  MXN: 19.9,
  ZAR: 20.1,
  AED: 4.0,
  ILS: 4.1,
  TRY: 38,
  KRW: 1480,
}

export const CURRENCIES = Object.keys(FALLBACK_RATES_PER_EUR)

const state = {
  rates: { ...FALLBACK_RATES_PER_EUR },
  updatedAt: null,
  live: false,
  source: null,
}

export function getRatesState() {
  return { ...state, rates: { ...state.rates } }
}

/**
 * Sources de taux, essayées dans l'ordre. Toutes sont gratuites, sans clé et
 * ouvertes en CORS ; aucune n'est fiable à 100 % (blocages réseau, quotas), d'où
 * la chaîne de repli puis les taux statiques.
 */
const RATE_SOURCES = [
  {
    name: 'exchangerate-api',
    url: 'https://open.er-api.com/v6/latest/EUR',
    parse: (d) => (d.result === 'success' ? { rates: d.rates, date: d.time_last_update_utc } : null),
  },
  {
    name: 'frankfurter (BCE)',
    url: `https://api.frankfurter.app/latest?from=EUR&to=${CURRENCIES.filter((c) => c !== 'EUR').join(',')}`,
    parse: (d) => (d.rates ? { rates: d.rates, date: d.date } : null),
  },
  {
    name: 'currency-api',
    url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/eur.json',
    parse: (d) =>
      d.eur
        ? {
            // Cette source renvoie des codes en minuscules (et des cryptos qu'on ignore).
            rates: Object.fromEntries(
              CURRENCIES.filter((c) => d.eur[c.toLowerCase()] != null).map((c) => [
                c,
                d.eur[c.toLowerCase()],
              ]),
            ),
            date: d.date,
          }
        : null,
  },
]

/** Récupère les taux du jour. Échec silencieux → on garde les taux de repli. */
export async function refreshRates() {
  for (const source of RATE_SOURCES) {
    try {
      const res = await fetch(source.url)
      if (!res.ok) continue
      const parsed = source.parse(await res.json())
      if (!parsed) continue

      // On ne garde que les devises connues, et on complète les manquantes.
      const rates = { ...FALLBACK_RATES_PER_EUR }
      for (const c of CURRENCIES) {
        const v = Number(parsed.rates[c])
        if (v > 0) rates[c] = v
      }
      state.rates = { ...rates, EUR: 1 }
      state.updatedAt = formatDate(parsed.date)
      state.live = true
      state.source = source.name
      return getRatesState()
    } catch {
      /* source suivante */
    }
  }
  state.live = false
  state.source = 'taux statiques'
  return getRatesState()
}

function formatDate(raw) {
  const d = new Date(raw)
  return Number.isNaN(+d) ? String(raw || '') : d.toLocaleDateString('fr-FR')
}

/** Convertit un montant d'une devise vers l'euro. */
export function toEUR(amount, currency = 'EUR') {
  if (amount == null || Number.isNaN(amount)) return null
  const rate = state.rates[(currency || 'EUR').toUpperCase()]
  if (!rate) return null
  return amount / rate
}

/** Convertit un montant en euros vers une autre devise. */
export function fromEUR(amountEur, currency = 'EUR') {
  if (amountEur == null) return null
  const rate = state.rates[(currency || 'EUR').toUpperCase()]
  if (!rate) return null
  return amountEur * rate
}

export function formatMoney(amount, currency = 'EUR', { compact = false } = {}) {
  if (amount == null) return '—'
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
    notation: compact ? 'compact' : 'standard',
  }).format(amount)
}
