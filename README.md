# Kanban Board — Backend (NestJS)

> Backend API REST + temps réel de l'application Kanban Board pour la gestion de tâches d'équipes d'ingénieurs chez Atlas Tech Corp.

## Live Demo

- **Backend API** : https://kanbanback-xdp7.onrender.com
- **Swagger Documentation** : https://kanbanback-xdp7.onrender.com/docs
- **Frontend** : https://kanbanfront.vercel.app

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | demo@kanban.com | Demo@2026! |
| Member | alice@kanban.com | Demo@2026! |
| Member | bob@kanban.com | Demo@2026! |
| Viewer | clara@kanban.com | Demo@2026! |

## Features

### Core Features

- **Authentication**
  - `POST /auth/register` — user registration with email/password
  - `POST /auth/login` — secure login, returns Firebase ID token
  - `GET /auth/me` — current user profile
  - Passwords managed by Firebase Auth (never stored by backend)

- **Boards (CRUD)**
  - Create, read, update, delete boards
  - Add/remove members with role-based access control
  - Transfer board ownership
  - Member roles: `admin`, `member`, `viewer`

- **Columns (CRUD)**
  - Create, update, delete columns within a board
  - Reorder columns via drag-and-drop

- **Tasks (CRUD)**
  - Create tasks with title, description, priority, due date, labels, assignees
  - Move tasks between columns
  - Reorder tasks within a column
  - Checklist management (add, toggle, update)
  - Pagination, filtering (priority, assignee, label, due date), sorting, and search

- **Labels (CRUD)**
  - Create, update, delete colored labels per board
  - Assign labels to tasks

- **Comments**
  - Add, edit, delete comments on tasks
  - Comment count tracked on tasks

- **Real-Time Updates**
  - Socket.IO WebSocket integration
  - Live events for boards, columns, tasks, comments, labels, and activities
  - Room-based broadcasting (one room per board)

- **Activity Log**
  - Automatic logging of all actions (board, column, task, comment, label, member changes)
  - Query activity history per board

- **Notifications**
  - In-app notifications for assignments, invitations, role changes
  - Firebase Cloud Messaging (FCM) for push notifications
  - Email notifications via Resend (welcome, assignment, invitation)

### Security

- Firebase ID token authentication on all protected routes
- Role-based access control (RBAC) enforced on both frontend and backend
- Input validation with `class-validator` (whitelist enabled)
- Helmet HTTP headers
- Rate limiting with `@nestjs/throttler` (30 req/60s)
- CORS configured for production

### Data Storage

- **Firebase Firestore** for all persistent data
- Collections: `users`, `boards`, `columns`, `tasks`, `labels`, `comments`, `activities`, `notifications`

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | NestJS (TypeScript) |
| Database | Firebase Firestore |
| Authentication | Firebase Auth (ID tokens) |
| Real-Time | Socket.IO |
| Validation | class-validator |
| Documentation | Swagger (@nestjs/swagger) |
| Security | Helmet, @nestjs/throttler |
| Emails | Resend |
| Testing | Jest |
| Deployment | Render |

## Setup Instructions

### Prerequisites

- Node.js ≥ 20
- npm
- A Firebase project with:
  - Firestore enabled
  - Authentication (email/password) enabled
  - Cloud Messaging enabled (for push notifications)
  - A Web API Key (Settings → General → Web API Key)

### Installation

