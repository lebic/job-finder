import { useEffect, useState, useCallback } from 'react'
import { buildEmailFromTemplate, buildEmailWithClaude, suggestLanguage, mailtoLink } from '../lib/email.js'

export default function EmailModal({ job, profile, onClose, onSaveApplication, saved }) {
  const [engine, setEngine] = useState('template')
  const [lang, setLang] = useState(() => suggestLanguage(job))
  const [tone, setTone] = useState('sober')
  const [askRelocation, setAskRelocation] = useState(true)
  const [mentionSalary, setMentionSalary] = useState(false)
  const [extraNote, setExtraNote] = useState('')
  const [to, setTo] = useState(saved?.to || '')

  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)

  const generate = useCallback(
    async (withEngine = engine) => {
      setError(null)
      const opts = { lang, tone, askRelocation, mentionSalary, extraNote }
      if (withEngine === 'claude') {
        setBusy(true)
        try {
          const mail = await buildEmailWithClaude(job, profile, opts)
          setSubject(mail.subject)
          setBody(mail.body)
        } catch (e) {
          setError(e.message)
          const fallback = buildEmailFromTemplate(job, profile, opts)
          setSubject(fallback.subject)
          setBody(fallback.body)
        } finally {
          setBusy(false)
        }
      } else {
        const mail = buildEmailFromTemplate(job, profile, opts)
        setSubject(mail.subject)
        setBody(mail.body)
      }
    },
    [job, profile, engine, lang, tone, askRelocation, mentionSalary, extraNote],
  )

  // Régénère à chaque changement d'option, sauf en mode Claude (appel payant → manuel).
  useEffect(() => {
    if (engine === 'template') generate('template')
  }, [engine, lang, tone, askRelocation, mentionSalary, generate])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const copy = async () => {
    await navigator.clipboard.writeText(`${subject}\n\n${body}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
    onSaveApplication(job, { status: 'draft', subject, body, to })
  }

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-head">
          <div>
            <h2>Mail de candidature — {job.title}</h2>
            <p className="muted" style={{ margin: '3px 0 0' }}>
              {job.company} · {job.location} · match {job.analysis.score}/100
            </p>
          </div>
          <button className="ghost" onClick={onClose}>
            Fermer ✕
          </button>
        </div>

        <div className="modal-controls">
          <div>
            <label htmlFor="eng">Moteur</label>
            <select id="eng" value={engine} onChange={(e) => setEngine(e.target.value)}>
              <option value="template">Template local (instantané)</option>
              <option value="claude">Claude API (clé requise)</option>
            </select>
          </div>
          <div>
            <label htmlFor="lg">Langue</label>
            <select id="lg" value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="fr">Français</option>
              <option value="en">Anglais</option>
            </select>
          </div>
          <div>
            <label htmlFor="tn">Ton</label>
            <select id="tn" value={tone} onChange={(e) => setTone(e.target.value)}>
              <option value="sober">Sobre</option>
              <option value="warm">Chaleureux</option>
              <option value="direct">Direct</option>
            </select>
          </div>
          <div>
            <label htmlFor="to">Destinataire (si connu)</label>
            <input
              id="to"
              type="email"
              placeholder="recrutement@entreprise.com"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginBottom: 12 }}>
          <label className="checkbox">
            <input type="checkbox" checked={askRelocation} onChange={(e) => setAskRelocation(e.target.checked)} />
            Aborder le déménagement
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={mentionSalary}
              onChange={(e) => setMentionSalary(e.target.checked)}
              disabled={!job.analysis.salary}
            />
            Mentionner le salaire {!job.analysis.salary && '(non communiqué)'}
          </label>
        </div>

        <div className="field">
          <label htmlFor="note">Consigne ou accroche personnelle (optionnel)</label>
          <input
            id="note"
            placeholder="ex : j'ai testé votre produit, j'ai une remarque sur l'onboarding…"
            value={extraNote}
            onChange={(e) => setExtraNote(e.target.value)}
          />
        </div>

        {error && (
          <div className="notice error">
            {error}
            <br />
            <span className="muted">Le mail affiché est celui du moteur template, en repli.</span>
          </div>
        )}

        <div className="field">
          <label htmlFor="sj">Objet</label>
          <input id="sj" value={subject} onChange={(e) => setSubject(e.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="bd">Corps du mail (modifiable)</label>
          <textarea id="bd" rows={20} value={body} onChange={(e) => setBody(e.target.value)} />
        </div>

        <div className="modal-actions">
          <button onClick={() => generate()} disabled={busy}>
            {busy ? <><span className="spinner" /> Rédaction…</> : '↻ Régénérer'}
          </button>
          <button onClick={copy}>{copied ? '✓ Copié' : '📋 Copier objet + corps'}</button>
          <a href={mailtoLink({ to, subject, body })}>
            <button className="primary">Ouvrir dans mon client mail</button>
          </a>
          <button
            className="ghost"
            onClick={() => {
              onSaveApplication(job, { status: 'sent', subject, body, to })
              onClose()
            }}
          >
            Marquer comme envoyé
          </button>
        </div>

        <p className="muted" style={{ marginBottom: 0 }}>
          Rien n’est envoyé automatiquement : le bouton ouvre ton client mail avec le brouillon
          pré-rempli, tu relis et tu envoies. Pense à joindre ton CV.
        </p>
      </div>
    </div>
  )
}
