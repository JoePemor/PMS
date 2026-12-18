# Endpoint reference (client contract)

A compact contract for API consumers. Full per-route analysis (middleware, DB operations, edge cases) is in the module documents linked from the [route index](route-index.md). All URLs are prefixed `/api/v1`.

## Contents

- [Conventions](#conventions) · [Response-shape cheat sheet](#response-shape-cheat-sheet) · [Auth](#auth) · [User](#user) · [Projects](#projects) · [Tasks](#tasks) · [Subtasks](#subtasks) · [Attachments](#attachments) · [Notes](#notes) · [Frontend gotchas](#frontend-gotchas)

## Conventions

- **Auth transport.** After `POST /auth/login` the server sets two `httpOnly; Secure` cookies, `accessToken` and `refreshToken`. Browsers must send requests with `credentials: 'include'` (CORS is configured with `credentials: true` for one origin). An `Authorization: Bearer <accessToken>` header is also accepted, but **tokens are never returned in a response body**, so non-browser clients must read `Set-Cookie`.
- **Request headers allowed by CORS:** `Authorization`, `Content-Type` only.
- **Bodies:** JSON (≤ 17 KB) or form-urlencoded; uploads are `multipart/form-data` with file field **`attachment`**.
- **Success envelope:** `{ "statusCode": n, "data": {…}, "message": "…", "success": true }`. `message` often contains a server timestamp string — don't parse it.
- **Error responses are not JSON** (HTML from Express's default handler); use the HTTP status. See [error handling](../infrastructure/error-handling.md). Status meanings in this API: `401` = no/invalid token **or not a member of the project**; `403` = member with insufficient role; `422` = validation; `409` = duplicate/state conflict; `500` also covers uncaught DB, multer and cast errors.
- **No pagination, filtering or sorting** anywhere.
- Ids are Mongo ObjectIds (24-hex strings).

## Response-shape cheat sheet

The key under `data` and whether it is an object or array varies per route.

| Route | `data` | Type |
| --- | --- | --- |
| `POST /auth/register` | `{ User }` | object (capital `U`) |
| `POST /auth/login` | `{ user }` | object (lowercase) |
| `POST /auth/logout` | `{ User }` | object |
| `GET /auth/current-user` | the user itself | object (no wrapper key) |
| `POST /auth/refresh-token`, forgot/reset/change password, resend verification | `{}` | empty |
| `GET /auth/verify-email/:t` | `{ isEmailVerified: true }` | object |
| `GET /user/me` | `{ userDetails: [ … ] }` | **array of 1** |
| `POST /user/:userId` | `{ userDetails: [ … ] }` | **array of 0–3** (union of id/e-mail/username matches) |
| `PATCH /user/username|bio|age|gender` | `{ username }` / `{ bio }` / `{ age }` / `{ gender }` | object |
| `PATCH /user/avatar` | `{ avatar: "<server path string>" }` | string |
| `GET /projects` | `{ project: [ { role, projects: {…} } ] }` | **array** (key singular) |
| `POST /projects` | `{ project, projectMember }` | object |
| `GET/PUT /projects/:id` | `{ project }` / `{ updatedProject }` | object |
| `DELETE /projects/:id` | `{ deletionResult, fileCleanup }` | object |
| `GET …/members` | `{ projectMember: [ { user:{email,username,avatar}, project, role, createdAt } ] }` | array (no user ids!) |
| `POST …/members` | `{}` | empty |
| `PUT …/members/:userId` | `{ updatedMember }` | object |
| `DELETE …/members/:userId` | `{ deletedMember }` | object |
| `GET /tasks/:projectId` | `{ task: [ … ] }` | **array** (key singular) |
| `POST /tasks/:projectId` | `{ task }` | object |
| `GET /tasks/:p/t/:t` | `{ task: [ { …, Subtask: [], attachments: [] } ] }` | **array of 1**; subtasks under capital-S `Subtask` |
| `PUT` / `PATCH status` | `{ task }` | object |
| `DELETE` task | `{ deletionResult, fileCleanup }` | object |
| `GET /subtasks/:p/t/:t` | `{ subTasks: [ … ] }` | array |
| `GET …/st/:id` | `{ subTask: [ … ] }` | **array of 1**; `completedBy` inside is an **array** (not unwrapped) |
| `POST/PUT/DELETE` subtask | `{ subTask }` | object |
| `GET /attachments/:p/t/attachments` | `{ attachments: [] }` | array |
| `GET …/t/:t/attachments` | `{ attachment: [] }` | **array, singular key** |
| `POST …/attachments` | `{ attachments: [] }` | array |
| `GET …/attachments/:id` | `{ attachment }` | object |
| `DELETE …/attachments/:id` | `{ attachment }` | object |
| `GET /notes/:p` | `{ notes: [] }` | array |
| `GET /notes/:p/n/:n` | `{ note: [ … ] }` | **array of 1** |
| `POST/PUT/DELETE` note | `{ note }` | object |

## Auth

| Method & path | Body | Success | Notable errors |
| --- | --- | --- | --- |
| `POST /auth/register` | `{ username(3–30), email, phoneNumber(10–15 digits), password(≥8) }` | 201 | 409 duplicate username/email/phone; 422 |
| `POST /auth/login` | `{ email, password }` (both required) | 200 + cookies | 404 unknown e-mail; 400 wrong password; 422 |
| `POST /auth/logout` | – | 200, cookies cleared | 401 |
| `GET /auth/current-user` | – | 200 | 401 |
| `POST /auth/refresh-token` | – (cookie) or `{ refreshToken }` | 200 + new cookies | 401 |
| `GET /auth/verify-email/:verificationToken` | – | 200 | 400 invalid/expired |
| `GET /auth/resend-email-verification` | – | 200 | 409 already verified |
| `POST /auth/forgot-password` | `{ email }` | 200 | 404 unknown e-mail |
| `POST /auth/reset-password/:resetToken` | `{ newPassword }` | 200 | 409 invalid/expired |
| `POST /auth/change-password` | `{ oldPassword, newPassword }` | 200 | 400 wrong old password |

## User

| Method & path | Body | Success |
| --- | --- | --- |
| `GET /user/me` | – | 200 (heavy payload) |
| `POST /user/:userId` | `{ email, username, projectId }` (all three required in practice; caller and `:userId` must both be members of `projectId`) | 200 (still returns any user matched by `email`/`username` — see [KI-01](../audit/known-issues.md#ki-01), [KI-38](../audit/known-issues.md#ki-38)) |
| `PATCH /user/avatar` | multipart `attachment` (jpeg/png/webp ≤ 5 MB) | 200 |
| `PATCH /user/username` | `{ username }` | 200 (duplicate → 500) |
| `PATCH /user/bio` | `{ bio ≤250 }` | 200 |
| `PATCH /user/age` | `{ age ≥1 }` | 200 |
| `PATCH /user/gender` | `{ gender: male|female|other }` | 200 |

## Projects

| Method & path | Roles | Body | Success |
| --- | --- | --- | --- |
| `GET /projects` | any | – | 200 |
| `POST /projects` | any | `{ name, description? }` | 201 |
| `GET /projects/:projectId` | ALL | – | 200 |
| `PUT /projects/:projectId` | ADMIN | `{ name?, description? }` | 200 |
| `DELETE /projects/:projectId` | ADMIN | – | 200 |
| `GET /projects/:projectId/members` | ALL | – | 200 |
| `POST /projects/:projectId/members` | ADMIN | `{ email, role?: "member" }` | **200** |
| `PUT /projects/:projectId/members/:userId` | ADMIN | `{ newRole }` | 200 |
| `DELETE /projects/:projectId/members/:userId` | ADMIN | – | 200 |

## Tasks

| Method & path | Roles | Body | Success |
| --- | --- | --- | --- |
| `GET /tasks/:projectId` | ALL | – | 200 |
| `POST /tasks/:projectId` | ADMIN+PA | `{ title, assignedTo (required, must be a project member), description?, status? }` (unknown keys rejected) | 201 |
| `GET /tasks/:projectId/t/:taskId` | ALL | – | 200 |
| `PUT /tasks/:projectId/t/:taskId` | ADMIN+PA | any ≥1 of the four fields — **but always include `assignedTo`** (member id), otherwise 400 ([KI-41](../audit/known-issues.md#ki-41)) | 200 |
| `DELETE /tasks/:projectId/t/:taskId` | ADMIN+PA | – | 200 |
| `PATCH /tasks/:projectId/t/:taskId/status` | ALL, **assignee only** | `{ status }` | 200 |

`status` ∈ `todo | in_progress | done`.

## Subtasks

| Method & path | Roles | Body | Success |
| --- | --- | --- | --- |
| `GET /subtasks/:projectId/t/:taskId` | ALL | – | 200 |
| `POST /subtasks/:projectId/t/:taskId/subtasks` | ADMIN+PA | `{ title ≤150 }` | 201 |
| `GET /subtasks/:projectId/t/:taskId/st/:subTaskId` | ALL | – | 200 |
| `PUT /subtasks/:projectId/t/:taskId/st/:subTaskId` | ALL | `{ isCompleted }` (title ignored; empty body is a silent no-op) | 200 |
| `DELETE /subtasks/:projectId/t/:taskId/st/:subTaskId` | ADMIN+PA | – | 200 |

## Attachments

| Method & path | Roles | Body | Success |
| --- | --- | --- | --- |
| `GET /attachments/:projectId/t/attachments` | ALL | – | 200 |
| `GET /attachments/:projectId/t/:taskId/attachments` | ALL | – | 200 |
| `POST /attachments/:projectId/t/:taskId/attachments` | ADMIN+PA | multipart, repeated `attachment` (≤20 files, ≤5 MB each) | 201 |
| `GET …/attachments/:attachmentId` | ALL | – | 200 |
| `GET …/attachments/:attachmentId/download` | ALL | – | 200 file |
| `DELETE …/attachments/:attachmentId` | ADMIN+PA | – | 200 |

Allowed MIME types: `application/pdf`, `image/jpeg`, `image/png`, `image/webp`, `.docx`, `.xlsx`, `text/plain`, `text/csv`.

## Notes

| Method & path | Roles | Body | Success |
| --- | --- | --- | --- |
| `GET /notes/:projectId` | ALL | – | 200 |
| `POST /notes/:projectId` | ADMIN | `{ content }` | 201 |
| `GET /notes/:projectId/n/:noteId` | ALL | – | 200 |
| `PUT /notes/:projectId/n/:noteId` | ADMIN+PA | `{ content }` only | 200 |
| `DELETE /notes/:projectId/n/:noteId` | ADMIN | – | 200 |

## Frontend gotchas

1. **Errors are HTML, not JSON** ([KI-05](../audit/known-issues.md#ki-05)); branch on status only. Validation field messages are not delivered.
2. **`401` also means "you are not a member of this project"** ([KI-32](../audit/known-issues.md#ki-32)). Do not blindly log the user out or loop on `/refresh-token` for a 401 from a project route; try refresh once, then treat a persistent 401 as "no access".
3. **The members list has no user ids** ([KI-21](../audit/known-issues.md#ki-21)), but role-change and removal need `:userId`.
4. **Array-wrapped single objects** (`task`, `subTask`, `note`, `userDetails`) — read `data.task[0]`.
5. **Avatar**: `avatar.url` is always the placeholder; `avatar.localpath` is a server filesystem path. The file itself is reachable as `/images/<file name>` on the API host without auth, but the API does not return the file name separately ([KI-06](../audit/known-issues.md#ki-06)).
6. **Cookies**: `Secure` cookies need HTTPS (or a browser that treats `localhost` as secure; Safari may not). Cookies have no `maxAge`, so they end with the browser session.
7. **Email verification link** opens an API `GET` URL, not a frontend page; password-reset link opens `FORGET_PASSWORD_REDIRECT_URL/<token>` (frontend) and the page must `POST` to `/auth/reset-password/:token`.
8. **Only the assignee can change task status** via the PATCH route; admins use `PUT` ([KI-18](../audit/known-issues.md#ki-18)).
9. `phoneNumber` is returned as a **number**; leading zeros are gone ([KI-33](../audit/known-issues.md#ki-33)).
10. Do not use `normalizeEmail`-sensitive addresses (Gmail with dots) when adding members or calling `POST /user/:userId` until [KI-20](../audit/known-issues.md#ki-20) is fixed.
11. **Creating a task now requires `assignedTo`**, so a task cannot be created unassigned; the assignee must already be a project member (update still allows any id and cannot clear it).
12. **`PUT /tasks/...` must include `assignedTo`** (a current project member) on every call, even for a title or status change; otherwise it returns `400 user being assignedTo must be a ProjectMember` ([KI-41](../audit/known-issues.md#ki-41)). Use `PATCH …/status` for status changes (assignee only).
13. **Subtask `PUT` accepts only `isCompleted`.** An empty or title-only body returns `200` and changes nothing. `completedBy` is set when completing and is not cleared when re-opening.
14. **`POST /user/:userId` needs `projectId` in the body** and both users must be in that project, but treat the result as unrestricted until [KI-38](../audit/known-issues.md#ki-38) is fixed (the e-mail/username can belong to anyone). A malformed `projectId` gives a 500.
