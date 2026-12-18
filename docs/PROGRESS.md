# Audit progress and inventory

Status: **all phases complete for the in-scope code (revision 2).** Static analysis only; nothing executed.

## Revision log

| Rev | Source | Changes |
| --- | --- | --- |
| 1 | `PMS-main.zip` | Initial audit, 50 routes, 37 findings |
| 2 | `PMS-main_1.zip` | Diffed against rev. 1. Changed source files: `index.js`, `user.routes.js`, `user.controller.js` (`POST /user/:userId`), `project.controller.js` (add-member role gate), `task.controller.js` (assignee required + membership check), `subtask.controller.js` and `subtask.models.js` (`completedBy`, title edit removed), `user.model.js` (`email` index), `main.validator.js`, `package.json` (`resend`), `PRD.md` (one line). Route count unchanged (50): one route changed method. Findings: KI-19 resolved, KI-17 partly fixed, KI-01 still open (wider), KI-27 still open, new KI-38 to KI-40. The revision-2 repository also contains a copy of `docs/` without `audit/known-issues.md` and `docs/README.md` (a README sits at the repository root instead), so some links in that copy are broken |
| 3 | `PMS-main_3.zip` | Diffed against rev. 2. Changed source files: `project.controller.js` (add-member role gate removed), `subtask.controller.js` and `main.validator.js` (`completedBy` only on completion; empty body allowed), `task.controller.js` (`updateTask` membership check → regression), `user.controller.js` (`POST /user/:userId` now needs `projectId`, same-project check, bypassable via e-mail/username). Route count unchanged (50). Findings: KI-40 resolved, KI-17 reduced to Low, KI-01/KI-38 mitigated but still exploitable, KI-39 reworked, new KI-41, KI-42. Documentation layout: the repository root `README.md` is now a project README, and `docs/README.md` is the documentation index (see README fix below) |

## Files inspected (all read in full)

`src/index.js`, `src/app.js`, `src/db/dbConnector.js`; routes: `auth`, `user`, `project`, `task`, `subtask`, `attachment`, `note`, `healthcheck`; controllers: `auth`, `user`, `project`, `task`, `subtask`, `attachment`, `note`, `healthcheck`; models: `user`, `project`, `projectmember`, `task`, `subtask`, `note`, `attachment`; middleware: `auth`, `multer`, `validator`; `validators/main.validator.js`; utils: `api-error`, `api-response`, `async-handler`, `constants`, `mail`; `package.json`, `.gitignore`, `.prettierrc`; `PRD.md`; `apitestCmd.md` (skimmed; sample secrets not reproduced).

**Deliberately not documented (user request):** `routes/test.routes.js`, `controller/testEmail.controller.js`, mount `/api/v1/testmailer`.
**Not inspected:** `package-lock.json` (changed only for `resend`) (generated), `node_modules` (absent), `public/images/*.jpg` (binary).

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
