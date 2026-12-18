content://com.android.externalstorage.documents/document/primary%3APMS-docs-rev3%2FPMS-docs%2FREADME.md# PMS (Project Camp) Backend

REST API for collaborative project management: accounts with JWT-cookie authentication, projects with per-project roles, tasks, subtasks, notes, file attachments and user profiles.

> Documentation lives in [`docs/`](docs/README.md). Everything below is a summary; the docs are derived from reading the source code (nothing was executed during the audit).

## Stack

Node.js (ES modules) · Express 5 · MongoDB with Mongoose 9 · JWT (`jsonwebtoken`) · bcrypt · multer (disk uploads) · express-validator · nodemailer + mailgen (SMTP).

## Quick start

These steps are derived from the code and `package.json`; they were not run.

1. **Prerequisites:** Node.js and a MongoDB deployment. Use a **replica set** (for example MongoDB Atlas): deleting a project or a task uses multi-document transactions, which fail on a standalone `mongod` ([KI-24](docs/audit/known-issues.md#ki-24)).
2. Install dependencies: `npm install`
3. Create a `.env` file in the directory you start the server from (see [environment variables](#environment-variables)).
4. Run: `npm run dev` (nodemon) or `npm start`
5. Check it is up: `GET http://localhost:3000/api/v1/healthcheck` (port comes from `APP_PORT`, default `3000`).

Browser clients must send requests with credentials (`credentials: 'include'`): login sets `accessToken` and `refreshToken` as `httpOnly; Secure` cookies, and tokens are not returned in response bodies.

## Environment variables

Names only; do not commit values.

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection string |
| `APP_PORT` | HTTP port (default `3000`) |
| `CORS_ORIGIN` | Allowed browser origin (default `http://localhost:5173`). **Set it in the real process environment**, not only in `.env`: it is read before `.env` is loaded ([KI-27](docs/audit/known-issues.md#ki-27)) |
| `ACCESS_TOKEN_SECRET`, `ACCESS_TOKEN_EXPIRY` | Access JWT signing secret and lifetime |
| `REFRESH_TOKEN_SECRET`, `REFRESH_TOKEN_EXPIRY` | Refresh JWT signing secret and lifetime |
| `FORGET_PASSWORD_REDIRECT_URL` | Frontend base URL used in the password-reset e-mail |
| `STORAGE_PATH` | Base directory used to build stored file paths; must match the directory the server runs from ([KI-26](docs/audit/known-issues.md#ki-26)) |
| `MAILTRAP_SMTP_HOST`, `MAILTRAP_SMTP_PORT`, `MAILTRAP_SMTP_USERNAME`, `MAILTRAP_SMTP_PASSWORD` | SMTP transport |

Details: [configuration](docs/infrastructure/configuration.md).

## Scripts

| Command | Action |
| --- | --- |
| `npm run dev` | `nodemon src/index.js` |
| `npm start` | `node src/index.js` |
| `npm test` | `vitest run` — **no tests exist yet** ([test coverage review](docs/testing/test-coverage-review.md)) |

## API overview

All routes are under `/api/v1`. 50 routes in total; full list in the [route index](docs/api/route-index.md) and the [endpoint reference](docs/api/endpoint-reference.md).

| Prefix | Purpose | Auth | Docs |
| --- | --- | --- | --- |
| `/healthcheck` | Liveness | none | [system](docs/modules/system.md) |
| `/auth` | Register, login, refresh, verify e-mail, password reset/change | mixed | [auth](docs/modules/auth.md) |
| `/user` | Own profile, avatar, username/bio/age/gender, profile lookup | JWT | [user-profile](docs/modules/user-profile.md) |
| `/projects` | Projects and members | JWT + project role | [projects](docs/modules/projects.md) |
| `/tasks` | Tasks | JWT + project role | [tasks](docs/modules/tasks.md) |
| `/subtasks` | Subtasks | JWT + project role | [subtasks](docs/modules/subtasks.md) |
| `/attachments` | Task file attachments | JWT + project role | [attachments](docs/modules/attachments.md) |
| `/notes` | Project notes | JWT + project role | [notes](docs/modules/notes.md) |

### Roles

Roles are **per project** (stored on the membership), not global: `admin`, `project_admin`, `member`. The creator of a project becomes its `admin`.

| Action | admin | project_admin | member |
| --- | --- | --- | --- |
| View project, tasks, subtasks, notes, attachments | ✔ | ✔ | ✔ |
| Create / update / delete tasks, subtasks, attachments | ✔ | ✔ | ✘ |
| Mark a subtask complete | ✔ | ✔ | ✔ |
| Change task status | assignee only | assignee only | assignee only |
| Notes: create / delete | ✔ | ✘ | ✘ |
| Notes: update | ✔ | ✔ | ✘ |
| Update / delete project, manage members | ✔ | ✘ | ✘ |

### Response format

Successful responses use `{ "statusCode", "data", "message", "success" }`. **Error responses are currently not JSON**: no error-handling middleware exists, so clients should branch on the HTTP status ([error handling](docs/infrastructure/error-handling.md)). Also note the inconsistent response keys documented in the [cheat sheet](docs/api/endpoint-reference.md#response-shape-cheat-sheet).

## Project layout

```
src/
├── index.js        entry: loads .env, connects to MongoDB, starts the server
├── app.js          Express app: global middleware and router mounting
├── routes/         URL → middleware → controller
├── controller/     request handling, business logic and DB access
├── model/          Mongoose schemas
├── middleware/     verifyJWT, roleBaseAccess, multer upload, validateReq
├── validators/     express-validator chains
├── utils/          ApiError, ApiResponse, asyncHandler, constants, mail
└── db/             MongoDB connection
public/images/      upload destination (also served statically — see below)
docs/               engineering documentation
PRD.md              product requirements
```

## Status and known gaps

The documentation includes a critical-review audit. The items most worth knowing before using or deploying the API:

- Profile lookup by e-mail/username can still expose other users' data ([KI-01](docs/audit/known-issues.md#ki-01), [KI-38](docs/audit/known-issues.md#ki-38)).
- Uploaded files are served without authentication ([KI-02](docs/audit/known-issues.md#ki-02)) and the type check trusts the client ([KI-03](docs/audit/known-issues.md#ki-03)).
- No rate limiting ([KI-04](docs/audit/known-issues.md#ki-04)) and no JSON error handler ([KI-05](docs/audit/known-issues.md#ki-05)).
- `PUT /tasks/...` currently fails unless `assignedTo` is included ([KI-41](docs/audit/known-issues.md#ki-41)).

Full list: [known issues](docs/audit/known-issues.md) · [security review](docs/security/security-review.md) · [PRD comparison](docs/audit/prd-comparison.md).

## Documentation

Start at the [documentation index](docs/README.md). Quick links: [system overview](docs/architecture/system-overview.md) · [database architecture](docs/architecture/database-architecture.md) · [endpoint reference](docs/api/endpoint-reference.md) · [technical debt](docs/audit/technical-debt.md).
