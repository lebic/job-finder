# Job Finder

Une app React (Vite, sans backend) qui réunit quatre choses :

1. **Ton CV** et **tes projets en ligne** présentés proprement (imprimables en PDF).
2. Des **filtres de recherche** : pays visés (85 pays, regroupés en régions), mode de travail, aide
   au déménagement, tranche de salaire dans n'importe quelle devise — **toujours comparée en euros**.
3. Une **recherche d'offres réelles** sur plusieurs job boards, avec un **score de correspondance
   expliqué** (`Pourquoi ce score ?` détaille chaque point gagné).
4. Un **rédacteur de mail de candidature** personnalisé par offre, plus un suivi des candidatures.

## Démarrage

Node 18+ requis (Vite 5).

```bash
npm install
```

```bash
npm run dev
```

Puis ouvre http://localhost:5173.

## La seule chose à remplir

`src/data/profile.js` — identité, compétences, expériences, formation, langues, projets,
préférences. Tout le reste s'en déduit : le score des offres, le contenu des mails, l'onglet CV.

Les champs suffixés `En` (`titleEn`, `taglineEn`, `motivationsEn`, `roleEn`,
`noticePeriodEn`) servent aux mails en anglais. Si tu les supprimes, la version
française est réutilisée telle quelle.

## Ce qui est réel, ce qui est estimé

| Élément | Statut |
| --- | --- |
| Offres d'emploi (job boards) | **Réelles** — API publiques Remotive, Arbeitnow, Jobicy (sans clé). Un jeu fictif de secours s'affiche seulement si toutes échouent, signalé par un bandeau. |
| Offres des entreprises ciblées | **Réelles, lues à la source** — voir « Lecture directe des pages carrière » ci-dessous. |
| Taux de change | **Réels** — exchangerate-api, puis frankfurter (BCE), puis currency-api en repli ; taux statiques si tout échoue (affiché sous les champs de salaire). |
| Salaire de l'offre | **Estimé** — la plupart des annonces ne l'exposent pas en champ structuré, il est extrait du texte (`src/lib/salary.js`) puis annualisé et converti en EUR. Jobicy fournit parfois une vraie fourchette, utilisée en priorité. |
| Aide au déménagement | **Estimée** — aucun board ne l'expose. Détection par mots-clés (`relocation package`, `visa sponsorship`, `prime de déménagement`…) → `mentionnée` / `refus explicite` / `non précisé`. L'extrait justificatif est affiché dans le détail du score. |
| Pays de l'offre | **Déduit** — depuis le champ localisation : nom du pays (FR/EN, accents ignorés), grandes villes tech, code ISO en majuscules (`Remote — DE`), et zones parapluie (`Worldwide` → tous les pays, `Europe`/`EMEA` → les pays européens). Une offre ciblée sur un pays demandé marque plus qu'un « worldwide » qui t'inclut par défaut. |
| Besoin de visa | **Déduit** — comparaison entre le pays de l'offre et `identity.workAuthorizations` du profil (`EU` couvre l'UE/EEE). Badge « visa à prévoir » et question adaptée dans le mail. |
| Score de correspondance | **Calculé localement** — compétences 45 pts, emplacement 20, salaire 20, déménagement 10, séniorité 5. Détail visible par offre. |

Pas de LinkedIn ni d'Indeed : ni l'un ni l'autre n'expose d'API publique de recherche, et leurs
conditions d'utilisation interdisent le scraping.

## Lecture directe des pages carrière

Onglet **🎯 Entreprises ciblées** : tu colles l'URL de la page carrière d'une entreprise, et à
chaque recherche ses offres sont lues à la source, mélangées aux résultats des job boards et notées
de la même façon.

Le navigateur ne peut pas lire le HTML d'un autre domaine (same-origin). Le travail est donc fait
par `POST /api/scrape`, servi par le serveur Vite — donc **disponible en `npm run dev` et
`npm run preview`, pas dans un `dist/` déployé sur un hébergeur statique**. Deux stratégies, dans
cet ordre :

**1. Endpoint public de l'ATS**, quand l'URL en désigne un — c'est le cas le plus fréquent et le
plus complet (description entière, parfois la fourchette de salaire réelle).

| ATS | URL à coller | Vérifié |
| --- | --- | --- |
| Greenhouse | `boards.greenhouse.io/<slug>` | ✅ (Doctolib : 136 offres) |
| Lever | `jobs.lever.co/<slug>` | ✅ (Voodoo : 34 offres) |
| Ashby | `jobs.ashbyhq.com/<slug>` | ✅ (OpenAI : 752 offres, salaires structurés) |
| SmartRecruiters | `jobs.smartrecruiters.com/<slug>` | ✅ (Visa) |
| Workable | `apply.workable.com/<slug>` | ⚠️ code en place, non vérifié faute de compte de test |
| Recruitee | `<slug>.recruitee.com` | ⚠️ idem |
| Personio | `<slug>.jobs.personio.de` | ⚠️ idem |

