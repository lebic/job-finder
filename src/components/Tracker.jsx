import { APPLICATION_STATUS } from '../lib/storage.js'

export default function Tracker({ applications, onUpdate, onRemove }) {
  const rows = Object.entries(applications).sort(
    ([, a], [, b]) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0),
  )

  if (!rows.length) {
    return (
      <div className="empty">
        <p>Aucune candidature suivie.</p>
        <p className="muted">
          Copie ou marque un mail comme envoyé depuis une offre : elle apparaîtra ici.
        </p>
      </div>
    )
  }

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(applications, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'candidatures.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="card">
      <div className="results-head">
        <h2 style={{ margin: 0 }}>{rows.length} candidature(s) suivie(s)</h2>
        <button className="ghost" onClick={exportJson}>
          ⬇ Exporter en JSON
        </button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Poste</th>
              <th>Entreprise</th>
              <th>Destinataire</th>
              <th>Statut</th>
              <th>Maj</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map(([id, app]) => (
              <tr key={id}>
                <td>
                  {app.url ? (
                    <a href={app.url} target="_blank" rel="noreferrer">
                      {app.title} ↗
                    </a>
                  ) : (
                    app.title
                  )}
                  <div className="muted">{app.location}</div>
                </td>
                <td>{app.company}</td>
                <td className="mono">{app.to || '—'}</td>
                <td>
                  <select
                    value={app.status || 'draft'}
                    onChange={(e) => onUpdate(id, { status: e.target.value })}
                  >
                    {APPLICATION_STATUS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="muted">
                  {app.updatedAt ? new Date(app.updatedAt).toLocaleDateString('fr-FR') : '—'}
                </td>
                <td>
                  <button className="tiny ghost" onClick={() => onRemove(id)}>
                    Retirer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
