# `subtasks` module

Source: `routes/subtask.routes.js` → `controller/subtask.controller.js`; model `SubTask`. Mount `/api/v1/subtasks`; `router.use(verifyJWT)`; all routes use `roleBaseAccess`.

Every handler repeats `Project.findById` and `Task.findOne({_id: taskId, project: projectId})` before touching the subtask, which guarantees the subtask belongs to a task of the project in the URL. **None of these handlers validates `:taskId` / `:subTaskId`** with `isValidObjectId`; an invalid value makes `new mongoose.Types.ObjectId(x)` throw → 500 ([KI-10](../audit/known-issues.md#ki-10)).

| Operation | Roles |
| --- | --- |
| List / view | ALL |
| Create / delete | ADMIN+PA |
| Update (`isCompleted` only since revision 2) | **ALL** |

## Routes

### `GET /api/v1/subtasks/:projectId/t/:taskId`

Handler `getSubTask`. Chain `verifyJWT → roleBaseAccess(ALL) → getSubTask`. DB: project, task, `SubTask.find({task}).populate("createdBy", "username email avatar")`. Success `200` `data: { subTasks: [...] }` — `createdBy` is populated but **`completedBy` is a bare id here** (message `"Subtasks retrieved successfully"`). Errors `401`, `404 Project not found` / `404 Task not found in this project`, `500` for a malformed `taskId`. Note: this "list" route has no trailing segment — easy to confuse with the task detail URL under `/tasks`.

### `POST /api/v1/subtasks/:projectId/t/:taskId/subtasks`

Handler `createSubTask`. Chain `verifyJWT → roleBaseAccess([ADMIN, PROJECT_ADMIN]) → createSubTaskValidator() → validateReq → createSubTask`. Body `title` (trimmed, non-empty, ≤ 150). DB: project, task, `SubTask.create({title, task, createdBy})`. Success `201` `data: { subTask }`, `"Subtask created successfully"`. Errors `422`, `404`, `401/403`.

### `GET /api/v1/subtasks/:projectId/t/:taskId/st/:subTaskId`

Handler `getSubTaskById`. Chain `verifyJWT → roleBaseAccess(ALL) → getSubTaskById`. DB: project, task, `SubTask.aggregate`: `$match {_id, task}` → `$lookup users` (`createdBy`: `_id avatar username email`) → **`$lookup users` as `completedBy` (new; same fields; the result is left as an array because the final `$addFields` does not unwrap it)** → `$lookup tasks` (as `task`, with nested `assignedBy`, `assignedTo`). Success `200` `data: { subTask: [ { …, createdBy: {…}, task: {…} } ] }` — **array of one**. Errors `404 Subtask not found`, `500` for malformed ids.

### `PUT /api/v1/subtasks/:projectId/t/:taskId/st/:subTaskId`

Handler `updateSubTask`. Chain `verifyJWT → roleBaseAccess(ALL) → updateSubTaskValidator() → validateReq → updateSubTask`. Body: `isCompleted?` (boolean, optional). **Revision 3:** the validator's "at least one field" rule was removed, so an empty body or a `title`-only body now passes validation (revision 2 accepted a title-only body but not an empty one). DB: project, task, `SubTask.findOneAndUpdate({_id, task}, {$set:{completedBy: isCompleted ? req.user._id : undefined, isCompleted}}, {new:true})`. `completedBy` is set **only when `isCompleted` is truthy**; with `false` or absent the key is `undefined` and Mongoose drops it, so **`completedBy` is never cleared** when a subtask is re-opened and keeps naming the last person who completed it ([KI-39](../audit/known-issues.md#ki-39)). An empty/title-only body is a no-op that returns `200` (only `updatedAt` changes, *not executed*). Success `200` `data: { subTask }`. Errors `422` (non-boolean `isCompleted`), `404`, `401`. The PRD intent (members only mark completion) is met; renaming is not possible through the API ([KI-19](../audit/known-issues.md#ki-19), resolved).

### `DELETE /api/v1/subtasks/:projectId/t/:taskId/st/:subTaskId`

Handler `deleteSubTask`. Chain `verifyJWT → roleBaseAccess([ADMIN, PROJECT_ADMIN]) → deleteSubTask`. DB: project, task, `SubTask.findOneAndDelete({_id, task})`. Success `200` `data: { subTask }` (deleted document). Errors `404`, `401/403`.

## Open items

Unvalidated ids ([KI-10](../audit/known-issues.md#ki-10)); no index on `SubTask.task` ([KI-22](../audit/known-issues.md#ki-22)); completion tracking semantics ([KI-39](../audit/known-issues.md#ki-39)); redundant per-request project/task lookups ([KI-34](../audit/known-issues.md#ki-34)).
