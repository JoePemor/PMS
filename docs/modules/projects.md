# `projects` module (including members)

Projects and their membership/roles. Files: `routes/project.routes.js`, `controller/project.controller.js`, models `Project`, `ProjectMember` (plus every child model for the cascade delete).

## Overview

| Item | Detail |
| --- | --- |
| Mount | `/api/v1/projects`; `router.use(verifyJWT)` |
| Roles | Per project, stored in `ProjectMember.role`. Creating a project makes the creator its `admin`. Only `admin` can update/delete the project and manage members |
| Dependencies | `User` (member lookup by e-mail), `Task`, `SubTask`, `Note`, `Attachment` (delete cascade), `fs` (file cleanup) |
| Decisions | Membership is a join collection; "invite" is a direct add of an **existing** user (no invitation e-mail, no pending state) |

## Role semantics

| Capability | admin | project_admin | member |
| --- | --- | --- | --- |
| Create a project (anyone authenticated) | – | – | – |
| View project, list members | ✔ | ✔ | ✔ |
| Update / delete project | ✔ | ✘ | ✘ |
| Add / change / remove members | ✔ | ✘ | ✘ |

"Admin" is **not** a global role. `POST /projects` has no role check, so every registered user can create projects (the PRD matrix says "Create Project: Admin") — see [PRD comparison](../audit/prd-comparison.md).

## Routes

Source: `routes/project.routes.js` → `controller/project.controller.js`.

### `GET /api/v1/projects/`

| | |
| --- | --- |
| Handler | `getProjects` |
| Middleware | `verifyJWT → getProjects` (no role check) |
| DB | `ProjectMember.aggregate`: `$match user` → `$lookup projects` (nested `$lookup projectmembers` + `$size` as `members`) → `$unwind` → `$project` |
| Success | `200` `data: { project: [ { role, projects: { _id, name, description, members, createdAt, createdBy } } ] }` — key is **`project`** (singular) holding an **array**; each item has the caller's `role` and a `projects` **object** |
| Errors | `401` |
| Edge cases | No pagination, sort or search; `members` is a count only |

### `POST /api/v1/projects/`