```bash
# Clone the repository
git clone <private-repo-url>
cd kanbanback

# Install dependencies
npm install

# Create credentials directory and add Firebase service account
mkdir -p credentials
# Place firebase-service-account.json in credentials/

# Copy environment file
cp .env.example .env
```

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `PORT` | Server port | No (default: 3000) |
| `FIREBASE_SA_BASE64` | Firebase service account as base64 (for Render) | Yes* |
| `FIREBASE_WEB_API_KEY` | Firebase Web API Key (for auth endpoints) | Yes |
| `RESEND_API_KEY` | Resend API key for transactional emails | Yes |
| `RESEND_FROM` | Sender email (verified domain on Resend) | Yes |
| `FRONTEND_URL` | Frontend URL for email links | No (default: http://localhost:4200) |

*Either `FIREBASE_SA_BASE64` or `credentials/firebase-service-account.json` is required.

> **Security**: Never commit `.env` or `credentials/firebase-service-account.json`. These are excluded via `.gitignore`.

### Development

```bash
# Start with hot reload
npm run start:dev

# The API runs on http://localhost:3000
# Swagger docs at http://localhost:3000/docs
```

### Production

```bash
# Build
npm run build

# Start
npm run start:prod
```

### Seed Demo Data

```bash
# Populate Firebase with demo data (users, boards, tasks, etc.)
npm run seed
```

This creates:
- 4 demo users (admin, member, viewer roles)
- 2 boards with columns, labels, and tasks
- Comments, activities, and notifications

## API Endpoints

All endpoints (except `/auth/register` and `/auth/login`) require:

```
Authorization: Bearer <idToken>
```

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Login |
| GET | `/auth/me` | Current user profile |

### Boards

| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET | `/boards` | List user's boards | All |
| POST | `/boards` | Create board | Authenticated |
| GET | `/boards/:id` | Get board | Member |
| PATCH | `/boards/:id` | Update board | Admin |
| DELETE | `/boards/:id` | Delete board | Admin |
| POST | `/boards/:id/members` | Add member | Admin |
| DELETE | `/boards/:id/members/:uid` | Remove member | Admin |
| PATCH | `/boards/:id/members/:uid/role` | Update role | Admin |
| POST | `/boards/:id/members/:uid/transfer` | Transfer ownership | Owner |

### Columns

| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET | `/boards/:boardId/columns` | List columns | Member |
| POST | `/boards/:boardId/columns` | Create column | Admin, Member |
| PATCH | `/columns/:id` | Update column | Admin, Member |
| DELETE | `/columns/:id` | Delete column | Admin |
| POST | `/boards/:boardId/columns/reorder` | Reorder columns | Admin, Member |

### Tasks

| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET | `/boards/:boardId/tasks` | List tasks (paginated, filtered) | Member |
| POST | `/boards/:boardId/tasks` | Create task | Admin, Member |
| PATCH | `/tasks/:id` | Update task | Admin, Member |
| DELETE | `/tasks/:id` | Delete task | Admin |
| POST | `/tasks/:id/move` | Move task to column | Admin, Member |
| POST | `/tasks/:id/checklist` | Update checklist | Admin, Member |
| POST | `/tasks/:id/assign/:uid` | Assign user | Admin, Member |
| DELETE | `/tasks/:id/assign/:uid` | Unassign user | Admin, Member |

### Labels

| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET | `/boards/:boardId/labels` | List labels | Member |
| POST | `/boards/:boardId/labels` | Create label | Admin, Member |
| PATCH | `/labels/:id` | Update label | Admin, Member |
| DELETE | `/labels/:id` | Delete label | Admin |

### Comments

| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET | `/tasks/:taskId/comments` | List comments | Member |
| POST | `/tasks/:taskId/comments` | Add comment | Admin, Member |
| PATCH | `/comments/:id` | Edit comment | Author |
| DELETE | `/comments/:id` | Delete comment | Author, Admin |

### Other

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/boards/:boardId/activities` | Activity log |
| GET | `/notifications` | User notifications |
| POST | `/notifications/read-all` | Mark all as read |
| GET | `/users/my-tasks` | Tasks assigned to current user |
| GET | `/health` | Health check |

## Real-Time Events (Socket.IO)

The server broadcasts events to connected clients per board room:

| Domain | Events |
|--------|--------|
| Boards | `board:created`, `board:updated`, `board:deleted`, `board:members.updated` |
| Columns | `column:created`, `column:updated`, `column:deleted`, `column:reordered` |
| Tasks | `task:created`, `task:updated`, `task:moved`, `task:reordered`, `task:deleted` |
| Labels | `label:created`, `label:updated`, `label:deleted` |
| Comments | `comment:created`, `comment:updated`, `comment:deleted` |
| Activities | `activity:created` |

## Role-Based Access Control (RBAC)

| Action | Admin | Member | Viewer |
|--------|:-----:|:------:|:------:|
| View board | ✓ | ✓ | ✓ |
| Create task | ✓ | ✓ | ✗ |
| Edit task | ✓ | ✓ | ✗ |
| Delete task | ✓ | ✗ | ✗ |
| Move task | ✓ | ✓ | ✗ |
| Add member | ✓ | ✗ | ✗ |
| Change role | ✓ | ✗ | ✗ |
| Delete board | ✓ | ✗ | ✗ |
| Add comment | ✓ | ✓ | ✗ |

## Project Structure

```
src/
├── main.ts                          # Bootstrap (CORS, ValidationPipe, Swagger, Helmet)
├── app.module.ts                    # Root module
│
├── auth/                            # Authentication (register/login/me)
│   ├── auth.controller.ts
│   ├── auth.service.ts
│   ├── dto/                         # RegisterDto, LoginDto
│   └── auth.module.ts
│
├── users/                           # User profiles, FCM tokens, roles
│   ├── users.controller.ts
│   ├── users.service.ts
│   ├── entities/user.entity.ts
│   └── users.module.ts
│
├── boards/                          # Boards + member management
│   ├── boards.controller.ts
│   ├── boards.service.ts
│   ├── dto/                         # CreateBoardDto, UpdateBoardDto
│   ├── entities/board.entity.ts
│   └── boards.module.ts
│
├── columns/                         # Columns (CRUD, reorder)
│   ├── columns.controller.ts
│   ├── columns.service.ts
│   ├── dto/
│   ├── entities/column.entity.ts
│   └── columns.module.ts
│
├── tasks/                           # Tasks (CRUD, move, reorder, filters)
│   ├── tasks.controller.ts
│   ├── tasks.service.ts
│   ├── dto/                         # CreateTaskDto, MoveTaskDto, QueryTasksDto
│   ├── entities/task.entity.ts
│   └── tasks.module.ts
│
├── labels/                          # Labels (CRUD)
│   ├── labels.controller.ts
│   ├── labels.service.ts
│   ├── entities/label.entity.ts
│   └── labels.module.ts
│
├── comments/                        # Comments (CRUD)
│   ├── comments.controller.ts
│   ├── comments.service.ts
│   ├── entities/comment.entity.ts
│   └── comments.module.ts
│
├── activities/                      # Activity log
│   ├── activities.controller.ts
│   ├── activities.service.ts
│   ├── entities/activity.entity.ts
│   └── activities.module.ts
│
├── notifications/                   # In-app + FCM notifications
│   ├── notifications.controller.ts
│   ├── notifications.service.ts
│   ├── entities/notification.entity.ts
│   └── notifications.module.ts
│
├── email/                           # Transactional emails (Resend)
│   ├── email.service.ts
│   └── email.module.ts
│
├── realtime/                        # Socket.IO (rooms per board)
│   ├── realtime.service.ts
│   ├── realtime.gateway.ts
│   └── realtime.module.ts
│
├── common/                          # Guards, decorators, filters
│   ├── guards/
│   │   ├── firebase-auth.guard.ts
│   │   └── roles.guard.ts
│   ├── decorators/
│   │   └── current-user.decorator.ts
│   └── filters/
│       └── all-exceptions.filter.ts
│
└── config/                          # Firebase Admin initialization
    └── firebase.config.ts
```

## Testing

```bash
# Unit tests
npm test

# Test coverage
npm run test:cov
```

## Known Issues

- The `/auth/register` and `/auth/login` endpoints require `FIREBASE_WEB_API_KEY` in the `.env`.
- Activity log sorting is done in memory to avoid composite Firestore indexes.
- Task pagination is applied server-side after filtering.
- Firebase service account must be provided either as `FIREBASE_SA_BASE64` env var or as a file in `credentials/`.

## Future Improvements

- Task attachments with file upload (Firebase Storage)
- Batch operations for bulk task updates
- WebSocket authentication middleware
- Rate limiting per user (currently global)
- E2E tests with Supertest
- Offline sync support

## Contact

**Joan Kekeli**
- Email: nutsukpuijoankekeli@gmail.com
