# `attachments` module

File attachments on tasks. Source: `routes/attachment.routes.js` → `controller/attachment.controller.js`; model `Attachment`; `middleware/multer.middleware.js`. Mount `/api/v1/attachments`; `router.use(verifyJWT)`; all routes use `roleBaseAccess`.

## Overview

| Item | Detail |
| --- | --- |
| Storage | Local disk `public/images/<Date.now()>-<originalname>`; metadata in `attachments` |
| Limits | 5 MB per file, up to 20 files per request, MIME allow-list (client-declared) |
| Roles | List/detail/download: ALL. Upload/delete: ADMIN+PA |
| Static exposure | The same files are reachable **without authentication** at `/images/<storageKey>` ([KI-02](../audit/known-issues.md#ki-02)). The API download route's authorization can therefore be bypassed by anyone who knows or guesses the stored name |
| Hidden field | `storagePath` is excluded from list/detail/upload responses (`-storagePath` / destructuring), but **`storageKey` is returned**, and `GET /tasks/:projectId/t/:taskId` leaks `storagePath` ([KI-06](../audit/known-issues.md#ki-06)) |

Route-order note: `/:projectId/t/attachments` (project-level list) is declared first; `/:projectId/t/:taskId/attachments` has an extra segment so there is no ambiguity.

## Routes

### `GET /api/v1/attachments/:projectId/t/attachments`

Handler `getAttachmentsByProjectId`. Chain `verifyJWT → roleBaseAccess(ALL) → handler`. DB: `isValidObjectId`, `Project.findById`, `Attachment.find({projectId}).populate("uploadedBy", "avatar username email").select("-storagePath")`. Success `200` `data: { attachments: [...] }`. Errors `400`, `401`, `404`. No pagination; `projectId` has no index.

### `GET /api/v1/attachments/:projectId/t/:taskId/attachments`

Handler `getAttachmentsByTaskId`. Chain as above. DB: ids validated, `Project.findById`, `Task.findOne({_id, project})`, `Attachment.find({taskId, projectId}).populate(...).select("-storagePath")`. Success `200` `data: { attachment: [...] }` — **singular key `attachment` holding an array** (the project-level list uses `attachments`). Errors `400`, `404 Task not found in this project`. The `if (!attachment) 404` branch is dead code (`find` returns `[]`).

### `POST /api/v1/attachments/:projectId/t/:taskId/attachments`

| | |
| --- | --- |
| Handler | `addAttachment` |
| Middleware | `verifyJWT → roleBaseAccess([ADMIN, PROJECT_ADMIN]) → upload.array("attachment", 20) → uploadAttachmentValidator() → validateReq → addAttachment` |
| Request | `multipart/form-data`, repeated field **`attachment`** |
| Logic / DB | ids validated; `Project.findById`; `Task.findOne({_id, project})`; build one record per file; `Attachment.insertMany` |
| Success | `201` `data: { attachments: [ {_id, taskId, projectId, uploadedBy, storageKey, originalName, mimeType, size, createdAt, updatedAt, __v} ] }`, message `"<n> attachment(s) added successfully"` |
| Errors | `400` bad ids / no files; `404`; `422` no files; multer problems (oversize, too many files, wrong type, unexpected field) → **500**; `STORAGE_PATH` unset → `path.join` TypeError → 500 |
| Edge cases | Files are on disk before validation/DB steps: failures leave orphaned files ([KI-25](../audit/known-issues.md#ki-25)); the stored `mimeType` is whatever the client sent; no antivirus or content sniffing ([KI-03](../audit/known-issues.md#ki-03)); `insertMany` is not transactional (partial insert possible) |

### `GET /api/v1/attachments/:projectId/t/:taskId/attachments/:attachmentId`

Handler `getAttachmentsDetailsById`. Chain `verifyJWT → roleBaseAccess(ALL) → handler`. DB: three ids validated, project, task, `Attachment.findOne({_id, taskId, projectId})` with `populate` of `uploadedBy` (`avatar username email`), `taskId` (`title description`), `projectId` (`name description`), `-storagePath`. Success `200` `data: { attachment: {…} }` (an object here). Note that `taskId`/`projectId` become populated objects, not ids. Errors `400`, `404`.

### `GET /api/v1/attachments/:projectId/t/:taskId/attachments/:attachmentId/download`

| | |
| --- | --- |
| Handler | `getDownloadableAttachmentById` |
| Middleware | `verifyJWT → roleBaseAccess(ALL) → handler` |
| Logic | Same lookups, then `res.status(200).download(path.resolve(attachment.storagePath), attachment.originalName, cb)` |
| Success | `200` file stream with `Content-Disposition: attachment; filename=<originalName>`; `Content-Type` inferred from the file extension |
| Errors | `400`, `404`; if streaming fails the callback calls `next(new ApiError(500, …))` (may be after headers were sent) |
| Edge cases | Needs the `Authorization` header or cookie — it cannot be used as a plain `<a href>`/`<img src>` without the cookie being sent (works for same-site cookie use with `credentials`); the unauthenticated static URL exists in parallel ([KI-02](../audit/known-issues.md#ki-02)) |

### `DELETE /api/v1/attachments/:projectId/t/:taskId/attachments/:attachmentId`

| | |
| --- | --- |
| Handler | `deleteAttachmentById` |
| Middleware | `verifyJWT → roleBaseAccess([ADMIN, PROJECT_ADMIN]) → handler` |
| Logic / DB | lookups as above; `fs.unlink(path.resolve(storagePath))` **first** (any error, including file-not-found → `500 Error deleting attachment file`); then `Attachment.deleteOne` |
| Success | `200` `data: { attachment }` — the deleted record **including `storagePath`** |
| Errors | `400`, `404`, `500` |
| Edge cases | If the file is already missing the record can never be deleted through the API; any ADMIN+PA may delete attachments uploaded by others; the response leaks `storagePath` ([KI-06](../audit/known-issues.md#ki-06), [KI-25](../audit/known-issues.md#ki-25)) |

## Cleanup on parent deletion

Implemented in [`deleteTask`](tasks.md#delete-apiv1tasksprojectidttaskid) and [`deleteProject`](projects.md#delete-apiv1projectsprojectid): DB records are deleted in a transaction and the files are unlinked afterwards, best effort.

## Open items

[KI-02](../audit/known-issues.md#ki-02), [KI-03](../audit/known-issues.md#ki-03), [KI-06](../audit/known-issues.md#ki-06), [KI-25](../audit/known-issues.md#ki-25), [KI-26](../audit/known-issues.md#ki-26).
