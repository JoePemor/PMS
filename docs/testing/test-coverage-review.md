# Test coverage review

## What exists

| Item | State |
| --- | --- |
| Test runner / libraries | `vitest`, `supertest`, `@types/supertest`, `mongodb-memory-server` are listed in `devDependencies`; scripts `test` (`vitest run`) and `test:watch` exist |
| Test files | **None.** No `*.test.*`, `*.spec.*`, `tests/`, `test/` or `__tests__/` directory; no `vitest.config.*` |
| Coverage tooling | None configured |
| CI | None in the repository |
| Manual API script | `apitestCmd.md` (moved to `docs/testing/` in the revision-2 repository) — a long list of `curl` commands with pasted responses for healthcheck, auth, projects, tasks, subtasks, attachments, notes and user routes |

I ran **no tests** and report no coverage numbers. `vitest run` with no test files is expected to exit non-zero (default Vitest behaviour, not executed).

## Reliability of `apitestCmd.md`

It is useful as a request cookbook but drifts from the code:

- Shows `current-user` as `POST`; the route is `GET`.
- Predates revision 2: still describes `GET /user/:userId`, optional task assignee and title edits on subtasks.
- Shows the login request carrying `username` and `phoneNumber`; the controller only uses `email` and `password`.
- Uses port 8000; the code default is 3000 (`APP_PORT`).
- Message text differs from the code in places (for example the refresh message).
- The attachment sample response contains `storagePath` and a `text/html` upload, which the current controller (omits `storagePath`) and the current MIME allow-list (no HTML) would not produce — the file predates the code.
- Contains real-looking credentials/e-mails (not repeated here; [KI-36](../audit/known-issues.md#ki-36)).

## Untested behaviour that matters most

| Priority | Area | Why |
| --- | --- | --- |
| 1 | RBAC matrix via `roleBaseAccess` for all 5 role-guarded routers, incl. cross-project id tampering | Core authorization; documented matrix has several deviations from the PRD |
| 2 | Auth flows: register → verify → login → refresh rotation/replay → logout; reset and change password | Security-critical; the compare-and-set rotation is subtle |
| 3 | `POST /user/:userId` access rules and `$or` matching | [KI-01](../audit/known-issues.md#ki-01), [KI-38](../audit/known-issues.md#ki-38) |
| 4 | Upload pipeline: type filtering, size/count limits, cleanup on failure, delete, download | [KI-03](../audit/known-issues.md#ki-03), [KI-25](../audit/known-issues.md#ki-25) |
| 5 | Cascade deletes (task, project) incl. file cleanup counts | Transactions + filesystem |
| 6 | Validators: allow-lists for task/note, `normalizeEmail` effect, `undefined` body | [KI-20](../audit/known-issues.md#ki-20), [KI-31](../audit/known-issues.md#ki-31) |
| 7 | Error contract (status + JSON body) | [KI-05](../audit/known-issues.md#ki-05) |
| 7b | Task `PUT` without `assignedTo`, `POST /user/:userId` bypass, subtask re-open | [KI-41](../audit/known-issues.md#ki-41), [KI-38](../audit/known-issues.md#ki-38), [KI-39](../audit/known-issues.md#ki-39) |
| 8 | Member management invariants (last admin, duplicates) | [KI-07](../audit/known-issues.md#ki-07), [KI-08](../audit/known-issues.md#ki-08) |

## Suggested setup

- Vitest + Supertest against `app` (it is exported from `src/app.js` without listening, so it is test-friendly).
- `mongodb-memory-server` must run as a **replica set** because delete endpoints use transactions ([KI-24](../audit/known-issues.md#ki-24)).
- Mock `nodemailer` (the sender swallows failures, so assert on the call instead).
- Load test env before importing the app ([KI-27](../audit/known-issues.md#ki-27)).
- Use a temp directory for `STORAGE_PATH`/uploads and clean up after each test.
