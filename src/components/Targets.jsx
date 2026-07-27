import { useState } from 'react'
import { atsHint } from '../lib/atsHint.js'

const SUGGESTIONS = [
  { label: 'Doctolib', url: 'https://boards.greenhouse.io/doctolib' },
  { label: 'Discord', url: 'https://boards.greenhouse.io/discord' },
  { label: 'Duolingo', url: 'https://boards.greenhouse.io/duolingo' },
  { label: 'Voodoo', url: 'https://jobs.lever.co/voodoo' },
  { label: 'OpenAI', url: 'https://jobs.ashbyhq.com/openai' },
]

export default function Targets({ targets, onChange, lastRun }) {
  const [url, setUrl] = useState('')
  const [label, setLabel] = useState('')

  const hint = atsHint(url)

  const add = (entry) => {
    const next = {
      id: `t-${entry.url.toLowerCase()}`,
      label: entry.label?.trim() || guessLabel(entry.url),
      url: entry.url.trim(),
      enabled: true,
    }
    if (targets.some((t) => t.id === next.id)) return
    onChange([...targets, next])
    setUrl('')
    setLabel('')
  }

  const submit = (e) => {
    e.preventDefault()
    if (hint.kind === 'invalid') return
    add({ url, label })
  }

  const toggle = (id) =>
    onChange(targets.map((t) => (t.id === id ? { ...t, enabled: !t.enabled } : t)))
  const remove = (id) => onChange(targets.filter((t) => t.id !== id))

  const errorsById = new Map((lastRun?.errors || []).map((e) => [e.provider, e.message]))
  const countsByLabel = lastRun?.countsByLabel || {}

  return (
    <div>
      <div className="card">
        <h2>Entreprises ciblées</h2>
        <p style={{ marginTop: 0 }}>
          Colle l’URL de la page carrière d’une entreprise. À chaque recherche, ses offres sont lues{' '}
          <strong>directement à la source</strong> — pas via un job board — et notées comme les
          autres.
        </p>
        <p className="muted" style={{ marginBottom: 0 }}>
          Si l’URL est celle d’un ATS connu (Greenhouse, Lever, Ashby, Workable, SmartRecruiters,
          Recruitee, Personio), l’endpoint public de l’ATS est utilisé : description complète et
          parfois la fourchette de salaire réelle. Sinon, les données structurées JSON-LD de la page
          sont lues. Les pages entièrement rendues en JavaScript et sans JSON-LD ne sont pas
          lisibles — l’erreur te le dira explicitement.
        </p>
      </div>

      <div className="card">
        <form onSubmit={submit}>
          <div className="row field" style={{ alignItems: 'flex-end' }}>
            <div style={{ flex: 3 }}>
              <label htmlFor="turl">URL de la page carrière</label>
              <input
                id="turl"
                value={url}
                placeholder="https://boards.greenhouse.io/doctolib"
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <div style={{ flex: 2 }}>
              <label htmlFor="tlabel">Nom affiché (optionnel)</label>
              <input
                id="tlabel"
                value={label}
                placeholder="Doctolib"
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>
            <div style={{ flex: 0 }}>
              <button className="primary" type="submit" disabled={hint.kind === 'invalid'}>
                Ajouter
              </button>
            </div>
          </div>
        </form>

        {url.trim() && (
          <p className="muted" style={{ marginTop: 0 }}>
            {hint.kind === 'ats' && <>✓ {hint.label} reconnu — endpoint officiel de l’ATS.</>}
            {hint.kind === 'jsonld' && <>Aucun ATS reconnu → {hint.label}.</>}
            {hint.kind === 'invalid' && <>⚠︎ {hint.label || 'URL incomplète'}.</>}
          </p>
        )}

        <div className="chips" style={{ marginTop: 6 }}>
          <span className="muted" style={{ marginRight: 4 }}>
            Exemples à tester :
          </span>
          {SUGGESTIONS.filter((s) => !targets.some((t) => t.url === s.url)).map((s) => (
            <button key={s.url} className="chip" onClick={() => add(s)}>
              + {s.label}
            </button>
          ))}
        </div>
      </div>

      {targets.length === 0 ? (
        <div className="empty">
          <p>Aucune entreprise ciblée.</p>
          <p className="muted">
            La recherche interroge alors uniquement les job boards. Ajoute les boîtes qui
            t’intéressent : c’est là que tu candidates le plus tôt, avant que l’offre soit relayée
            partout.
          </p>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Entreprise</th>
                  <th>Source</th>
                  <th>Dernière lecture</th>
                  <th>Active</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {targets.map((t) => {
                  const h = atsHint(t.url)
                  const error = errorsById.get(t.label) || errorsById.get(t.url)
                  const count = countsByLabel[t.label]
                  return (
                    <tr key={t.id}>
                      <td>
                        <strong>{t.label}</strong>
                        <div className="muted mono">{t.url}</div>
                      </td>
                      <td>
                        <span className={`badge ${h.kind === 'ats' ? 'good' : ''}`}>
                          {h.kind === 'ats' ? h.label : 'JSON-LD'}
                        </span>
                      </td>
                      <td>
                        {error ? (
                          <span className="badge bad" title={error}>
                            échec
                          </span>
                        ) : count != null ? (
                          <span className="badge good">
                            {count} offre{count > 1 ? 's' : ''}
                          </span>
                        ) : (
                          <span className="muted">—</span>
                        )}
                        {error && <div className="muted">{error}</div>}
                      </td>
                      <td>
                        <label className="checkbox">
                          <input
                            type="checkbox"
                            checked={t.enabled !== false}
                            onChange={() => toggle(t.id)}
                          />
                        </label>
                      </td>
                      <td>
                        <button className="tiny ghost" onClick={() => remove(t.id)}>
                          Retirer
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

/** boards.greenhouse.io/doctolib → Doctolib */
function guessLabel(url) {
  try {
    const u = new URL(url.startsWith('http') ? url : `https://${url}`)
    const seg = u.pathname.split('/').filter(Boolean)
    const raw = seg[0] || u.hostname.split('.')[0]
    return raw.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  } catch {
    return url
  }
}