**2. Données structurées JSON-LD** pour toute autre URL. Google exige le format
`schema.org/JobPosting` pour l'indexation, donc la plupart des pages d'offre l'embarquent. Si l'URL
collée est une **page de liste** sans JSON-LD, ses liens d'offres sont suivis sur **un seul niveau,
12 pages maximum, 3 en parallèle** — et le bandeau te dit combien de liens ont été trouvés et
combien ont été lus, jamais de troncature silencieuse.

Limite réelle et assumée : une page carrière entièrement rendue en JavaScript et sans JSON-LD
(Canonical, Datadog, Pigment testés) n'est pas lisible. L'erreur est explicite et te renvoie vers
l'URL de l'ATS de l'entreprise, qui existe presque toujours. Cette limite disparaîtrait avec un
navigateur headless (Playwright) — ~300 Mo de dépendances, beaucoup plus lent : à demander si le
besoin se présente.

Le scraper se comporte en client poli : User-Agent identifiable, timeout de 12 s, concurrence
bornée, aucun retry agressif, 40 cibles maximum par recherche.

## Mails de candidature

Deux moteurs, choisis dans la fenêtre de rédaction :

- **Template local** (par défaut) : instantané, hors-ligne, déterministe. FR/EN × 3 tons.
- **Claude API** (optionnel) : rédaction plus fine. Copie `.env.example` vers `.env`, renseigne
  `ANTHROPIC_API_KEY`, relance `npm run dev`. La clé est lue **côté serveur** par le middleware de
  `vite.config.js` (`POST /api/generate-email`) et n'atteint jamais le navigateur. En cas d'erreur,
  l'app retombe automatiquement sur le template.

Le prompt interdit explicitement d'inventer expérience, chiffre ou techno absents du profil.

**Rien n'est envoyé automatiquement.** Le bouton « Ouvrir dans mon client mail » remplit un
brouillon (`mailto:`) que tu relis et envoies toi-même — et où tu joins ton CV. C'est volontaire :
un envoi automatisé de masse finit en spam et se retourne contre une candidature.

## Suivi

Chaque mail copié ou marqué comme envoyé alimente l'onglet **Suivi des candidatures**
(statut modifiable, export JSON). Stockage en `localStorage`, donc local à ce navigateur.

## Ajouter une source d'offres

Crée `src/lib/providers/ma-source.js` exportant `{ id, label, note, async search({query, limit}) }`
qui renvoie des objets normalisés :

```js
{ id, source, url, title, company, companyLogo, location, remote,
  contract, publishedAt, description, tags, salaryText, salaryStructured? }
```

puis ajoute-le au tableau `PROVIDERS` de `src/lib/providers/index.js`. Le scoring, les filtres et
les mails fonctionnent sans autre modification.

## Structure

```
server/                 endpoints du serveur Vite (Node, pas envoyé au navigateur)
  api.js                routeur : /api/generate-email, /api/scrape
  ats.js                connecteurs ATS + reconnaissance de l'URL carrière
  jsonld.js             lecture des données structurées JobPosting
  http.js               fetch poli (UA, timeout, concurrence bornée)
src/
  data/profile.js       ← à remplir
  data/geo.js           85 pays (villes, codes ISO), régions, zones parapluie
  lib/currency.js       taux de change + conversion EUR
  lib/salary.js         extraction du salaire depuis du texte libre
  lib/relocation.js     détection de l'aide au déménagement
  lib/scoring.js        enrichissement, score expliqué, filtres, tri
  lib/email.js          templates FR/EN + appel Claude
  lib/storage.js        persistance localStorage
  lib/providers/        un fichier par job board + careers.js (appelle /api/scrape)
  components/           CvPanel, Projects, Filters, CountryPicker, JobCard,
                        EmailModal, Tracker, Targets
```

### Ajouter un pays ou une ville

Une seule ligne dans `src/data/geo.js` :

```js
C('VN', 'Vietnam', '🇻🇳', 'apac', 'Vietnam', ['hanoi', 'ho chi minh', 'saigon']),
```

Code ISO2, nom français, drapeau, région, nom anglais, puis les villes ou variantes à reconnaître
dans les annonces. Les accents sont gérés automatiquement — inutile de dupliquer « Genève » et
« Geneve ».


(Site en construction..) 