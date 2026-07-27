const MONTHS_FR = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

function fmtPeriod(start, end) {
  const f = (v) => {
    if (!v) return 'aujourd’hui'
    const [y, m] = v.split('-')
    return m ? `${MONTHS_FR[Number(m) - 1]} ${y}` : y
  }
  return `${f(start)} → ${f(end)}`
}

export default function CvPanel({ profile }) {
  const { identity, skills, experiences, education, languages } = profile

  return (
    <div>
      <div className="card">
        <h2>Profil</h2>
        <h3>
          {identity.firstName} {identity.lastName} — {identity.title}
        </h3>
        <p className="muted" style={{ margin: '2px 0 10px' }}>
          {identity.location} · {identity.email}
          {identity.phone ? ` · ${identity.phone}` : ''}
        </p>
        <p style={{ margin: 0 }}>{identity.summary}</p>
      </div>

      <div className="cv-grid" style={{ marginTop: 16 }}>
        <div>
          <div className="card">
            <h2>Expériences</h2>
            {experiences.map((e, i) => (
              <div className="timeline-item" key={i}>
                <h3>
                  {e.role} · {e.company}
                </h3>
                <div className="meta">
                  {fmtPeriod(e.start, e.end)} · {e.location}
                </div>
                <ul>
                  {e.highlights.map((h, j) => (
                    <li key={j}>{h}</li>
                  ))}
                </ul>
                <div className="chips">
                  {e.stack.map((s) => (
                    <span className="chip skill" key={s}>
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <h2>Formation</h2>
            {education.map((e, i) => (
              <div className="timeline-item" key={i}>
                <h3>{e.degree}</h3>
                <div className="meta">
                  {e.school} · {e.start} → {e.end} · {e.location}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="card">
            <h2>Compétences</h2>
            {skills.map((s) => (
              <div className="skill-row" key={s.name}>
                <span className="name">{s.name}</span>
                <span className="skill-bar">
                  <span style={{ width: `${(s.level / 5) * 100}%` }} />
                </span>
                <span className="years">{s.years} ans</span>
              </div>
            ))}
          </div>

          <div className="card">
            <h2>Langues</h2>
            {languages.map((l) => (
              <div key={l.name} style={{ marginBottom: 6 }}>
                <strong>{l.name}</strong> <span className="muted">— {l.level}</span>
              </div>
            ))}
          </div>

          <div className="card">
            <h2>Recherche</h2>
            <p className="muted" style={{ marginTop: 0 }}>
              Postes visés : {profile.preferences.roles.join(', ')}
            </p>
            <p className="muted" style={{ margin: 0 }}>
              Séniorité : {profile.preferences.seniority} · Mode : {profile.preferences.remote} ·
              Disponible le {profile.preferences.availability} (préavis {profile.preferences.noticePeriod})
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
