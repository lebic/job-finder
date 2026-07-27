export default function Projects({ projects }) {
  const sorted = [...projects].sort(
    (a, b) => Number(b.featured) - Number(a.featured) || (b.year || 0) - (a.year || 0),
  )

  return (
    <div>
      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Projets en ligne</h2>
        <p className="muted" style={{ margin: 0 }}>
          Les projets marqués « mis en avant » sont automatiquement cités dans les mails de
          candidature générés.
        </p>
      </div>

      <div className="projects">
        {sorted.map((p) => (
          <div className="project" key={p.name}>
            <h3>
              {p.name} {p.featured && <span className="badge info">mis en avant</span>}
            </h3>
            <p className="tagline">{p.tagline}</p>
            <p style={{ margin: '0 0 10px', fontSize: 14 }}>{p.description}</p>
            <div className="chips">
              {p.stack.map((s) => (
                <span className="chip skill" key={s}>
                  {s}
                </span>
              ))}
            </div>
            <div className="actions">
              {p.url && (
                <a href={p.url} target="_blank" rel="noreferrer">
                  <button className="tiny">Voir en ligne ↗</button>
                </a>
              )}
              {p.repo && (
                <a href={p.repo} target="_blank" rel="noreferrer">
                  <button className="tiny ghost">Code ↗</button>
                </a>
              )}
              {p.year && <span className="muted" style={{ marginLeft: 'auto' }}>{p.year}</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
