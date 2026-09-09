import { useEffect, useMemo, useState } from 'react'
import profile from './data/profile.js'
import { regionById } from './data/geo.js'
import { refreshRates } from './lib/currency.js'
import { searchAllProviders } from './lib/providers/index.js'
import { enrichJob, filterAndSort } from './lib/scoring.js'
import {
  loadFilters,
  saveFilters,
  loadApplications,
  saveApplication,
  removeApplication,
  loadTargets,
  saveTargets,
} from './lib/storage.js'
import CvPanel from './components/CvPanel.jsx'
import Projects from './components/Projects.jsx'
import Filters from './components/Filters.jsx'
import JobCard from './components/JobCard.jsx'
import EmailModal from './components/EmailModal.jsx'
import Tracker from './components/Tracker.jsx'
import Targets from './components/Targets.jsx'
import Watch from './components/Watch.jsx'

const DEFAULT_FILTERS = {
  query: 'react',
  countries: ['FR', 'BE', 'LU', 'CH', 'DE', 'NL'],
  remote: 'any',
  relocation: 'any',
  currency: 'EUR',
  salaryMin: 45000,
  salaryMax: 90000,
  includeUnknownSalary: true,
  minScore: 0,
  sortBy: 'score',
  // Pour les entreprises ciblées, on veut voir tout ce qu'elles publient plutôt
  // que de filtrer sur les mots-clés du poste.
  ignoreQueryForTargets: true,
}

const TABS = [
  { id: 'search', label: '🔎 Offres & filtres' },
  { id: 'watch', label: '📡 Veille quotidienne' },
  { id: 'targets', label: '🎯 Entreprises ciblées' },
  { id: 'cv', label: '📄 Mon CV' },
  { id: 'projects', label: '🚀 Mes projets' },
  { id: 'tracker', label: '📬 Suivi des candidatures' },
]

