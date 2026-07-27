/**
 * Utilitaires réseau côté serveur, partagés par les connecteurs.
 * On se comporte en client poli : User-Agent identifiable, timeout court,
 * concurrence bornée. Pas de retry agressif, pas de contournement de blocage.
 */
// ASCII uniquement : les valeurs d'en-tête HTTP n'acceptent pas l'UTF-8.
const UA = 'job-finder/1.0 (personal job-search app; one request per career page)'

export async function fetchText(url, { timeout = 12000, headers = {} } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: { 'user-agent': UA, accept: '*/*', ...headers },
    })
    if (!res.ok) throw new Error(`HTTP ${res.status} sur ${short(url)}`)
    return await res.text()
  } catch (err) {
    if (err.name === 'AbortError') throw new Error(`Timeout (${timeout} ms) sur ${short(url)}`)
    throw err
  } finally {
    clearTimeout(timer)
  }
}

export async function fetchJson(url, opts) {
  const text = await fetchText(url, { ...opts, headers: { accept: 'application/json', ...opts?.headers } })
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`Réponse non-JSON de ${short(url)}`)
  }
}

/** Exécute des tâches en parallèle borné, sans jamais rejeter. */
export async function mapLimit(items, limit, fn) {
  const results = []
  let cursor = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++
      try {
        results[index] = { ok: true, value: await fn(items[index], index) }
      } catch (err) {
        results[index] = { ok: false, error: String(err?.message || err) }
      }
    }
  })
  await Promise.all(workers)
  return results
}

const short = (url) => {
  try {
    return new URL(url).host
  } catch {
    return url.slice(0, 60)
  }
}

/** &lt;p&gt; → <p> : plusieurs ATS renvoient du HTML échappé. */
export function unescapeHtml(s = '') {
  return String(s)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
}
