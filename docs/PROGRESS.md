# Audit progress and inventory

Status: **all phases complete for the in-scope code.** Static analysis only; nothing executed.

## Files inspected (all read in full)

`src/index.js`, `src/app.js`, `src/db/dbConnector.js`; routes: `auth`, `user`, `project`, `task`, `subtask`, `attachment`, `note`, `healthcheck`; controllers: `auth`, `user`, `project`, `task`, `subtask`, `attachment`, `note`, `healthcheck`; models: `user`, `project`, `projectmember`, `task`, `subtask`, `note`, `attachment`; middleware: `auth`, `multer`, `validator`; `validators/main.validator.js`; utils: `api-error`, `api-response`, `async-handler`, `constants`, `mail`; `package.json`, `.gitignore`, `.prettierrc`; `PRD.md`; `apitestCmd.md` (skimmed; sample secrets not reproduced).

**Deliberately not documented (user request):** `routes/test.routes.js`, `controller/testEmail.controller.js`, mount `/api/v1/testmailer`.
**Not inspected:** `package-lock.json` (generated), `node_modules` (absent), `public/images/*.jpg` (binary).

## Routes documented: 50 / 50

| Router | Count | Doc |
| --- | --- | --- |
| `GET /` | 1 | [system](modules/system.md) |
| healthcheck | 1 | [system](modules/system.md) |
| auth | 10 | [auth](modules/auth.md) |
| user | 7 | [user-profile](modules/user-profile.md) |
| projects | 9 | [projects](modules/projects.md) |
| tasks | 6 | [tasks](modules/tasks.md) |
| subtasks | 5 | [subtasks](modules/subtasks.md) |
| attachments | 6 | [attachments](modules/attachments.md) |
| notes | 5 | [notes](modules/notes.md) |

All 50 appear in the [route index](api/route-index.md) and the [endpoint reference](api/endpoint-reference.md).

## Verification checklist

- [x] Every registered route documented; mount prefixes taken from `app.js`
- [x] Middleware order taken from each `*.routes.js`
- [x] Findings carry file + function evidence
- [x] No planned feature presented as implemented
- [x] No secrets, tokens, passwords or personal e-mail addresses reproduced
- [x] Relative links checked by script (see final summary)
