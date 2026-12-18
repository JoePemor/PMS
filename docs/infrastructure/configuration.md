# Configuration

There is no `.env.example` and no central config module; `process.env` is read directly where needed. `.env` is git-ignored and loaded by `dotenv.config({ path: './.env' })` in `index.js` (after `app.js` has been imported — see [lifecycle](../architecture/application-lifecycle.md#boot-sequence)).

## Environment variables (names only)

| Variable | Read in | Purpose | If missing |
| --- | --- | --- | --- |
| `MONGO_URI` | `db/dbConnector.js` | MongoDB connection string | connect fails → process exits |
| `APP_PORT` | `index.js` | HTTP port | defaults to `3000` (the manual test file uses 8000) |
| `CORS_ORIGIN` | `app.js` (import time) | Allowed browser origin | falls back to `http://localhost:5173`; ignored if set only in `.env`, **even after the revision-2 reorder in `index.js`** because imports are hoisted ([KI-27](../audit/known-issues.md#ki-27)) |
| `ACCESS_TOKEN_SECRET` | `user.model.js`, `auth.middleware.js` | HS256 secret for access JWT | `jwt.sign/verify` throws → login 500 / all protected routes 401 |
| `ACCESS_TOKEN_EXPIRY` | `user.model.js` | Access token lifetime (e.g. `15m`) | passing `expiresIn: undefined` to `jwt.sign` is not verified here (it may throw or issue a token without expiry); always set it |
| `REFRESH_TOKEN_SECRET` | `user.model.js`, `auth.controller.js` | Refresh JWT secret | refresh/login fail |
| `REFRESH_TOKEN_EXPIRY` | `user.model.js` | Refresh token lifetime | as above |
| `FORGET_PASSWORD_REDIRECT_URL` | `auth.controller.js` | Frontend base URL for the reset link | link becomes `undefined/<token>` |
| `STORAGE_PATH` | `attachment.controller.js`, `user.controller.js` | Base directory used to build stored file paths | `path.join(undefined, …)` throws → upload requests fail with 500 *after* the file was written |
| `MAILTRAP_SMTP_HOST` / `_PORT` / `_USERNAME` / `_PASSWORD` | `utils/mail.js` | SMTP transport | e-mail silently fails |

The `resend` package is listed in `dependencies` since revision 2 but is **not imported anywhere** in `src/` (mail still goes through nodemailer); no `RESEND_*` variable is read.

`NODE_ENV` is not read by the application code (but it changes Express's error output; see [error handling](error-handling.md#there-is-no-error-handling-middleware)).

## Hard-coded configuration

| Value | Location |
| --- | --- |
| JSON/urlencoded body limit 17 KB | `app.js` |
| bcrypt cost 10 | `user.model.js` |
| Temp-token (verify/reset) lifetime 20 min, 27 random bytes | `generateTemporaryToken` |
| Cookie options `httpOnly: true, secure: true`, no `maxAge`, no `sameSite` | `auth.controller.js` (login, logout, refresh) |
| Upload limits 5 MB/file, 20 files, MIME allow-list | `multer.middleware.js`, `constants.js` |
| Avatar placeholder `https://placehold.co/200x200` | `user.model.js` |
| DNS servers `8.8.8.8`, `8.8.4.4` | `index.js` |
| CORS methods/headers | `app.js` |
| E-mail `from`, product name/link | `utils/mail.js` |

## npm scripts

| Script | Command |
| --- | --- |
| `npm run dev` | `nodemon src/index.js` |
| `npm start` | `node src/index.js` |
| `npm test` / `test:watch` | `vitest run` / `vitest` — no test files or config exist, so the run has nothing to execute ([testing review](../testing/test-coverage-review.md)) |

## Running locally (derived, not executed)

1. Provide a MongoDB replica set (needed for project/task deletes) and the variables above in `./.env` at the directory you run `node` from.
2. Ensure `STORAGE_PATH` equals that directory so `STORAGE_PATH/public/images/<file>` resolves to where multer writes.
3. `npm install && npm run dev`.
4. Browser clients must send `credentials: 'include'`; the access cookie is `Secure` so use HTTPS or a browser that treats `localhost` as secure.

## Repository hygiene

`.gitignore` contains only `node_modules`, `.env`, `cookies.txt`. `public/images/` is not ignored, and one uploaded image is already committed ([KI-36](../audit/known-issues.md#ki-36)).
