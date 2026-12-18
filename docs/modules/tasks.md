# `tasks` module

Source: `routes/task.routes.js` → `controller/task.controller.js`; model `Task`. Mount `/api/v1/tasks`; `router.use(verifyJWT)` and every route is guarded by `roleBaseAccess` (path contains `:projectId`).

Controller functions are named inconsistently (`CreateTask`, `UpdateStatus` start with capitals).

## Rules in force

| Operation | Roles |
| --- | --- |
| List / view | ALL |
| Create / update / delete | ADMIN+PA |
| Change status (`PATCH …/status`) | route allows ALL, **controller additionally requires the caller to be the task's `assignedTo`** |

Status values: `todo`, `in_progress`, `done` (no transition rules).

## Routes

### `GET /api/v1/tasks/:projectId`

| | |
| --- | --- |
| Handler | `getTasks` |
| Middleware | `verifyJWT → roleBaseAccess(ALL) → getTasks` |
| DB | `Project.findById`; `Task.find({project}).populate("assignedTo", "avatar username email")` |
| Success | `200` `data: { task: [ {_id, title, description, project, assignedBy, assignedTo: {_id, avatar, username, email} | null, status, createdAt, updatedAt} ] }` — key `task` holds an array |
| Errors | `400`; `401` (non-member); `404` |
| Edge cases | No pagination/filter/sort; no index on `Task.project` ([KI-22](../audit/known-issues.md#ki-22)); `assignedBy` is a bare id here; populated `assignedTo.avatar.localpath` is a server path |

### `POST /api/v1/tasks/:projectId`

| | |
| --- | --- |
| Handler | `CreateTask` |
| Middleware | `verifyJWT → roleBaseAccess([ADMIN, PROJECT_ADMIN]) → createTaskValidator() → validateReq → CreateTask` |
| Body | **Allow-list** `title` (required, string), `description?`, **`assignedTo` (required since revision 2, MongoId; membership checked)**, `status?` (enum). Any other key → `422 Unexpected fields: …` |
| DB | `Project.findById`; **`ProjectMember.findOne({user: assignedTo, project})` — `400 user being assignedTo must be a ProjectMember` if absent (new)**; `Task.create({..., project, assignedTo, assignedBy: req.user._id})` |
| Success | `201` `data: { task }` |
| Errors | `400/422/401/403/404` |
| Edge cases | Assignee membership is verified on create. A task can no longer be created unassigned (the PRD lists the assignee as part of creation but the model still allows none). `PUT` now checks membership too (revision 3) but breaks when `assignedTo` is omitted ([KI-17](../audit/known-issues.md#ki-17), [KI-41](../audit/known-issues.md#ki-41)) |

### `GET /api/v1/tasks/:projectId/t/:taskId`

| | |
| --- | --- |
| Handler | `getTaskById` |
| Middleware | `verifyJWT → roleBaseAccess(ALL) → getTaskById` |
| DB | `Project.findById`; `Task.aggregate`: `$match {_id, project}` → `$lookup` users as `assignedTo`, `assignedBy` (each `_id avatar email username phoneNumber`) → `$lookup subtasks` (as **`Subtask`**, capital S, each with `createdBy`) → `$lookup attachments` (as `attachments`, each with `uploadedBy`) |
| Success | `200` `data: { task: [ { …task, assignedTo: {…}|undefined, assignedBy: {…}, Subtask: [...], attachments: [...] } ] }` — **array of one** |
| Errors | `400`; `401`; `404 Task not found` |
| Edge cases | **`attachments` items are returned without projection, including `storagePath` (a server filesystem path) and `storageKey`** ([KI-06](../audit/known-issues.md#ki-06)); assignee/creator `phoneNumber` is exposed to every member ([KI-16](../audit/known-issues.md#ki-16)); when `assignedTo` is unset, `$arrayElemAt` yields no field (key absent) |

### `PUT /api/v1/tasks/:projectId/t/:taskId`

| | |
| --- | --- |
| Handler | `updateTask` |
| Middleware | `verifyJWT → roleBaseAccess([ADMIN, PROJECT_ADMIN]) → updateTaskValidator() → validateReq → updateTask` |
| Body | At least one of `title`, `description`, `assignedTo`, `status`; same allow-list as create. `assignedTo` is still **optional** in the validator |
| DB | `Project.findById`; **new in revision 3:** `ProjectMember.findOne({user: new ObjectId(assignedTo), project})` → `400 user being assignedTo must be a ProjectMember` if absent; then `Task.findOneAndUpdate({_id, project}, {$set:{title, description, status, project, assignedTo?}}, {new:true})` — `undefined` keys are dropped by Mongoose |
| Success | `200` `data: { task }` |
| Errors | `400/422/401/403/404`; **`400 user being assignedTo must be a ProjectMember` for any update that omits `assignedTo`** (see below) |
| Edge cases | **Regression ([KI-41](../audit/known-issues.md#ki-41)):** the membership lookup runs even when `assignedTo` is not in the body. `new mongoose.Types.ObjectId(undefined)` generates a *new random id* (bson behaviour, not executed), which is never a member, so a title-only, description-only or status-only `PUT` is rejected with 400. Clients must resend the current `assignedTo` on every update. **Still cannot un-assign** (`null` fails the MongoId validator); `assignedBy` is not updated on re-assignment; despite its name it is a partial update |

### `DELETE /api/v1/tasks/:projectId/t/:taskId`

| | |
| --- | --- |
| Handler | `deleteTask` |
| Middleware | `verifyJWT → roleBaseAccess([ADMIN, PROJECT_ADMIN]) → deleteTask` |
| DB | Transaction: `Task.findOneAndDelete({_id, project})` (404 aborts), `SubTask.deleteMany({task})`, `Attachment.find/deleteMany({taskId, projectId})`; after commit `fs.unlink` each file (`Promise.allSettled`) |
| Success | `200` `data: { deletionResult: { task, subTasks: {acknowledged, deletedCount} }, fileCleanup: { total, deleted, failed, failures: [PromiseRejectedResult…] } }` |
| Errors | `400/401/403/404`; transaction unsupported on standalone MongoDB → 500 |
| Edge cases | `fileCleanup.failures` serialises raw rejections, whose `reason` fields (`errno`, `code`, `syscall`, `path`) can disclose the absolute server path ([KI-06](../audit/known-issues.md#ki-06)); no project-existence check (the membership check already implies it) |

### `PATCH /api/v1/tasks/:projectId/t/:taskId/status`

| | |
| --- | --- |
| Handler | `UpdateStatus` |
| Middleware | `verifyJWT → roleBaseAccess(ALL) → updateTaskStatusValidator() → validateReq → UpdateStatus` |
| Body | Exactly one key: `status` ∈ enum |
| DB | `Project.findById`; `Task.findOneAndUpdate({_id, project, assignedTo: req.user._id}, {$set:{status}}, {new:true})` |
| Success | `200` `data: { task }` |
| Errors | `400/422/401/403`; **`404 Task not found` when the task exists but is assigned to someone else** |
| Edge cases | Admins and project admins cannot change the status of tasks assigned to others (they must use `PUT`); the PRD endpoint list says "Admin/Project Admin", the code lets any **assignee** ([KI-18](../audit/known-issues.md#ki-18)) |

## Open items

[KI-17](../audit/known-issues.md#ki-17), [KI-41](../audit/known-issues.md#ki-41), [KI-18](../audit/known-issues.md#ki-18), [KI-22](../audit/known-issues.md#ki-22), [KI-23](../audit/known-issues.md#ki-23), [KI-06](../audit/known-issues.md#ki-06).
