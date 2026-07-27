import { useMemo, useState } from 'react'
import { COUNTRIES, REGIONS, countryByCode, fold } from '../data/geo.js'

/**
 * Sélection au pays près. Les régions restent des raccourcis : cliquer sur
 * l'en-tête coche ou décoche tous ses pays, et affiche l'état partiel.
 */
export default function CountryPicker({ selected = [], onChange }) {
  const [query, setQuery] = useState('')
  const [openRegions, setOpenRegions] = useState(() => initiallyOpen(selected))

  const set = new Set(selected)
  const q = fold(query.trim())

  const matches = useMemo(() => {
    if (!q) return null
    return new Set(
      COUNTRIES.filter((c) => {
        // Code ISO : égalité stricte, sinon « DE » remonterait Bordeaux et la Hollande.
        if (fold(c.code) === q) return true
        if (fold(c.name).includes(q) || fold(c.nameEn).includes(q)) return true
        // Villes : au moins 3 caractères, pour éviter le bruit sur 2 lettres.
        return q.length >= 3 && c.match.some((t) => fold(t).includes(q))
      }).map((c) => c.code),
    )
  }, [q])

  const toggleCountry = (code) =>
    onChange(set.has(code) ? selected.filter((c) => c !== code) : [...selected, code])

  const toggleRegion = (region) => {
    const all = region.countries.every((c) => set.has(c))
    onChange(
      all
        ? selected.filter((c) => !region.countries.includes(c))
        : [...new Set([...selected, ...region.countries])],
    )
  }

  const toggleOpen = (id) =>
    setOpenRegions((prev) => ({ ...prev, [id]: !prev[id] }))

  return (
    <div>
      <div className="field">
        <input
          value={query}
          placeholder="Filtrer : allemagne, berlin, DE…"
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {REGIONS.map((region) => {
        const visible = matches
          ? region.countries.filter((c) => matches.has(c))
          : region.countries
        if (!visible.length) return null

        const chosen = region.countries.filter((c) => set.has(c)).length
        const state = chosen === 0 ? 'none' : chosen === region.countries.length ? 'all' : 'partial'
        const isOpen = matches ? true : openRegions[region.id]

        return (
          <div key={region.id} className="region-group">
            <div className="region-head">
              <button
                className={`chip ${state !== 'none' ? 'on' : ''}`}
                onClick={() => toggleRegion(region)}
                title={state === 'all' ? 'Tout décocher' : 'Tout cocher'}
              >
                {region.emoji} {region.label}
                {state === 'partial' && ` · ${chosen}/${region.countries.length}`}
                {state === 'all' && ' · tout'}
              </button>
              {!matches && (
                <button className="tiny ghost" onClick={() => toggleOpen(region.id)}>
                  {isOpen ? '▾' : '▸'} {region.countries.length} pays
                </button>
              )}
            </div>

            {isOpen && (
              <div className="chips region-countries">
                {visible.map((code) => {
                  const c = countryByCode(code)
                  return (
                    <button
                      key={code}
                      className={`chip ${set.has(code) ? 'on' : ''}`}
                      onClick={() => toggleCountry(code)}
                    >
                      {c.emoji} {c.name}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}

      <div className="row" style={{ marginTop: 10 }}>
        <button className="tiny ghost" onClick={() => onChange([])} disabled={!selected.length}>
          Tout effacer
        </button>
        <button
          className="tiny ghost"
          onClick={() => onChange(COUNTRIES.map((c) => c.code))}
          disabled={selected.length === COUNTRIES.length}
        >
          Tout le monde
        </button>
      </div>

      <p className="muted" style={{ marginBottom: 0 }}>
        {selected.length === 0
          ? 'Aucun pays sélectionné = aucune restriction géographique.'
          : `${selected.length} pays retenu(s) : ${selected
              .slice(0, 5)
              .map((c) => countryByCode(c)?.name || c)
              .join(', ')}${selected.length > 5 ? '…' : ''}`}
      </p>
    </div>
  )
}

/** On déplie les régions qui contiennent déjà une sélection partielle. */
function initiallyOpen(selected) {
  const set = new Set(selected)
  const open = {}
  for (const r of REGIONS) {
    const chosen = r.countries.filter((c) => set.has(c)).length
    open[r.id] = chosen > 0 && chosen < r.countries.length
  }
  return open
}
