# `notes` module

Project-level notes. Source: `routes/note.routes.js` → `controller/note.controller.js`; model `Note`. Mount `/api/v1/notes`; `router.use(verifyJWT)`; all routes use `roleBaseAccess`.

| Operation | Roles in code | PRD matrix |
| --- | --- | --- |
| List / view | ALL | ALL |
| Create | ADMIN | ADMIN |
| Update | **ADMIN+PA** | ADMIN only (differs) |
| Delete | ADMIN | ADMIN |

Notes carry no author-ownership rule: any `admin` can edit or delete any note.

## Routes

### `GET /api/v1/notes/:projectId`

Handler `getNote`. Chain `verifyJWT → roleBaseAccess(ALL) → getNote`. DB: `isValid` check, `Project.findById`, `Note.find({project}).populate("createdBy", "_id avatar username email")`. Success `200` `data: { notes: [...] }`, `"Notes fetched successfully"`. Errors `400`, `401`, `404`. No pagination or ordering guarantee; no index on `Note.project`.

### `POST /api/v1/notes/:projectId`

Handler `createNote`. Chain `verifyJWT → roleBaseAccess([ADMIN]) → createNoteValidator() → validateReq → createNote`. Body `content` (string, trimmed, non-empty; no max length beyond the 17 KB body limit). DB: `Project.findById`, `Note.create({content, project, createdBy})`. Success `201` `data: { note }`. Errors `422`, `401/403`, `404`.

### `GET /api/v1/notes/:projectId/n/:noteId`

Handler `getNoteById`. Chain `verifyJWT → roleBaseAccess(ALL) → getNoteById`. DB: `Project.findById`; `Note.aggregate`: `$match {_id, project}` → `$lookup users` (`createdBy`) → `$lookup projects` (project fields + **all project members with their user info and role**). Success `200` `data: { note: [ { …, createdBy: {…}, projects: [ {…, projectMembers: [...] } ], project: {…} } ] }` — array of one, with the project object duplicated as `projects` and `project`. Errors `400 Invalid note ID or project ID`, `401`, `404 Note not found`. Edge: this is the only endpoint that returns members **with their user `_id`**, which makes it a (heavy) workaround for [KI-21](../audit/known-issues.md#ki-21).

### `PUT /api/v1/notes/:projectId/n/:noteId`

Handler `updateNote`. Chain `verifyJWT → roleBaseAccess([ADMIN, PROJECT_ADMIN]) → updateNoteValidator() → validateReq → updateNote`. Body: **only** `content` (any other key → 422). DB: `Project.findById`, `Note.findOneAndUpdate({_id, project}, {$set:{content}}, {new:true})`. Success `200` `data: { note }`. Errors `422`, `400`, `404`, `401/403`.

### `DELETE /api/v1/notes/:projectId/n/:noteId`

Handler `deleteNote`. Chain `verifyJWT → roleBaseAccess([ADMIN]) → deleteNote`. DB: `Project.findById`, `Note.findOneAndDelete({_id, project})`. Success `200` `data: { note }`. Errors `400`, `404`, `401/403`.

## Observations

- Ids here are validated with `mongoose.Types.ObjectId.isValid` (the other modules use `mongoose.isValidObjectId`).
- Dead code: `if (!note)` after `Note.create`, and an unused `TaskStatuses` import.
