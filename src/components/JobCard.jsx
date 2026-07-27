import { useState } from 'react'
import { formatMoney } from '../lib/currency.js'
import { RELOCATION_LABEL } from '../lib/relocation.js'
import { countryByCode } from '../data/geo.js'

const scoreClass = (s) => (s >= 70 ? 'high' : s >= 50 ? 'mid' : 'low')

export default function JobCard({ job, onWriteEmail, application }) {
  const [open, setOpen] = useState(false)
  const a = job.analysis

  // Priorité aux pays que l'utilisateur a demandés, sinon ceux détectés.
  const displayedCountries = a.matchedCountries?.length ? a.matchedCountries : a.countries

  const relocBadge =
    a.relocation.status === 'yes' ? 'good' : a.relocation.status === 'no' ? 'bad' : 'warn'

  return (
    <div className="job">
      <div className="job-top">
        <div className={`score ${scoreClass(a.score)}`}>
          <div className="val">{a.score}</div>
          <div className="lbl">match</div>
        </div>

        <div className="grow">
          <h3>
            {job.url ? (
              <a href={job.url} target="_blank" rel="noreferrer">
                {job.title} ↗
              </a>
            ) : (
              job.title
            )}
          </h3>
          <div className="company">
            {job.company} · {job.location}
            {job.publishedAt && ` · ${new Date(job.publishedAt).toLocaleDateString('fr-FR')}`}
          </div>

          <div className="badges">
            <span className="badge">{job.source}</span>
            {job.isDemo && <span className="badge warn">offre fictive</span>}
            {a.salary ? (
              <span className="badge good">
                {formatMoney(a.salary.minEur, 'EUR', { compact: true })}–
                {formatMoney(a.salary.maxEur, 'EUR', { compact: true })} /an
                {a.salary.currency !== 'EUR' && ` (${a.salary.currency})`}
              </span>
            ) : (
              <span className="badge">salaire non communiqué</span>
            )}
            <span className={`badge ${relocBadge}`}>{RELOCATION_LABEL[a.relocation.status]}</span>
            {job.remote && <span className="badge info">remote</span>}
            {/* Une offre « worldwide » couvre 85 pays : on met en avant ceux que
                tu as demandés, et on résume le reste. */}
            {a.worldwide ? (
              <span className="badge">🌍 ouverte au monde entier</span>
            ) : displayedCountries.length > 4 ? (
              <span className="badge">🌍 {a.countries.length} pays éligibles</span>
            ) : (
              displayedCountries.map((code) => {
                const c = countryByCode(code)
                return c ? (
                  <span className="badge" key={code}>
                    {c.emoji} {c.name}
                  </span>
                ) : null
              })
            )}
            {a.needsVisa && <span className="badge warn">visa à prévoir</span>}
            {application?.status && (
              <span className="badge info">suivi : {application.status}</span>
            )}
          </div>

          <div className="chips" style={{ marginTop: 9 }}>
            {a.matchedSkills.slice(0, 8).map((s) => (
              <span className="chip match" key={s}>
                ✓ {s}
              </span>
            ))}
          </div>

          <div className="actions">
            <button className="primary" onClick={() => onWriteEmail(job)}>
              ✉️ Rédiger le mail
            </button>
            <button className="ghost" onClick={() => setOpen((v) => !v)}>
              {open ? 'Masquer le détail' : 'Pourquoi ce score ?'}
            </button>
            {job.url && (
              <a href={job.url} target="_blank" rel="noreferrer">
                <button className="ghost">Voir l’annonce ↗</button>
              </a>
            )}
          </div>
        </div>
      </div>

      {open && (
        <div className="breakdown">
          {a.reasons.map((r) => (
            <div className="breakdown-row" key={r.label}>
              <span className="label">{r.label}</span>
              <span className="bar">
                <span style={{ width: `${(r.points / r.max) * 100}%` }} />
              </span>
              <span className="mono" style={{ width: 48, flexShrink: 0 }}>
                {r.points}/{r.max}
              </span>
              <span className="detail">{r.detail}</span>
            </div>
          ))}

          {a.missingSkills.length > 0 && (
            <p className="muted" style={{ marginBottom: 0 }}>
              Non mentionné dans l’annonce : {a.missingSkills.join(', ')}
            </p>
          )}
          {a.relocation.evidence && (
            <p className="muted" style={{ marginBottom: 0 }}>
              Extrait déménagement : <em>{a.relocation.evidence}</em>
            </p>
          )}
          <div className="excerpt">{a.plainText.slice(0, 1200)}…</div>
        </div>
      )}
    </div>
  )
}
