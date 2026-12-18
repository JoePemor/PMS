# PMS (Project Camp) Backend — Documentation

Engineering documentation for the PMS backend, reverse-engineered from the source code. The repository's [root README](../README.md) is the project overview (setup, environment variables, API summary); this page is the index of the detailed documentation. The code is the authority; `PRD.md` is used only to find gaps (see [PRD comparison](audit/prd-comparison.md)).

> **Scope of this audit.** Static code reading only. Nothing was executed: the project's dependencies were not installed in the audit environment and no database or SMTP server was available. Statements about runtime behaviour of Express, Mongoose or multer are derived from the code plus the library's documented behaviour and are marked *(not executed)* where it matters. **No test results, benchmarks or penetration-test results are reported because none were produced.**
>
> **Revision 3 (2026-12-18).** Updated against `PMS-main_3.zip`. See the [revision log](PROGRESS.md#revision-log) for what changed in the code and in these docs. Findings keep their IDs across revisions; resolved ones are marked.
>
> **Excluded by request:** the `/api/v1/testmailer` route (`routes/test.routes.js`, `controller/testEmail.controller.js`) is intentionally not documented.

## What the system is

An Express 5 + Mongoose 9 REST API (ES modules, Node) for collaborative project management: accounts and JWT-cookie auth, projects with per-project roles, tasks, subtasks, notes, file attachments and user profiles. 50 documented routes under `/api/v1`.

## Reading order

| If you are… | Start with |
| --- | --- |
| A frontend developer | [Endpoint reference](api/endpoint-reference.md) (response-shape cheat sheet first), then [Error handling](infrastructure/error-handling.md) |
| New backend engineer | [System overview](architecture/system-overview.md) → [Application lifecycle](architecture/application-lifecycle.md) → [Database architecture](architecture/database-architecture.md) → modules |
| Checking product coverage | [PRD comparison](audit/prd-comparison.md) |

## Index

**Architecture** — [System overview](architecture/system-overview.md) · [Application lifecycle](architecture/application-lifecycle.md) · [Database architecture](architecture/database-architecture.md)

**Modules** — [auth](modules/auth.md) · [user-profile](modules/user-profile.md) · [projects](modules/projects.md) (incl. members) · [tasks](modules/tasks.md) · [subtasks](modules/subtasks.md) · [notes](modules/notes.md) · [attachments](modules/attachments.md) · [system](modules/system.md) (root + healthcheck)

**API** — [Route index](api/route-index.md) · [Endpoint reference](api/endpoint-reference.md)

**Infrastructure** — [Middleware](infrastructure/middleware.md) · [Error handling](infrastructure/error-handling.md) · [Integrations](infrastructure/integrations.md) · [Configuration](infrastructure/configuration.md)

**Security / testing / audit** — [Security review](security/security-review.md) · [Test coverage review](testing/test-coverage-review.md) · [Known issues](audit/known-issues.md) · [Technical debt](audit/technical-debt.md) · [PRD comparison](audit/prd-comparison.md)

**Process** — [PROGRESS.md](PROGRESS.md) (file and route inventory used for verification)

## Conventions used in these docs

- **Mount prefix** for every router is `/api/v1/<name>` (see [system overview](architecture/system-overview.md#router-mounting)).
- **Middleware chain** is written left to right in execution order, e.g. `verifyJWT → roleBaseAccess(ALL) → handler`. `ALL` = `admin | project_admin | member`; `ADMIN` = `admin` only; `ADMIN+PA` = `admin | project_admin`.
- **Roles are per project**, not global: `admin`, `project_admin`, `member` live on `ProjectMember.role`. There is no system-wide role.
- **Status labels:** *Implemented*, *Partial*, *Missing*. Findings in the audit are *Confirmed* (visible in the code) or *Needs verification* (depends on runtime behaviour).
- `[KI-nn]` links point to [Known issues](audit/known-issues.md).
- No secrets are included. Environment variables are listed by name only.
