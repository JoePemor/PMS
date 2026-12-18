# System overview

## Stack

| Concern | Choice | Source |
| --- | --- | --- |
| Runtime / modules | Node, ES modules (`"type": "module"`) | `package.json` |
| HTTP | Express `^5.2.1` | `src/app.js` |
| Database | MongoDB via Mongoose `^9.10.1` | `src/db/dbConnector.js` |
| Auth | `jsonwebtoken` (access + refresh JWT), `bcrypt` (cost 10), cookies via `cookie-parser` | `model/user.model.js`, `middleware/auth.middleware.js` |
| Validation | `express-validator` | `validators/main.validator.js` |
| Uploads | `multer` disk storage | `middleware/multer.middleware.js` |
| Mail | `nodemailer` + `mailgen` (SMTP env vars are named `MAILTRAP_*`). `resend` is declared in `package.json` (revision 2) but unused | `utils/mail.js` |
| Tests | `vitest`, `supertest`, `mongodb-memory-server` declared, **no test files exist** | `package.json` |

## Layout

The code is organised **by technical layer**, not by feature module (unlike a modular monolith). Each feature is spread across five folders:

```
src/
├── index.js                  # entry: dotenv, DB connect, listen
├── app.js                    # Express app: global middleware + router mounting
├── db/dbConnector.js         # mongoose.connect(MONGO_URI)
├── routes/*.routes.js        # URL → middleware chain → controller
├── controller/*.controller.js# request handling AND business logic AND DB access
├── model/*.model(s).js       # Mongoose schemas
├── middleware/               # verifyJWT, roleBaseAccess, multer upload, validateReq
├── validators/main.validator.js  # all express-validator chains in one file
└── utils/                    # ApiError, ApiResponse, asyncHandler, constants, mail
public/images/                # upload destination AND static web root (see KI-02)
```

There is **no service layer and no repository layer**: controllers call Mongoose models directly. Cross-module behaviour (for example cascading deletes) is therefore implemented inline in controllers (`project.controller.js: deleteProject`, `task.controller.js: deleteTask`).

## Router mounting

From `src/app.js` (order matters only for `express.static` and `GET /`; routers do not overlap):

| Prefix | Router file | Auth applied by router | Doc |
| --- | --- | --- | --- |
| `GET /` | inline in `app.js` | none | [system](../modules/system.md) |
| `/api/v1/healthcheck` | `healthcheck.routes.js` | none | [system](../modules/system.md) |
| `/api/v1/auth` | `auth.routes.js` | per route (`verifyJWT` on 4 of 10) | [auth](../modules/auth.md) |
| `/api/v1/projects` | `project.routes.js` | `router.use(verifyJWT)` | [projects](../modules/projects.md) |
| `/api/v1/tasks` | `task.routes.js` | `router.use(verifyJWT)` | [tasks](../modules/tasks.md) |
| `/api/v1/subtasks` | `subtask.routes.js` | `router.use(verifyJWT)` | [subtasks](../modules/subtasks.md) |
| `/api/v1/attachments` | `attachment.routes.js` | `router.use(verifyJWT)` | [attachments](../modules/attachments.md) |
| `/api/v1/notes` | `note.routes.js` | `router.use(verifyJWT)` | [notes](../modules/notes.md) |
| `/api/v1/user` (singular) | `user.routes.js` | `router.use(verifyJWT)` | [user-profile](../modules/user-profile.md) |

The PRD says `/api/v1/users/` (plural); the code mounts `/api/v1/user`.

## Dependency map

```mermaid
flowchart LR
  subgraph Entry
    index[index.js] --> app[app.js]
    index --> db[(MongoDB)]
  end
  app --> R[routers]
  R --> MW[verifyJWT / roleBaseAccess / multer / validateReq]
  R --> C[controllers]
  MW --> M[(models)]
  C --> M
  C --> U[utils: ApiError ApiResponse asyncHandler mail]
  C --> FS[(public/images on local disk)]
  C --> SMTP[[SMTP server]]
  M --> db
```

Model relationships:

```mermaid
flowchart TD
  Auth[auth.controller] --> User
  UserC[user.controller] --> User
  UserC --> FS[(disk)]
  Proj[project.controller] --> Project & ProjectMember & Task & SubTask & Note & Attachment & User
  Task[task.controller] --> Task_M[Task] & SubTask & Attachment & Project
  Sub[subtask.controller] --> SubTask & Task_M & Project
  Att[attachment.controller] --> Attachment & Task_M & Project
  Note[note.controller] --> Note_M[Note] & Project
  RBAC[roleBaseAccess] --> ProjectMember
```

`project.controller` is the most coupled file: it imports six models and `node:fs` because it owns the cascade delete.

## Authorization model in one paragraph

Authentication is global (a user either has a valid access token or not). Authorization is **per project**: `roleBaseAccess(allowedRoles)` reads `:projectId` from the URL, loads the caller's `ProjectMember` row for that project, and compares its `role` with the allowed list. A user with no membership gets **401**, a member with an insufficient role gets **403**. Any route without `:projectId` in its path (`/projects` list/create, all `/user/*`, all `/auth/*`) has no role check. See [middleware](../infrastructure/middleware.md#rolebaseaccess).

## Implemented vs missing at system level

| Capability | State |
| --- | --- |
| Global error-handling middleware | **Missing** ([KI-05](../audit/known-issues.md#ki-05)) |
| Rate limiting, helmet, request logging | **Missing** ([KI-04](../audit/known-issues.md#ki-04)) |
| Pagination / filtering / sorting | **Missing** ([KI-23](../audit/known-issues.md#ki-23)) |
| Automated tests | **Missing** ([KI-37](../audit/known-issues.md#ki-37)) |
| Service/repository layering | **Missing** ([technical debt](../audit/technical-debt.md)) |
| Graceful shutdown, DB health in healthcheck | **Missing** |
