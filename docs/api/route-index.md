# Route index

All 50 in-scope routes. Prefixes come from `src/app.js`. Middleware is in execution order (after the global stack). `ALL` = admin/project_admin/member, `ADMIN+PA` = admin/project_admin. Excluded by request: `/api/v1/testmailer`.

Legend for **Auth**: `—` public, `JWT` = `verifyJWT` only, `JWT + role` = `verifyJWT` then `roleBaseAccess`.

## System

| # | Method | Full URL | Auth | Middleware → handler | Detail |
| --- | --- | --- | --- | --- | --- |
| 1 | GET | `/` | — | inline | [system](../modules/system.md) |
| 2 | GET | `/api/v1/healthcheck/` | — | `healthChecker` | [system](../modules/system.md) |

## Auth — `/api/v1/auth`

| # | Method | Full URL | Auth | Middleware → handler |
| --- | --- | --- | --- | --- |
| 3 | POST | `/api/v1/auth/register` | — | `userRegistrationValidator → validateReq → registerUser` |
| 4 | POST | `/api/v1/auth/login` | — | `userLoginValidator → validateReq → loginUser` |
| 5 | POST | `/api/v1/auth/refresh-token` | — (refresh cookie/body) | `refreshAccessToken` |
| 6 | GET | `/api/v1/auth/verify-email/:verificationToken` | — | `verifyUserEmail` |
| 7 | POST | `/api/v1/auth/forgot-password` | — | `userForgotPasswordValidator → validateReq → forgetPasswordRequest` |
| 8 | POST | `/api/v1/auth/reset-password/:resetToken` | — | `userResetForgotPasswordValidator → validateReq → resetForgotPassword` |
| 9 | POST | `/api/v1/auth/logout` | JWT | `verifyJWT → logoutUser` |
| 10 | GET | `/api/v1/auth/current-user` | JWT | `verifyJWT → getCurrentUser` |
| 11 | POST | `/api/v1/auth/change-password` | JWT | `verifyJWT → userChangeCurrentPasswordValidator → validateReq → changeCurrentPassword` |
| 12 | GET | `/api/v1/auth/resend-email-verification` | JWT | `verifyJWT → resendVerificationEmail` |

Details: [auth](../modules/auth.md).

## User — `/api/v1/user` (router-level `verifyJWT`, no role check)

| # | Method | Full URL | Middleware → handler |
| --- | --- | --- | --- |
| 13 | GET | `/api/v1/user/me` | `verifyJWT → getUserProfile` |
| 14 | POST | `/api/v1/user/:userId` | `verifyJWT → getUserByDetailValidator → validateReq → getUserProfileByDetails` |
| 15 | PATCH | `/api/v1/user/avatar` | `verifyJWT → upload.single("attachment") → uploadAvatarValidator → validateReq → uploadAvatar` |
| 16 | PATCH | `/api/v1/user/username` | `verifyJWT → editUsernameValidator → validateReq → editUsername` |
| 17 | PATCH | `/api/v1/user/bio` | `verifyJWT → updateBioValidator → validateReq → updatebio` |
| 18 | PATCH | `/api/v1/user/age` | `verifyJWT → updateAgeValidator → validateReq → updateAge` |
| 19 | PATCH | `/api/v1/user/gender` | `verifyJWT → editGenderValidator → validateReq → editGender` |

Details: [user-profile](../modules/user-profile.md).

## Projects — `/api/v1/projects`

| # | Method | Full URL | Roles | Middleware → handler |
| --- | --- | --- | --- | --- |
| 20 | GET | `/api/v1/projects/` | any authenticated | `verifyJWT → getProjects` |
| 21 | POST | `/api/v1/projects/` | any authenticated | `verifyJWT → createProjectValidator → validateReq → createProject` |
| 22 | GET | `/api/v1/projects/:projectId` | ALL | `verifyJWT → roleBaseAccess(ALL) → getProjectById` |
| 23 | PUT | `/api/v1/projects/:projectId` | ADMIN | `verifyJWT → roleBaseAccess(ADMIN) → updateProject` |
| 24 | DELETE | `/api/v1/projects/:projectId` | ADMIN | `verifyJWT → roleBaseAccess(ADMIN) → deleteProject` |
| 25 | GET | `/api/v1/projects/:projectId/members` | ALL | `verifyJWT → roleBaseAccess(ALL) → getProjectMembers` |
| 26 | POST | `/api/v1/projects/:projectId/members` | ADMIN | `verifyJWT → roleBaseAccess(ADMIN) → addMembersToProjectValidator → validateReq → addMembersToProject` |
| 27 | PUT | `/api/v1/projects/:projectId/members/:userId` | ADMIN | `verifyJWT → roleBaseAccess(ADMIN) → updateMemberRole` |
| 28 | DELETE | `/api/v1/projects/:projectId/members/:userId` | ADMIN | `verifyJWT → roleBaseAccess(ADMIN) → deleteMember` |

Details: [projects](../modules/projects.md).

## Tasks — `/api/v1/tasks`

