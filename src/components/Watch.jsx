import { useEffect, useState } from 'react'

/**
 * Recherche groupée sur les sources luxembourgeoises, déclenchée à la demande.
 *
 * Rien n'est planifié et rien ne part au chargement de la page : le seul
 * déclencheur d'appels sortants est le bouton ci-dessous. Le nombre exact de
 * requêtes émises et les domaines contactés sont affichés après chaque
 * exécution, pour qu'aucun appel ne soit invisible.
 */
export default function Watch() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [running, setRunning] = useState(false)
  const [log, setLog] = useState('')

  const loadLast = () =>
    fetch('/api/watch')
      .then(async (r) => {
        const d = await r.json()
        if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`)
        return d
      })
      .then((d) => { setData(d); setError(null) })
      .catch((e) => setError(e.message))

  // Lecture du dernier résultat sur disque : aucun appel vers l'extérieur.
  useEffect(() => { loadLast() }, [])

  const runNow = async () => {
    setRunning(true)
    setLog('')
    try {
      const res = await fetch('/api/watch/run', { method: 'POST' })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || `HTTP ${res.status}`)
      setLog(d.log || '')
      if (d.payload) { setData(d.payload); setError(null) } else await loadLast()
    } catch (e) {
      setError(e.message)
    } finally {
      setRunning(false)
    }
  }

  const minutesSince = data ? Math.round((Date.now() - new Date(data.date)) / 60000) : null
  const tooSoon = minutesSince !== null && minutesSince < 10

  const launcher = (
    <div className="card">
      <h2>Recherche Luxembourg</h2>
      <p style={{ marginTop: 0 }}>
        Interroge les entreprises suivies, les offres Moovijob surveillées et jobs.lu (si activé),
        puis note chaque offre selon ton profil <strong>et le trajet depuis Arlon</strong>.
      </p>
      <div className="row" style={{ alignItems: 'center', gap: 12 }}>
        <button className="primary" onClick={runNow} disabled={running} style={{ flex: '0 0 auto' }}>
          {running ? <><span className="spinner" /> Recherche en cours…</> : '▶ Lancer la recherche'}
        </button>
        <span className="muted" style={{ flex: 1 }}>
          {data
            ? `Dernière recherche il y a ${minutesSince} min · ${data.requests?.count ?? '?'} appel(s) réseau`
            : 'Aucune recherche enregistrée pour l’instant.'}
        </span>
      </div>
      {tooSoon && (
        <p className="muted" style={{ marginBottom: 0 }}>
          ⚠︎ Recherche récente. Relancer trop souvent déclenche le throttling des sources
          (Moovijob renvoie des 403 au bout de quelques exécutions rapprochées) — sans bénéfice,
          les offres ne changent pas d’une minute à l’autre.
        </p>
      )}
      {data?.requests?.byHost && (
        <p className="muted mono" style={{ margin: '8px 0 0' }}>
          Domaines contactés :{' '}
          {Object.entries(data.requests.byHost).map(([h, n]) => `${h} ×${n}`).join(' · ')}
        </p>
      )}
      {log && (
        <details style={{ marginTop: 10 }}>
          <summary className="muted">Journal de la dernière exécution</summary>
          <pre className="excerpt" style={{ whiteSpace: 'pre-wrap' }}>{log}</pre>
        </details>
      )}
    </div>
  )

  if (error && !data) {
    return (
      <div>
        {launcher}
        <div className="empty">
          <p>{error}</p>
          <p className="muted">
            Clique sur « Lancer la recherche » pour interroger les sources. Tu peux aussi la lancer
            en ligne de commande avec <code>npm run daily</code>.
          </p>
        </div>
      </div>
    )
  }
  if (!data) return <div>{launcher}</div>

  const fresh = data.offers.filter((o) => o.isNew)
  const rest = data.offers.filter((o) => !o.isNew)

  return (
    <div>
      {launcher}

      <div className="card">
        <p style={{ margin: 0 }}>
          Exécutée le <strong>{new Date(data.date).toLocaleString('fr-FR')}</strong> ·{' '}
          {data.scanned} offres collectées → {data.offers.length} retenues ·{' '}
          <strong>{data.newCount} nouveauté(s)</strong> depuis la fois précédente
        </p>
        <p className="muted" style={{ margin: '4px 0 0' }}>
          Trajet évalué depuis {data.home}. Rapport complet : <code>reports/latest.html</code>
        </p>
      </div>

      {data.expired?.length > 0 && (
        <div className="notice">
          {data.expired.length} offre(s) suivie(s) ont été retirées de Moovijob :{' '}
          {data.expired.map((u) => u.split('/').pop()).join(', ')}
        </div>
      )}
      {data.errors?.length > 0 && (
        <div className="notice">
          Sources indisponibles :{' '}
          {data.errors.map((e) => `${e.source} (${e.message})`).join(' · ')}
        </div>
      )}

      {fresh.length > 0 && <h2 style={{ marginTop: 20 }}>Nouveautés</h2>}
      {fresh.map((o) => <WatchOffer key={o.id} o={o} isNew />)}

      {rest.length > 0 && <h2 style={{ marginTop: 20 }}>Déjà vues ({rest.length})</h2>}
      {rest.map((o) => <WatchOffer key={o.id} o={o} />)}
    </div>
  )
}

const TIER_CLASS = { A: 'good', B: 'good', C: 'warn', D: 'bad' }

function WatchOffer({ o, isNew }) {
  return (
    <div className="job">
      <div className="job-top">
        <div className={`score ${o.score >= 70 ? 'high' : o.score >= 50 ? 'mid' : 'low'}`}>
          <div className="val">{o.score}</div>
          <div className="lbl">score</div>
        </div>
        <div className="grow">
          <h3>
            {o.url ? (
              <a href={o.url} target="_blank" rel="noreferrer">
                {o.title} ↗
              </a>
            ) : (
              o.title
            )}{' '}
            {isNew && <span className="badge info">nouveau</span>}
            {o.pureFrontend && <span className="badge good">front</span>}
          </h3>
          <div className="company">
            {o.company} · {o.location} · {o.source}
          </div>
          <div className="badges">
            <span className={`badge ${TIER_CLASS[o.commute.tier] || ''}`}>
              🚆 {o.commute.label}
              {o.commute.minutes ? ` — ${o.commute.minutes}` : ''}
            </span>
            {o.salary && (
              <span className="badge good">
                {o.salary.minEur.toLocaleString('fr-FR')}–{o.salary.maxEur.toLocaleString('fr-FR')} €/an
              </span>
            )}
            {o.validThrough && (
              <span className="badge warn">
                expire le {new Date(o.validThrough).toLocaleDateString('fr-FR')}
              </span>
            )}
          </div>
          <div className="chips" style={{ marginTop: 9 }}>
            {o.stack.map((s) => (
              <span className="chip match" key={s}>
                {s}
              </span>
            ))}
          </div>
          <p className="muted" style={{ margin: '8px 0 0' }}>
            Match métier {o.matchScore}/100 · trajet {o.commute.score}/100
            {o.commute.how ? ` · ${o.commute.how}` : ''}
          </p>
        </div>
      </div>
    </div>
  )
}