| | |
| --- | --- |
| Handler | `createProject` |
| Middleware | `verifyJWT → createProjectValidator() → validateReq → createProject` |
| Body | `name` (string, non-empty), `description` (optional string) |
| DB | `Project.create({name, description, createdBy})` then `ProjectMember.create({user, project, role: "admin"})` — **not transactional** |
| Success | `201` `data: { project, projectMember }`; message includes a timestamp string |
| Errors | `400`; `422`; **duplicate name → E11000 → 500** (project names are unique across all users) |
| Edge cases | If the second write fails the project exists with no members and is inaccessible ([KI-24](../audit/known-issues.md#ki-24)); the name check reveals other users' project names ([KI-09](../audit/known-issues.md#ki-09)) |

### `GET /api/v1/projects/:projectId`

| | |
| --- | --- |
| Handler | `getProjectById` |
| Middleware | `verifyJWT → roleBaseAccess(ALL) → getProjectById` |
| DB | `Project.findById` |
| Success | `200` `data: { project: { _id, name, description, createdBy, createdAt, updatedAt, __v } }` |
| Errors | `400` bad id; `401` not a member (also for non-existent projects); `404` (practically unreachable) |

### `PUT /api/v1/projects/:projectId`

| | |
| --- | --- |
| Handler | `updateProject` |
| Middleware | `verifyJWT → roleBaseAccess([ADMIN]) → updateProject` — **no validator** |
| Body | `name?`, `description?` (types and emptiness unchecked) |
| DB | `ProjectMember.findOne` (redundant), `Project.findByIdAndUpdate(projectId, {name, description}, {new:true})` — `runValidators` is off; Mongoose drops `undefined` keys so partial updates work |
| Success | `200` `data: { updatedProject }` |
| Errors | `400`; `401/403`; `404`; duplicate name → 500; with no JSON body `req.body` may be `undefined` → destructuring `TypeError` → 500 ([KI-31](../audit/known-issues.md#ki-31)) |
| Edge cases | Can set an empty or non-string name because validators are absent |

### `DELETE /api/v1/projects/:projectId`

| | |
| --- | --- |
| Handler | `deleteProject` |
| Middleware | `verifyJWT → roleBaseAccess([ADMIN]) → deleteProject` |
| DB | One **transaction**: find attachment paths and task ids; `deleteMany` notes, attachments, subtasks (by task ids), tasks, members; `findByIdAndDelete(project)` (404 inside the transaction aborts it). After commit: `fs.unlink` for each stored path via `Promise.allSettled` |
| Success | `200` `data: { deletionResult: {deletedProject, deletedMembers, deletedNotes, deletedTasks, deletedSubtasks, deletedAttachment}, fileCleanup: { total, deleted, failed, status: "complete"|"partial" } }` |
| Errors | `400`; `401/403`; `404`; transactions unsupported on a standalone MongoDB → 500 ([KI-24](../audit/known-issues.md#ki-24)) |
| Edge cases | File unlink failures are logged and counted, not retried — orphaned files possible ([KI-25](../audit/known-issues.md#ki-25)). The response includes the full deleted project document and driver result objects |

### `GET /api/v1/projects/:projectId/members`

| | |
| --- | --- |
| Handler | `getProjectMembers` |
| Middleware | `verifyJWT → roleBaseAccess(ALL) → getProjectMembers` |
| DB | `Project.findById`; `ProjectMember.aggregate`: `$match project` → `$lookup users` (projects `email username avatar`, **`_id: 0`**) → first element |
| Success | `200` `data: { projectMember: [ { user: { email, username, avatar }, project, role, createdAt } ] }` |
| Errors | `400`; `401`; `404` |
| Edge cases | **The member's user id and the membership id are not returned**, yet `PUT/DELETE …/members/:userId` need the user id ([KI-21](../audit/known-issues.md#ki-21)). Frontends must obtain ids from other payloads (task assignees, notes) or this endpoint must be fixed. `avatar.localpath` leaks a server path |

### `POST /api/v1/projects/:projectId/members`

| | |
| --- | --- |
| Handler | `addMembersToProject` |
| Middleware | `verifyJWT → roleBaseAccess([ADMIN]) → addMembersToProjectValidator() → validateReq → addMembersToProject` |
| Body | `email` (valid; passed through **`normalizeEmail()`**), `role` (optional; the only allowed value is `member`). *History: revision 2 added a controller check that rejected any `role !== "member"` (including an omitted role) with 404; **revision 3 removed it** — the validator is the only role rule again* |
| DB | `Project.findById`; `User.findOne({email})`; `ProjectMember.findOne` (redundant); `ProjectMember.findOneAndUpdate({user, project}, {user, project, role}, {upsert:true, new:true})` |
| Success | `200` (not 201) `data: {}`, message `"projects member added at <date>"` — the new membership is **not** returned |
| Errors | `404 Project not Found` / `404 user not Found`; `400/422`; `401/403` |
| Edge cases | (1) `normalizeEmail()` strips dots and `+tags` from Gmail addresses, so a user stored as `a.b@gmail.com` is searched as `ab@gmail.com` and not found ([KI-20](../audit/known-issues.md#ki-20)). (2) It is an **upsert**: adding an existing member with `role: "member"` **demotes** them — including the caller themself if they are the only admin ([KI-07](../audit/known-issues.md#ki-07)). (3) With `role` omitted the update leaves an existing role alone and a new member gets the default `member` (undefined keys are dropped). (4) `project_admin`/`admin` cannot be assigned here (validator); use the role-update route. (5) The 404 for unknown e-mails lets admins probe which e-mails are registered. (6) No unique index → concurrent adds can duplicate ([KI-08](../audit/known-issues.md#ki-08)) |

### `PUT /api/v1/projects/:projectId/members/:userId`

| | |
| --- | --- |
| Handler | `updateMemberRole` |
| Middleware | `verifyJWT → roleBaseAccess([ADMIN]) → updateMemberRole` — **no express-validator** |
| Body | `newRole` ∈ `admin | project_admin | member` (checked in the controller → `400 Invalid role provided`) |
| DB | `ProjectMember.findOne({project,user})` (404 if absent), redundant requester lookup, `findByIdAndUpdate(membership._id, {role: newRole}, {new:true})` |
| Success | `200` `data: { updatedMember }` |
| Errors | `400`; `404 Project member not Found`; `401/403`; invalid `:userId`/`:projectId` shape is not pre-validated here → BSON error → 500 ([KI-10](../audit/known-issues.md#ki-10)) |
| Edge cases | An admin can demote themself or the last admin ([KI-07](../audit/known-issues.md#ki-07)); `newRole: "admin"` can create several admins (intended?) |

### `DELETE /api/v1/projects/:projectId/members/:userId`

| | |
| --- | --- |
| Handler | `deleteMember` |
| Middleware | `verifyJWT → roleBaseAccess([ADMIN]) → deleteMember` |
| DB | `isValidObjectId` for both ids (400), redundant requester lookup, `ProjectMember.findOneAndDelete({project,user})` |
| Success | `200` `data: { deletedMember }` |
| Errors | `400 User not found` (membership missing — a 400, not 404); `401/403` |
| Edge cases | Can remove oneself/the last admin; tasks assigned to the removed user keep the reference; the removed user's open tokens still work for non-project routes |

## Open items

[KI-07](../audit/known-issues.md#ki-07) (last-admin protection), [KI-08](../audit/known-issues.md#ki-08), [KI-09](../audit/known-issues.md#ki-09), [KI-20](../audit/known-issues.md#ki-20), [KI-21](../audit/known-issues.md#ki-21), [KI-24](../audit/known-issues.md#ki-24).
