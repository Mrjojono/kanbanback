# Kanban API — Backend

Backend (API REST + temps réel) de l'application **Kanban Board**, une application de gestion de tâches en mode Kanban avec collaboration en temps réel.

L'API permet de gérer des tableaux (boards), colonnes, tâches, commentaires et labels, avec authentification, journal d'activité et notifications push. Les données sont stockées dans **Firebase Firestore** et l'authentification est gérée par **Firebase Auth**.

> **Documentation interactive de l'API** : disponible sur `/docs` (Swagger) une fois le serveur lancé.

---

## Technologies

| Rôle | Technologie |
|---|---|
| Framework | [NestJS](https://nestjs.com) (TypeScript) |
| Base de données | Firebase **Firestore** |
| Authentification | Firebase Auth (tokens ID) |
| Temps réel | Socket.IO |
| Notifications push | Firebase Cloud Messaging (FCM) |
| Documentation API | Swagger (`@nestjs/swagger`) |
| Tests | Jest (unitaires) |

---

## Fonctionnalités

- **Authentification**
  - `POST /auth/register` — création de compte (email + mot de passe)
  - `POST /auth/login` — connexion, renvoie un `accessToken`
  - `GET /auth/me` — profil de l'utilisateur connecté
  - Les mots de passe sont gérés par Firebase (jamais stockés par le backend)
- **Tableaux (boards)** : CRUD, gestion des membres avec rôles (**RBAC** : admin / member / viewer)
- **Colonnes** : CRUD, réorganisation par glisser-déposer (`order`)
- **Tâches** : CRUD, déplacement entre colonnes, réordonnancement, filtres (colonne, assigné, priorité, label, recherche, échéance), tri et **pagination**
- **Labels** : CRUD (étiquettes colorées)
- **Commentaires** : CRUD, compteur de commentaires
- **Journal d'activité** : trace de toutes les actions sur un tableau (`GET /boards/:boardId/activities`)
- **Temps réel** : événements Socket.IO poussés aux clients connectés sur un tableau
- **Notifications FCM** : envoi automatique à la personne assignée à une tâche
- **Emails (Resend)** : bienvenue à l'inscription, notification d'assignation de tâche, invitation à un board, notification de changement de rôle
- **Validation** : `class-validator` sur toutes les entrées (whitelist activée)

---

## Prérequis

- **Node.js** ≥ 20 (avec `fetch` global)
- **npm**
- Un projet **Firebase** avec :
  - Firestore activé
  - Authentication (email/mot de passe) activée
  - Cloud Messaging activé (pour les notifications)

---

## Installation

```bash
# 1. Installer les dépendances
npm install

# 2. Placer la clé de compte de service Firebase
#    Créer le dossier credentials/ et y copier le fichier de service account du projet Firebase
mkdir -p credentials
#   puis déposer firebase-service-account.json dedans

# 3. Copier le fichier d'environnement et le compléter
cp .env.example .env
```

### Variables d'environnement (`.env`)

| Variable | Description |
|---|---|
| `PORT` | Port du serveur (défaut `3000`) |
| `JWT_SECRET` | (non utilisé actuellement, réservé) |
| `JWT_EXPIRES_IN` | (non utilisé actuellement, réservé) |
| `FIREBASE_PROJECT_ID` | ID du projet Firebase |
| `FIREBASE_CLIENT_EMAIL` | Email du compte de service |
| `FIREBASE_PRIVATE_KEY` | Clé privée du compte de service |
| `FIREBASE_WEB_API_KEY` | **Clé Web** du projet Firebase (nécessaire pour `/auth/register` et `/auth/login`) |
| `RESEND_API_KEY` | Clé API Resend — nécessaire pour envoyer les emails transactionnels |
| `RESEND_FROM` | Expéditeur des emails (défaut `Atlas Kanban <no-reply@atlas.dev>`) |
| `FRONTEND_URL` | URL du frontend utilisée dans les liens des emails (défaut `http://localhost:4200`) |

> ⚠️ **Sécurité** : ne jamais committer le `.env` ni le fichier `credentials/firebase-service-account.json`.
> Ces fichiers sont déjà exclus via `.gitignore`.

---

## Démarrage

```bash
# Développement (avec rechargement automatique)
npm run start:dev

# Production
npm run build
npm run start:prod
```

Le serveur écoute sur `http://localhost:3000` (ou `$PORT`).

| Ressource | URL |
|---|---|
| Swagger UI | `http://localhost:3000/docs` |
| JSON OpenAPI | `http://localhost:3000/docs-json` |

---

## Utilisation de l'API

Toutes les routes (sauf `register` / `login`) exigent un header :

```
Authorization: Bearer <idToken>
```

L'`idToken` s'obtient via `POST /auth/login` (ou `POST /auth/register`) puis est vérifié par le `FirebaseAuthGuard`.

### Exemple rapide

```bash
# 1. Connexion
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"a@b.com","password":"secret"}'
# -> { "accessToken": "...", "user": { ... } }

# 2. Créer un tableau
curl -X POST http://localhost:3000/boards \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Mon projet"}'
```

---

## Temps réel (Socket.IO)

Le client se connecte au serveur Socket.IO puis rejoint la room d'un tableau :

```ts
const socket = io('http://localhost:3000');
socket.emit('joinBoard', boardId);          // rejoint la room "board:<boardId>"
socket.on('task:created', (task) => { /* ... */ });
```

Événements émis par le serveur :

| Domaine | Événements |
|---|---|
| Boards | `board:created`, `board:updated`, `board:deleted`, `board:members.updated` |
| Colonnes | `column:created`, `column:updated`, `column:deleted`, `column:reordered` |
| Tâches | `task:created`, `task:updated`, `task:moved`, `task:reordered`, `task:deleted` |
| Labels | `label:created`, `label:updated`, `label:deleted` |
| Commentaires | `comment:created`, `comment:deleted` |
| Journal | `activity:created` |

---

## Structure du projet

```
src/
├── main.ts                  # Bootstrap (CORS, ValidationPipe, Swagger)
├── app.module.ts
├── auth/                    # Authentification (register/login/me)
├── users/                   # Profils utilisateurs, tokens FCM, rôles
├── boards/                  # Tableaux + membres
├── columns/                 # Colonnes
├── tasks/                   # Tâches (CRUD, move, reorder, filtres)
├── comments/                # Commentaires
├── labels/                  # Labels
├── activities/              # Journal d'activité
├── notifications/           # Envoi FCM
├── email/                   # Emails transactionnels via Resend
├── realtime/                # Socket.IO (rooms par board)
├── common/                  # Guards (FirebaseAuth, Roles), décorateurs, filtres
└── config/                  # Initialisation Firebase Admin
```

Chaque module suit le pattern NestJS : `controller.ts`, `service.ts`, `dto/`, `entities/`, `module.ts`.

---

## Tests

```bash
# Tests unitaires
npm test

# Couverture
npm run test:cov
```

---

## Problèmes connus / limites

- Les endpoints `/auth/register` et `/auth/login` nécessitent `FIREBASE_WEB_API_KEY` dans le `.env` (clé Web du projet Firebase).
- Le tri de l'historique d'activité se fait en mémoire (évite un index composé Firestore).
- La pagination des tâches est appliquée côté serveur après filtrage.

---

## Améliorations futures

- Frontend (Angular) — en cours de développement
- Mode sombre (dark mode)
- Support hors-ligne (offline)
