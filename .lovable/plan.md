# Plan de livraison — Grosse mise à jour NoirFlix

8 features + audit en un seul message = trop de risques de bugs. Je propose 3 phases livrées dans des messages successifs. Tu valides cette phase 1 et je continue ensuite.

## Phase 1 — Quick wins haute valeur (CE MESSAGE)

Features qui apportent énormément sans risque technique majeur :

### 1. Watchlists multiples
- Nouvelle table `watchlists` (nom, emoji, public/privé) + `watchlist_items`
- Page `/mes-listes` : créer, renommer, supprimer, partager via URL
- Bouton "Ajouter à une liste" sur la page film (remplace le simple favori)

### 2. Bandes-annonces YouTube
- Champ `trailer_youtube_id` sur `movies`
- Bouton "▶ Bande-annonce" sur page film → modal lecteur YouTube
- Champ admin pour le coller (juste l'ID ou l'URL complète)

### 3. Niveaux / XP & Badges
- Table `user_xp` (xp, level) + `user_badges`
- +5 XP par film vu, +2 par commentaire, +1 par vote, +20 par film terminé
- Badges auto : "Cinéphile" (10 films), "Critique" (20 commentaires), "Pionnier" (top 10 inscrits), "Marathon" (5 films en 1 jour)
- Affichage sur `/profil` et chip niveau dans la navbar

### 4. Notifications in-app (cloche fonctionnelle)
- La cloche existe déjà mais sert peu. La rendre vraiment utile :
  - Nouveaux films ajoutés
  - Réponses à tes commentaires
  - Annonces admin
- Table `user_notifications` (lue/non lue) + badge rouge avec compteur

### 5. Audit & fix bugs (pass complet)
- Test admin panel, lecteur mobile, auth, pages publiques
- Fix erreurs console, requêtes en boucle, états perdus

## Phase 2 (prochain message) — Features avancées

- **Recommandations IA perso** (Lovable AI sur historique de visionnage)
- **Sous-titres multiples** (.vtt + sélecteur langue dans lecteur)
- **Notifications push web** (VAPID, service worker, abonnement navigateur)

## Phase 3 (message suivant) — Gros morceaux

- **Profils multiples par compte** (refonte session, sélecteur au login)
- **Watchparty** (Realtime Supabase, sync lecture, chat live dans la salle)

## Détails techniques Phase 1

- **Migration unique** : `watchlists`, `watchlist_items`, `user_xp`, `user_badges`, `user_notifications` + colonne `trailer_youtube_id` sur `movies` + RLS owner + fonctions RPC `award_xp(action)`, `mark_notif_read`
- **Triggers Postgres** : auto-XP sur insert dans `watch_history`, `movie_comments`, `movie_ratings`
- **Pages nouvelles** : `/mes-listes`, `/mes-listes/$id`
- **Composants** : `WatchlistPicker`, `TrailerModal`, `LevelBadge`, `NotificationBell` (refonte)
- **Admin** : onglet "Notifs" pour broadcast + champ trailer dans éditeur film

## Ce qui ne change PAS en Phase 1

- Style visuel (déjà poli)
- Auth flow
- Lecteur vidéo (juste ajout sous-titres en Phase 2)
- Structure navbar (juste cloche améliorée)

Estimation Phase 1 : ~15 fichiers, 1 migration. Risque modéré et contenu.

Tu valides la Phase 1 ?
