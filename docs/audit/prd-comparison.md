# PRD comparison

Source of requirements: `PRD.md` ("Project Camp Backend"), revision 2 (the PRD changed one line: the profile lookup is now `POST /:userId` "by ID and username or email"). Classification: **Implemented**, **Partial**, **Not implemented**, **Different** (implemented differently), **Cannot be verified**. Evidence cites source files; nothing was executed.

## Summary

| Class | Count |
| --- | --- |
| Implemented | 52 |
| Partial | 12 |
| Different | 7 |
| Not implemented | 0 |
| Cannot be verified | 1 |

72 numbered rows in total (revision 3).

## 3.1 Authentication & authorization

| # | Requirement | Class | Evidence |
| --- | --- | --- | --- |
| 1 | User registration | Implemented | `auth.controller.js: registerUser` |
| 2 | Registration "with email verification" | Partial | Token mailed and verifiable (`verifyUserEmail`) but never enforced at login ([KI-12](known-issues.md#ki-12)); mail failures ignored |
| 3 | Login with JWT | Implemented | `loginUser`, `User.generateAccessToken` |
| 4 | Change password | Implemented | `changeCurrentPassword` (weak policy, [KI-13](known-issues.md#ki-13)) |
| 5 | Forgot / reset password | Implemented | `forgetPasswordRequest`, `resetForgotPassword` |
| 6 | Email verification via tokens | Implemented | `verifyUserEmail` |
| 7 | Access-token refresh | Implemented | `refreshAccessToken` with rotation |
| 8 | Three-tier RBAC (Admin, Project Admin, Member) | Different | Implemented **per project** through `ProjectMember.role` / `roleBaseAccess`; there is no global role (PRD wording is ambiguous) |

## 3.2 Project management

| # | Requirement | Class | Evidence |
| --- | --- | --- | --- |
| 9 | Create project (name, description) | Implemented | `createProject` |
| 10 | Permission matrix: "Create Project — Admin only" | Different | Any authenticated user can create; creator becomes admin of that project (`project.routes.js` has no role guard on `POST /`) |
| 11 | List projects the user has access to, with member count | Implemented | `getProjects` (`members` via `$size`) |
| 12 | Project details | Implemented | `getProjectById` |
| 13 | Update project (Admin only) | Implemented | `roleBaseAccess([ADMIN])`; no validator |
| 14 | Delete project (Admin only) | Implemented | `deleteProject` with cascade |

## 3.3 Team member management

| # | Requirement | Class | Evidence |
| --- | --- | --- | --- |
| 15 | "Invite users to projects via email" | Different | `addMembersToProject` adds an **existing** user immediately; no invitation e-mail, no pending state, 404 if the user is unregistered |
| 16 | List members | Partial | Works but omits user ids ([KI-21](known-issues.md#ki-21)) |
| 17 | Update member role (Admin only) | Implemented | `updateMemberRole` |
| 18 | Remove member (Admin only) | Implemented | `deleteMember` (no last-admin guard, [KI-07](known-issues.md#ki-07)) |

## 3.4 Task management

| # | Requirement | Class | Evidence |
| --- | --- | --- | --- |
| 19 | Create task (title, description, assignee) | Implemented | `CreateTask`; assignee required and membership-checked (rev. 2) ([KI-17](known-issues.md#ki-17)) |
| 20 | List / get tasks | Implemented | `getTasks`, `getTaskById` |
| 21 | Update task incl. status | Implemented | `updateTask` |
| 22 | Delete task | Implemented | `deleteTask` |
| 23 | Multiple file attachments on tasks | Implemented | see 3.8 |
| 24 | Assign tasks to members | Partial | Create and update verify membership (rev. 2–3), but `PUT` fails when `assignedTo` is omitted ([KI-41](known-issues.md#ki-41)) and an assignee cannot be cleared |
| 25 | Three-state status | Implemented | `TaskStatusEnum` |
| 26 | Endpoint list: `PATCH …/status` "Admin/Project Admin" | Different | Route allows ALL roles but the controller restricts to the assignee ([KI-18](known-issues.md#ki-18)) |
| 27 | Matrix: Create/Update/Delete tasks — Admin + Project Admin; Member ✗ | Implemented | `roleBaseAccess([ADMIN, PROJECT_ADMIN])` |

## 3.5 Subtasks

| # | Requirement | Class | Evidence |
| --- | --- | --- | --- |
| 28 | Create subtask (Admin/PA) | Implemented | `createSubTask` |
| 29 | Update subtask details and completion | Implemented | `updateSubTask` |
| 30 | Members may mark subtasks complete | Implemented | route allows ALL on PUT |
| 31 | …but only status, not other edits (matrix "Update Subtask Status") | Implemented | Rev. 2: `updateSubTask` applies only `isCompleted` (+ `completedBy`); resolved [KI-19](known-issues.md#ki-19), see [KI-39](known-issues.md#ki-39) |
| 32 | Delete subtask (Admin/PA) | Implemented | `deleteSubTask` |
| 33 | Subtask details / list | Implemented | `getSubTaskById`, `getSubTask` |

## 3.6 Notes

| # | Requirement | Class | Evidence |
| --- | --- | --- | --- |
| 34 | Create (Admin only) | Implemented | `roleBaseAccess([ADMIN])` |
| 35 | List / details | Implemented | `getNote`, `getNoteById` |
| 36 | Update (Admin only) | Different | Route allows `admin` **and** `project_admin` |
| 37 | Delete (Admin only) | Implemented | `roleBaseAccess([ADMIN])` |

## 3.7 System health

| # | Requirement | Class | Evidence |
| --- | --- | --- | --- |
| 38 | Health-check endpoint | Implemented | `GET /api/v1/healthcheck` (liveness only; no dependency checks) |

## 3.8 Attachments

| # | Requirement | Class | Evidence |
| --- | --- | --- | --- |
| 39 | Upload one or many files to a task | Implemented | `upload.array("attachment", 20)`, `addAttachment` |
| 40 | Metadata stored independently, linked to task | Implemented | `Attachment` model |
| 41 | Authorized members can view/access | Implemented | list/detail/download routes with `roleBaseAccess(ALL)`; **but** files are also public via static serving ([KI-02](known-issues.md#ki-02)) |
| 42 | Delete an individual attachment | Implemented | `deleteAttachmentById` |
| 43 | Cleanup attachments on task delete | Implemented | `deleteTask` |
| 44 | Cleanup attachments on project delete | Implemented | `deleteProject` |
| 45 | File validation: supported types and 5 MB | Partial | Size limit enforced by multer; type check trusts the client ([KI-03](known-issues.md#ki-03)) |
| 46 | Record original name, size, MIME type, uploader, timestamp | Implemented | model fields + `timestamps` |
| 47 | Section 6: "File metadata tracking (URL, MIME type, size)" | Partial | No URL stored; `storageKey`/`storagePath` instead |
| 48 | Section 6: "Files stored in public/images" | Implemented | multer destination |
| 49 | "Secure file upload handling" | Partial | See [KI-02](known-issues.md#ki-02), [KI-03](known-issues.md#ki-03), [KI-25](known-issues.md#ki-25) |

## 3.9 User profiles

| # | Requirement | Class | Evidence |
| --- | --- | --- | --- |
| 50 | Update avatar | Partial | File saved, but `avatar.url` never updated and a server path is returned ([KI-06](known-issues.md#ki-06)) |
| 51 | Update username, bio, age | Implemented | `editUsername`, `updatebio`, `updateAge` (+ `gender`, not in PRD list) |
| 52 | Own profile | Implemented | `GET /user/me` |
| 53 | Another user's profile "subject to role-based access and privacy restrictions" | Partial | Rev. 3 requires `projectId` and same-project membership for the caller and the URL `userId`, but the `$or` on e-mail/username lets any user be fetched ([KI-01](known-issues.md#ki-01), [KI-38](known-issues.md#ki-38), [KI-42](known-issues.md#ki-42)) |
| 54 | "User Projects: view all projects the user belongs to" | Implemented | `GET /projects` (and nested in `/user/me`) |

## 4. Technical specification

| # | Requirement | Class | Evidence |
| --- | --- | --- | --- |
| 55 | Auth routes as listed | Different | `GET /auth/resend-email-verification` is **GET** in code, listed as POST in the PRD; all other paths/methods match |
| 56 | Project, task, subtask, attachment, note, health routes as listed | Implemented | Matches `routes/*.js` |
| 57 | User routes at `/api/v1/users/` | Different | Mounted at `/api/v1/user` (singular); the avatar route also requires multipart field `attachment`. The PRD's `POST /:userId` now matches the code's method (rev. 2) |
| 58 | Permission matrix rows not already mentioned (View tasks all; View notes all; Manage members Admin) | Implemented | role arrays in routes |

## 5. Security features

| # | Requirement | Class | Evidence |
| --- | --- | --- | --- |
| 59 | JWT auth with refresh tokens | Implemented | see 3, 7 |
| 60 | Role-based authorization middleware | Implemented | `roleBaseAccess` |
| 61 | Input validation on all endpoints | Partial | Missing on project update, member-role update, path params ([KI-10](known-issues.md#ki-10)) |
| 62 | Email verification for account security | Partial | Not enforced ([KI-12](known-issues.md#ki-12)) |
| 63 | Secure password-reset | Implemented | hashed, expiring, single-use token; no session revocation ([KI-13](known-issues.md#ki-13)) |
| 64 | File-upload security with Multer | Partial | see 49 |
| 65 | CORS configuration | Implemented | `app.js` (`.env` value ignored, [KI-27](known-issues.md#ki-27)) |

## 7. Success criteria

| # | Criterion | Class | Evidence |
| --- | --- | --- | --- |
| 66 | Secure authentication and authorization | Partial | strong foundations, open issues [KI-01](known-issues.md#ki-01)…[KI-05](known-issues.md#ki-05) |
| 67 | Complete project lifecycle | Implemented | create → members → delete |
| 68 | Hierarchical tasks/subtasks | Implemented | |
| 69 | RBAC implemented | Implemented | |
| 70 | File attachment capability | Implemented | |
| 71 | E-mail notifications for verification and reset | Implemented | send path exists; failure invisible ([KI-12](known-issues.md#ki-12)) |
| 72 | "Comprehensive API documentation through endpoint structure" | Cannot be verified | No API docs in the repo besides `PRD.md` and the stale `apitestCmd.md`; this documentation set now fills the gap |

## Features in code but not in the PRD

- `gender` update route (`PATCH /user/gender`), `phoneNumber` as a registration requirement, project-level attachment listing (listed in PRD), download route (listed), refresh-token rotation, project/task cascade summaries in delete responses.
