import CountryPicker from './CountryPicker.jsx'
import { CURRENCIES, toEUR, formatMoney, getRatesState } from '../lib/currency.js'

export default function Filters({ filters, onChange, onSearch, loading, ratesVersion, targetCount = 0 }) {
  const set = (patch) => onChange({ ...filters, ...patch })

  const rates = getRatesState()
  const minEur = toEUR(filters.salaryMin, filters.currency)
  const maxEur = toEUR(filters.salaryMax, filters.currency)
  const isEur = filters.currency === 'EUR'

  return (
    <div className="sidebar">
      <div className="card">
        <h2>Recherche</h2>

        <div className="field">
          <label htmlFor="q">Mots-clés du poste</label>
          <input
            id="q"
            value={filters.query}
            placeholder="react, node, full-stack…"
            onChange={(e) => set({ query: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && onSearch()}
          />
        </div>

        {targetCount > 0 && (
          <label className="checkbox" style={{ marginBottom: 12 }}>
            <input
              type="checkbox"
              checked={filters.ignoreQueryForTargets}
              onChange={(e) => set({ ignoreQueryForTargets: e.target.checked })}
            />
            Tout voir chez mes {targetCount} entreprise(s) ciblée(s)
          </label>
        )}

        <button className="primary" style={{ width: '100%' }} onClick={onSearch} disabled={loading}>
          {loading ? <><span className="spinner" /> Recherche…</> : 'Chercher les offres'}
        </button>

        <p className="muted" style={{ margin: '10px 0 0' }}>
          {targetCount > 0
            ? `3 job boards + ${targetCount} page(s) carrière lue(s) à la source.`
            : '3 job boards. Ajoute des entreprises dans l’onglet Cibles pour lire leurs offres directement à la source.'}
        </p>
      </div>

      <div className="card">
        <h2>Pays souhaités</h2>
        <CountryPicker
          selected={filters.countries}
          onChange={(countries) => set({ countries })}
        />

        <div className="field" style={{ marginTop: 14 }}>
          <label htmlFor="remote">Mode de travail</label>
          <select id="remote" value={filters.remote} onChange={(e) => set({ remote: e.target.value })}>
            <option value="any">Peu importe</option>
            <option value="remote">100 % remote</option>
            <option value="hybrid">Hybride (ou remote)</option>
            <option value="onsite">Sur site</option>
          </select>
        </div>
      </div>

      <div className="card">
        <h2>Aide au déménagement</h2>
        <div className="field">
          <select value={filters.relocation} onChange={(e) => set({ relocation: e.target.value })}>
            <option value="any">Peu importe</option>
            <option value="required">Uniquement si mentionnée</option>
            <option value="exclude-no">Exclure les refus explicites</option>
          </select>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          Détecté par analyse du texte de l’annonce (relocation package, visa sponsorship, prime de
          déménagement…). Une offre « non précisé » peut quand même en proposer — le mail généré pose
          la question.
        </p>
      </div>

      <div className="card">
        <h2>Tranche de salaire</h2>

        <div className="field">
          <label htmlFor="cur">Devise de saisie</label>
          <select id="cur" value={filters.currency} onChange={(e) => set({ currency: e.target.value })}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="row field">
          <div>
            <label htmlFor="smin">Minimum / an</label>
            <input
              id="smin"
              type="number"
              min="0"
              step="1000"
              value={filters.salaryMin}
              onChange={(e) => set({ salaryMin: Number(e.target.value) })}
            />
          </div>
          <div>
            <label htmlFor="smax">Maximum / an</label>
            <input
              id="smax"
              type="number"
              min="0"
              step="1000"
              value={filters.salaryMax}
              onChange={(e) => set({ salaryMax: Number(e.target.value) })}
            />
          </div>
        </div>

        {!isEur && (
          <p className="muted" style={{ marginTop: 0 }} key={ratesVersion}>
            ≈ {formatMoney(minEur, 'EUR')} – {formatMoney(maxEur, 'EUR')} par an
          </p>
        )}
        <p className="muted mono" style={{ margin: 0 }}>
          {rates.live
            ? `Taux du ${rates.updatedAt} (${rates.source})`
            : 'Taux statiques de repli — aucune source joignable'}{' '}
          · comparaison toujours faite en euros
        </p>

        <label className="checkbox" style={{ marginTop: 12 }}>
          <input
            type="checkbox"
            checked={filters.includeUnknownSalary}
            onChange={(e) => set({ includeUnknownSalary: e.target.checked })}
          />
          Garder les offres sans salaire annoncé
        </label>
      </div>

      <div className="card">
        <h2>Tri & seuil</h2>
        <div className="field">
          <label htmlFor="sort">Trier par</label>
          <select id="sort" value={filters.sortBy} onChange={(e) => set({ sortBy: e.target.value })}>
            <option value="score">Score de correspondance</option>
            <option value="salary">Salaire (EUR)</option>
            <option value="date">Date de publication</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="ms">Score minimum : {filters.minScore}/100</label>
          <input
            id="ms"
            type="range"
            min="0"
            max="90"
            step="5"
            value={filters.minScore}
            onChange={(e) => set({ minScore: Number(e.target.value) })}
          />
        </div>
      </div>
    </div>
  )
}
