# Application lifecycle

## Boot sequence

`src/index.js` (revision 2 layout):

1. Source order: `import dotenv`, `dotenv.config({ path: './.env' })`, then `import app`, `import connectDb`, `import dns` appear **below** the `config()` call.
2. **ES-module import hoisting still applies:** every `import` is resolved and evaluated *before* the module body runs, wherever the statement is written. So `app.js` (and everything it imports) is still evaluated **before** `dotenv.config()` executes. The revision-2 reordering is therefore cosmetic (verified with a minimal two-file Node experiment: the imported module saw the variable unset, and the importer's body ran afterwards).
3. `dotenv.config({ path: './.env' })` runs — loads `.env` relative to the **current working directory**.
4. `port = process.env.APP_PORT || 3000`.
5. `dns.setServers(['8.8.8.8','8.8.4.4'])` — forces Google public DNS for all Node DNS lookups (moved after the imports; still before `connectDb()`).
6. `connectDb()` → `mongoose.connect(process.env.MONGO_URI)`. On failure `dbConnector.js` logs and calls `process.exit(1)` itself, so the `.catch` in `index.js` is unreachable for connection errors.
7. `app.listen(port)`.

```mermaid
sequenceDiagram
  participant Node
  participant app.js
  participant index.js
  Node->>app.js: evaluate FIRST (hoisted import: routers, models, utils)
  Note over app.js: cors({origin: process.env.CORS_ORIGIN || localhost:5173}) is evaluated HERE, before .env is loaded
  Node->>index.js: run body
  index.js->>index.js: dotenv.config(), dns.setServers
  index.js->>MongoDB: mongoose.connect
  index.js->>Node: app.listen(port)
```

**Consequence:** values that `app.js` reads at import time (only `CORS_ORIGIN`) see the environment *before* `.env` is loaded, so `CORS_ORIGIN` set only in `.env` is ignored and the fallback `http://localhost:5173` is used ([KI-27](../audit/known-issues.md#ki-27), still open in revision 2). Every other `process.env` read happens inside functions at request time and is unaffected.

## Global middleware (registration order in `app.js`)

| # | Middleware | Effect |
| --- | --- | --- |
| 1 | `express.json({ limit: "17kb" })` | Parses JSON bodies up to 17 KB (larger → 413) |
| 2 | `express.urlencoded({ extended: true, limit: "17kb" })` | Parses form bodies |
| 3 | `express.static("public")` | Serves **everything** under `public/` (including `public/images`, where uploads land) with **no authentication** ([KI-02](../audit/known-issues.md#ki-02)) |
| 4 | `cookieParser()` | Populates `req.cookies` |
| 5 | `cors({...})` | Single origin, `credentials: true`, methods `GET POST PUT PATCH DELETE OPTIONS`, allowed request headers `Authorization`, `Content-Type` only |
| 6 | `app.get("/")` | Returns the text `hello express` |
| 7 | `app.use("/api/v1/...")` ×8 | Routers (see [system overview](system-overview.md#router-mounting)) |

Notes: static files are registered **before** CORS, so static responses carry no CORS headers. There is no 404 handler and no error handler after the routers.

## Request lifecycle (generic)

```mermaid
flowchart TD
  A[Client] --> B[Express app]
  B --> C[json / urlencoded / static / cookieParser / cors]
  C --> D[Router by prefix]
  D --> E{router.use verifyJWT?}
  E -- yes --> F[verifyJWT: cookie accessToken or Bearer → jwt.verify → User.findById → req.user]
  E -- no --> G
  F --> G[route middleware: roleBaseAccess → ProjectMember lookup → role check]
  G --> H[multer upload if file route]
  H --> I[validator chain → validateReq → 422 ApiError]
  I --> J[controller wrapped by asyncHandler]
  J --> K[Mongoose models / fs]
  K --> L[res.status.json new ApiResponse]
  J -. throw ApiError .-> M[next err → Express default handler]
```

Where an error is thrown, **no custom handler formats it** — see [error handling](../infrastructure/error-handling.md).

## Lifecycle: `POST /api/v1/auth/login`

| Stage | What happens (source) |
| --- | --- |
| Global | JSON parsed (17 KB cap), cookies parsed, CORS headers set |
| Router | `auth.routes.js`: `userLoginValidator() → validateReq → loginUser` (no `verifyJWT`) |
| Validator | `email` required and a valid e-mail (was optional before revision 2); `password` non-empty. Failures → `ApiError(422, "User details invalid", [{field: msg}])` |
| Controller | `loginUser`: requires `email` and `password` (else 400) → `User.findOne({email})` (404 if none) → `bcrypt.compare` (400 `invalid credential`) |
| Tokens | `generateRefreshAndAccessToken`: reloads user, signs access + refresh JWT, stores `sha256(refreshToken)` in `user.refreshToken` (overwrites any previous session) |
| DB | 3 reads, 1 write: `findOne`, `findById`, `save`, `findById(...).select(...)` |
| Response | `200`, sets cookies `accessToken` and `refreshToken` (`httpOnly`, `secure`), body `{ statusCode, data: { user }, message, success }` — tokens are **not** in the body |

## Lifecycle: a role-protected write — `PUT /api/v1/tasks/:projectId/t/:taskId`

1. Global middleware as above.
2. `task.routes.js`: `router.use(verifyJWT)` → `roleBaseAccess([ADMIN, PROJECT_ADMIN])` → `updateTaskValidator()` → `validateReq` → `updateTask`.
3. `verifyJWT`: token from `req.cookies.accessToken` or `Authorization: Bearer`; `jwt.verify(ACCESS_TOKEN_SECRET)`; `User.findById(decoded._id)` minus 4 secret fields; sets `req.user`.
4. `roleBaseAccess`: `isValidObjectId(projectId)`; `ProjectMember.findOne({project, user})`; no row → 401; wrong role → 403; sets `req.user.role`.
5. Validator: body must be an object, at least one of `title|description|assignedTo|status`, no other keys; per-field type checks.
6. `updateTask`: validates ids again, `Project.findById` (redundant), `Task.findOneAndUpdate({_id, project}, {$set: {...}}, {new:true})`.
7. `200 { data: { task } }`.

Typical cost: 5 DB round trips (user, membership, project, update) for a single update.

## Lifecycle: file upload — `POST /api/v1/attachments/:projectId/t/:taskId/attachments`

`verifyJWT → roleBaseAccess([ADMIN, PROJECT_ADMIN]) → upload.array("attachment", 20) → uploadAttachmentValidator → validateReq → addAttachment`.

The role check runs **before** multer, so non-admins cannot write files. Multer writes each file to `public/images/<Date.now()>-<originalname>` *before* the validator or controller run; if anything after that fails, the files stay on disk ([KI-25](../audit/known-issues.md#ki-25)). `addAttachment` then verifies project and task, builds `storagePath` from `STORAGE_PATH`, `insertMany`s the metadata and returns it without `storagePath`.