export default function App() {
  const [tab, setTab] = useState('search')
  const [filters, setFilters] = useState(() => migrateFilters(loadFilters()))
  const [rawJobs, setRawJobs] = useState([])
  const [meta, setMeta] = useState({ errors: [], usedDemo: false, searched: false, careerCount: 0 })
  const [loading, setLoading] = useState(false)
  const [ratesVersion, setRatesVersion] = useState(0)
  const [emailJob, setEmailJob] = useState(null)
  const [applications, setApplications] = useState(() => loadApplications())
  const [targets, setTargets] = useState(() => loadTargets())

  // Taux de change au démarrage, puis recalcul des scores (salaires en EUR).
  useEffect(() => {
    refreshRates().then(() => setRatesVersion((v) => v + 1))
  }, [])

  useEffect(() => {
    saveFilters(filters)
  }, [filters])

  const search = async () => {
    setLoading(true)
    try {
      const { jobs, errors, notes, usedDemo, careerCount } = await searchAllProviders({
        query: filters.query,
        limit: 60,
        targets,
        ignoreQueryForTargets: filters.ignoreQueryForTargets,
      })
      setRawJobs(jobs)
      // Comptage par entreprise ciblée, pour le retour visuel dans l'onglet Cibles.
      const countsByLabel = {}
      for (const j of jobs) {
        if (!j.sourceKind) continue
        const label = j.source.split(' · ').pop()
        countsByLabel[label] = (countsByLabel[label] || 0) + 1
      }
      setMeta({ errors, notes, usedDemo, searched: true, careerCount, countsByLabel })
    } finally {
      setLoading(false)
    }
  }

  // Le scoring dépend des filtres et des taux : on le recalcule à la volée
  // plutôt que de relancer un appel réseau.
  const results = useMemo(() => {
    const enriched = rawJobs.map((j) => enrichJob(j, { profile, filters }))
    return { all: enriched, visible: filterAndSort(enriched, filters) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawJobs, filters, ratesVersion])

  const handleSaveApplication = (job, patch) => {
    setApplications(
      saveApplication(job.id, {
        ...patch,
        title: job.title,
        company: job.company,
        location: job.location,
        url: job.url,
      }),
    )
  }

  const { identity } = profile

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>
            {identity.firstName} {identity.lastName} — {identity.title}
          </h1>
          <div className="sub">
            {identity.location} · {identity.email} · Recherche :{' '}
            {profile.preferences.roles.join(' / ')}
          </div>
        </div>
        <div className="links">
          {identity.links.github && (
            <a href={identity.links.github} target="_blank" rel="noreferrer">
              <button className="ghost">GitHub ↗</button>
            </a>
          )}
          {identity.links.linkedin && (
            <a href={identity.links.linkedin} target="_blank" rel="noreferrer">
              <button className="ghost">LinkedIn ↗</button>
            </a>
          )}
          {identity.links.website && (
            <a href={identity.links.website} target="_blank" rel="noreferrer">
              <button className="ghost">Site ↗</button>
            </a>
          )}
          <button className="ghost" onClick={() => window.print()}>
            Imprimer / PDF
          </button>
        </div>
      </header>

      <nav className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}
            {t.id === 'tracker' && Object.keys(applications).length > 0
              ? ` (${Object.keys(applications).length})`
              : ''}
            {t.id === 'targets' && targets.length > 0 ? ` (${targets.length})` : ''}
          </button>
        ))}
      </nav>

      {tab === 'watch' && <Watch />}
      {tab === 'targets' && (
        <Targets
          targets={targets}
          onChange={(next) => setTargets(saveTargets(next))}
          lastRun={meta}
        />
      )}
      {tab === 'cv' && <CvPanel profile={profile} />}
      {tab === 'projects' && <Projects projects={profile.projects} />}
      {tab === 'tracker' && (
        <Tracker
          applications={applications}
          onUpdate={(id, patch) => setApplications(saveApplication(id, patch))}
          onRemove={(id) => setApplications(removeApplication(id))}
        />
      )}

      {tab === 'search' && (
        <div className="layout">
          <Filters
            filters={filters}
            onChange={setFilters}
            onSearch={search}
            loading={loading}
            ratesVersion={ratesVersion}
            targetCount={targets.filter((t) => t.enabled !== false).length}
          />

          <main>
            {meta.usedDemo && (
              <div className="notice">
                Aucune API n’a répondu (hors-ligne, blocage réseau ou quota). Les offres affichées
                viennent du <strong>jeu de démonstration fictif</strong> — ne candidate pas dessus.
              </div>
            )}
            {meta.notes?.length > 0 && (
              <div className="notice info">
                {meta.notes.map((n, i) => (
                  <div key={i}>{n}</div>
                ))}
              </div>
            )}
            {meta.errors.length > 0 && !meta.usedDemo && (
              <div className="notice">
                Sources partiellement indisponibles :{' '}
                {meta.errors.map((e) => `${e.provider} (${e.message})`).join(' · ')}
              </div>
            )}

            <div className="results-head">
              <div>
                <strong>
                  {results.visible.length} offre{results.visible.length > 1 ? 's' : ''}
                </strong>{' '}
                <span className="muted">
                  {results.all.length > 0 &&
                    `sur ${results.all.length} récupérées · ${results.all.length - results.visible.length} écartées par tes filtres`}
                  {meta.careerCount > 0 &&
                    ` · ${meta.careerCount} lue(s) directement sur des pages carrière`}
                </span>
              </div>
              {results.visible.length > 0 && (
                <span className="muted">
                  Score médian :{' '}
                  {median(results.visible.map((j) => j.analysis.score))}/100
                </span>
              )}
            </div>

            {!meta.searched && !loading && (
              <div className="empty">
                <p>Règle tes filtres à gauche puis lance la recherche.</p>
                <p className="muted">
                  Sources interrogées : Remotive, Arbeitnow et Jobicy (API publiques, sans clé).
                </p>
              </div>
            )}

            {meta.searched && results.visible.length === 0 && !loading && (
              <div className="empty">
                <p>Aucune offre ne passe tes filtres.</p>
                <p className="muted">
                  Essaie d’élargir les régions, de baisser le salaire minimum ou de cocher « garder
                  les offres sans salaire annoncé ».
                </p>
              </div>
            )}

            {results.visible.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                application={applications[job.id]}
                onWriteEmail={setEmailJob}
              />
            ))}
          </main>
        </div>
      )}

      {emailJob && (
        <EmailModal
          job={emailJob}
          profile={profile}
          saved={applications[emailJob.id]}
          onClose={() => setEmailJob(null)}
          onSaveApplication={handleSaveApplication}
        />
      )}
    </div>
  )
}

/**
 * Les filtres enregistrés avant le passage au niveau pays contiennent des ids de
 * région : on les convertit en listes de pays au lieu de les jeter.
 */
function migrateFilters(stored) {
  const next = { ...DEFAULT_FILTERS, ...(stored || {}) }
  if (!stored?.countries && Array.isArray(stored?.regions)) {
    const legacy = { fr: ['FR'], uk: ['GB', 'IE'], 'remote-ww': [] }
    next.countries = [
      ...new Set(
        stored.regions.flatMap((id) => legacy[id] || regionById(id)?.countries || []),
      ),
    ]
  }
  delete next.regions
  return next
}

function median(nums) {
  if (!nums.length) return 0
  const s = [...nums].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2)
}
