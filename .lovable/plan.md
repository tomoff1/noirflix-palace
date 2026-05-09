## Objectif

Transformer Redflix en clone visuel et fonctionnel de **game2move.fr** : dark néon (violet/cyan/rose), navbar pilule arrondie, cartes glassmorphism, sections multiples, présence temps réel, votes 👍👎, espace admin complet.

## Direction artistique

- **Fond** : noir profond + halos radiaux violet/cyan
- **Logo** : "GAME2MOVE" en gradient rose→violet→cyan (mais on garde le nom REDFLIX ou on rename ? — dis-moi)
- **Navbar** : pilule arrondie flottante (Logo · Menu déroulant · 🔔 · Avatar+pseudo)
- **Cartes** : `rounded-2xl`, fond `bg-white/5`, border `border-white/10`, backdrop-blur, glow néon au hover
- **Boutons** : pilules avec gradient ou bordure néon
- **Tags** : petites pilules colorées (iOS, Android, PC, Vidéo, Musique, version)
- **Typo** : Inter / SF-like, pas de monospace partout (on retire le côté brutaliste actuel)

## Sections / Routes

```text
/                  Accueil (welcome, présence, derniers films, derniers DL)
/films             Catalogue films (existant /browse renommé)
/films/$id         Page film (existante)
/watch/$id         Lecteur (existant)
/telechargements   Liste logiciels/apps avec tags + DL count + votes
/quiz              Mini-jeu quiz (questions, score)
/demande-film      Formulaire de demande
/communaute        Liste utilisateurs + présence
/discussion        Chat global (realtime)
/support           FAQ + form contact
/admin             Dashboard existant + onglets DL / Quiz / Demandes
/auth              Connexion / inscription (restylée)
```

## Composants nouveaux

- `PillNavbar` (remplace Navbar) : pilule flottante, menu déroulant mobile complet
- `WelcomeCard` : "Bon après-midi, {pseudo} 👋" + statut connecté
- `LiveTicker` : bandeau scrolling "🚀 Serveur ultra rapide…"
- `PresencePanel` : "X utilisateur(s) actif(s)" + avatars temps réel (Supabase Realtime presence)
- `DownloadCard` : image + tags + titre + desc + taille + DL count + bouton Télécharger + 👍👎
- `QuizPlayer` : catégories, difficulté, question + 4 réponses, score
- `FilmRequestForm` : titre + année + commentaire
- `NotificationBell` : popover avec annonces admin

## Backend (nouvelles tables)

- `downloads` : id, title, description, image_url, file_url, platform (ios/android/pc/mac), category (musique/vidéo/jeu/outil), version, size_mb, downloads_count, created_at — RLS : SELECT public-auth, ALL admin
- `download_votes` : download_id, user_id, value (1/-1) — RLS : owner
- `film_requests` : id, user_id, title, year, note, status (pending/approved/rejected) — RLS : owner SELECT/INSERT, admin ALL
- `quiz_questions` : id, category, difficulty, question, choices[], answer_index — RLS : auth SELECT, admin ALL
- `quiz_scores` : id, user_id, score, played_at — RLS : owner
- `chat_messages` : id, user_id, content, created_at — RLS : auth SELECT, owner INSERT, admin DELETE — realtime ON
- `notifications` : id, title, body, created_at — RLS : auth SELECT, admin ALL

Présence : Supabase Realtime presence channel (pas besoin de table).

## Admin étendu

Onglets ajoutés dans `/admin` :
- **Téléchargements** : CRUD downloads (upload image + fichier vers buckets)
- **Quiz** : CRUD questions
- **Demandes** : approuver/rejeter, marquer fait
- **Notifications** : poster une annonce globale
- **Chat** : modérer messages

## Phase 1 (cette itération — ~12 fichiers)

Pour ne pas tout faire d'un coup et garder un site fonctionnel :

1. Migration : tables `downloads`, `download_votes`, `film_requests`, `notifications`, `chat_messages` + RLS
2. Refonte `styles.css` (palette néon glass, retirer brutaliste)
3. Nouveau `PillNavbar` (remplace Navbar)
4. Nouvelle homepage (`routes/index.tsx`) : Welcome + Presence + LiveTicker + derniers films + derniers DL
5. Page `/telechargements` + `DownloadCard` + votes
6. Page `/demande-film` + form
7. `Footer` simplifié style game2move
8. Onglets admin Téléchargements + Demandes

**Phase 2** (prochain message) : Quiz, Discussion realtime, Communauté, Notifications, Support.

## Questions avant de lancer

1. **Nom du site** : on garde "REDFLIX" ou on rename (ex. "NOIRFLIX", autre) ?
2. Tu valides la **Phase 1** d'abord puis Phase 2 après, ou tu veux tout d'un coup (~25 fichiers, plus risqué) ?