| # | Method | Full URL | Roles | Middleware → handler |
| --- | --- | --- | --- | --- |
| 29 | GET | `/api/v1/tasks/:projectId` | ALL | `verifyJWT → roleBaseAccess(ALL) → getTasks` |
| 30 | POST | `/api/v1/tasks/:projectId` | ADMIN+PA | `verifyJWT → roleBaseAccess(ADMIN+PA) → createTaskValidator → validateReq → CreateTask` |
| 31 | GET | `/api/v1/tasks/:projectId/t/:taskId` | ALL | `verifyJWT → roleBaseAccess(ALL) → getTaskById` |
| 32 | PUT | `/api/v1/tasks/:projectId/t/:taskId` | ADMIN+PA | `verifyJWT → roleBaseAccess(ADMIN+PA) → updateTaskValidator → validateReq → updateTask` |
| 33 | DELETE | `/api/v1/tasks/:projectId/t/:taskId` | ADMIN+PA | `verifyJWT → roleBaseAccess(ADMIN+PA) → deleteTask` |
| 34 | PATCH | `/api/v1/tasks/:projectId/t/:taskId/status` | ALL (+ must be assignee) | `verifyJWT → roleBaseAccess(ALL) → updateTaskStatusValidator → validateReq → UpdateStatus` |

Details: [tasks](../modules/tasks.md).

## Subtasks — `/api/v1/subtasks`

| # | Method | Full URL | Roles | Middleware → handler |
| --- | --- | --- | --- | --- |
| 35 | GET | `/api/v1/subtasks/:projectId/t/:taskId` | ALL | `verifyJWT → roleBaseAccess(ALL) → getSubTask` |
| 36 | POST | `/api/v1/subtasks/:projectId/t/:taskId/subtasks` | ADMIN+PA | `verifyJWT → roleBaseAccess(ADMIN+PA) → createSubTaskValidator → validateReq → createSubTask` |
| 37 | GET | `/api/v1/subtasks/:projectId/t/:taskId/st/:subTaskId` | ALL | `verifyJWT → roleBaseAccess(ALL) → getSubTaskById` |
| 38 | PUT | `/api/v1/subtasks/:projectId/t/:taskId/st/:subTaskId` | ALL | `verifyJWT → roleBaseAccess(ALL) → updateSubTaskValidator → validateReq → updateSubTask` |
| 39 | DELETE | `/api/v1/subtasks/:projectId/t/:taskId/st/:subTaskId` | ADMIN+PA | `verifyJWT → roleBaseAccess(ADMIN+PA) → deleteSubTask` |

Details: [subtasks](../modules/subtasks.md).

## Attachments — `/api/v1/attachments`

| # | Method | Full URL | Roles | Middleware → handler |
| --- | --- | --- | --- | --- |
| 40 | GET | `/api/v1/attachments/:projectId/t/attachments` | ALL | `verifyJWT → roleBaseAccess(ALL) → getAttachmentsByProjectId` |
| 41 | GET | `/api/v1/attachments/:projectId/t/:taskId/attachments` | ALL | `verifyJWT → roleBaseAccess(ALL) → getAttachmentsByTaskId` |
| 42 | POST | `/api/v1/attachments/:projectId/t/:taskId/attachments` | ADMIN+PA | `verifyJWT → roleBaseAccess(ADMIN+PA) → upload.array("attachment",20) → uploadAttachmentValidator → validateReq → addAttachment` |
| 43 | GET | `/api/v1/attachments/:projectId/t/:taskId/attachments/:attachmentId` | ALL | `verifyJWT → roleBaseAccess(ALL) → getAttachmentsDetailsById` |
| 44 | DELETE | `/api/v1/attachments/:projectId/t/:taskId/attachments/:attachmentId` | ADMIN+PA | `verifyJWT → roleBaseAccess(ADMIN+PA) → deleteAttachmentById` |
| 45 | GET | `/api/v1/attachments/:projectId/t/:taskId/attachments/:attachmentId/download` | ALL | `verifyJWT → roleBaseAccess(ALL) → getDownloadableAttachmentById` |

Details: [attachments](../modules/attachments.md).

## Notes — `/api/v1/notes`

| # | Method | Full URL | Roles | Middleware → handler |
| --- | --- | --- | --- | --- |
| 46 | GET | `/api/v1/notes/:projectId` | ALL | `verifyJWT → roleBaseAccess(ALL) → getNote` |
| 47 | POST | `/api/v1/notes/:projectId` | ADMIN | `verifyJWT → roleBaseAccess(ADMIN) → createNoteValidator → validateReq → createNote` |
| 48 | GET | `/api/v1/notes/:projectId/n/:noteId` | ALL | `verifyJWT → roleBaseAccess(ALL) → getNoteById` |
| 49 | PUT | `/api/v1/notes/:projectId/n/:noteId` | ADMIN+PA | `verifyJWT → roleBaseAccess(ADMIN+PA) → updateNoteValidator → validateReq → updateNote` |
| 50 | DELETE | `/api/v1/notes/:projectId/n/:noteId` | ADMIN | `verifyJWT → roleBaseAccess(ADMIN) → deleteNote` |

Details: [notes](../modules/notes.md).

## Not routes but reachable

`GET /images/<file>` and everything else under `public/` via `express.static("public")` — **unauthenticated** ([KI-02](../audit/known-issues.md#ki-02)).
