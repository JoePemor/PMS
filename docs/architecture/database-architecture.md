# Database architecture

MongoDB through Mongoose. Seven collections. No Mongoose virtuals, no plugins, no `toJSON`/`toObject` transforms, no `select: false` fields (secret fields are removed ad hoc with `.select("-…")` in controllers — see [KI-16](../audit/known-issues.md#ki-16)).

## Relationships

```mermaid
erDiagram
  User ||--o{ ProjectMember : "user"
  Project ||--o{ ProjectMember : "project"
  User ||--o{ Project : "createdBy"
  Project ||--o{ Task : "project"
  User ||--o{ Task : "assignedTo / assignedBy"
  Task ||--o{ SubTask : "task"
  User ||--o{ SubTask : "createdBy"
  Project ||--o{ Note : "project"
  User ||--o{ Note : "createdBy"
  Task ||--o{ Attachment : "taskId"
  Project ||--o{ Attachment : "projectId"
  User ||--o{ Attachment : "uploadedBy"
```

`ProjectMember` is the join table that carries the **role**. All references are plain `ObjectId` refs; MongoDB enforces nothing, so referential integrity is maintained only by application code ([data consistency](#data-consistency)).

## Models

All schemas use `timestamps: true` (`createdAt`, `updatedAt`). Mongoose adds `__v` (version key is not disabled).

### User (`model/user.model.js`, collection `users`)

| Field | Type | Req. | Default / rules |
| --- | --- | --- | --- |
| `avatar` | `{ url: String, localpath: String }` (nested subdocument, has its own `_id`) | – | default `{ url: "https://placehold.co/200x200", localpath: "" }` |
| `username` | String | ✔ | `lowercase`, `trim`, `unique`, `index: true` |
| `email` | String | ✔ | `lowercase`, `trim`, `unique` |
| `bio` | String | – | `trim`, `maxlength: 250` |
| `gender` | String | – | enum `male | female | other` |
| `age` | Number | – | `min: 0` |
| `phoneNumber` | Number | – | `unique`, `trim` (no-op on Number). **Number type: leading zeros are lost** ([KI-33](../audit/known-issues.md#ki-33)) |
| `password` | String | ✔ | bcrypt hash (see hook) |
| `isEmailVerified` | Boolean | – | `false` |
| `refreshToken` | String | – | SHA-256 of the current refresh JWT (**one per user**) |
| `forgetPasswordToken` / `forgetPasswordExpiry` | String / **String** | – | SHA-256 of reset token; expiry is an epoch-ms number cast to String ([KI-30](../audit/known-issues.md#ki-30)) |
| `emailVerificationToken` / `emailVerificationExpiry` | String / **String** | – | same pattern |

**Hook:** `pre("save")` — if `password` is modified, replace it with `bcrypt.hash(password, 10)`. Because `findOneAndUpdate` is never used for passwords, the hook covers every password write.

**Instance methods**

| Method | Behaviour |
| --- | --- |
| `isPasswordCorrect(pw)` | `bcrypt.compare` |
| `generateAccessToken()` | `jwt.sign({_id, email, username}, ACCESS_TOKEN_SECRET, {expiresIn: ACCESS_TOKEN_EXPIRY})` |
| `generateRefreshToken()` | `jwt.sign({_id}, REFRESH_TOKEN_SECRET, {expiresIn: REFRESH_TOKEN_EXPIRY})` |
| `generateTemporaryToken()` | 27 random bytes → 54-char hex `unHashedToken`; `hashedToken = sha256(unHashed)`; `tokenExpiry = Date.now() + 20 min` |

**Indexes:** `email` unique **and `index: true` (added in revision 2)** and `username` unique + `index:true` — both are now declared twice (`unique` and `index`), which can trigger Mongoose duplicate-index warnings, `phoneNumber` unique (not sparse — two users without a phone would collide, harmless today only because the registration validator requires a phone).

### Project (`model/project.models.js`)

| Field | Type | Req. | Notes |
| --- | --- | --- | --- |
| `name` | String | ✔ | `trim`, **`unique` globally** ([KI-09](../audit/known-issues.md#ki-09)) |
| `description` | String | – | |
| `createdBy` | ObjectId → User | ✔ | |

### ProjectMember (`model/projectmember.models.js`)

| Field | Type | Req. | Notes |
| --- | --- | --- | --- |
| `user` | ObjectId → User | ✔ | |
| `project` | ObjectId → Project | ✔ | |
| `role` | String | – | enum `admin | project_admin | member`, default `member` |

**No indexes and no unique `{project, user}` constraint** ([KI-08](../audit/known-issues.md#ki-08), [KI-22](../audit/known-issues.md#ki-22)). This collection is queried on every protected request by `roleBaseAccess`.

### Task (`model/task.models.js`)

`title` (String, req, trim), `description` (String), `project` (ObjectId → Project, req), `assignedBy` (→ User), `assignedTo` (→ User), `status` (enum `todo | in_progress | done`, default `todo`). No indexes besides `_id`.

### SubTask (`model/subtask.models.js`)

`title` (String, req, trim), `task` (→ Task, req), `isCompleted` (Boolean, default `false`), `createdBy` (→ User, req), **`completedBy` (→ User, optional; added in revision 2 — set when a subtask is completed, never cleared on re-open)**. No indexes.

### Note (`model/note.models.js`)

`project` (→ Project, req), `createdBy` (→ User, req), `content` (String, req). No indexes.

### Attachment (`model/attachment.model.js`)

| Field | Type | Req. | Notes |
| --- | --- | --- | --- |
| `taskId` | ObjectId → Task | ✔ | **indexed** `{taskId: 1}` |
| `projectId` | ObjectId → Project | ✔ | not indexed |
| `uploadedBy` | ObjectId → User | ✔ | |
| `storageKey` | String | ✔ | the on-disk file name `<Date.now()>-<originalname>` |
| `originalName` | String | ✔ | client file name |
| `storagePath` | String | ✔ | `path.join(STORAGE_PATH, "public", "images", filename)` — a server path |
| `mimeType` | String | ✔ | **client-supplied** header value |
| `size` | Number | ✔ | bytes |

## Aggregation pipelines

| Where | Collection | Purpose | Notes |
| --- | --- | --- | --- |
| `project.controller.getProjects` | `projectmembers` | `$match user` → `$lookup projects` (with nested `$lookup projectmembers` + `$size`) → `$unwind` → `$project` | Returns each membership with `role` and `projects` object incl. `members` count |
| `project.controller.getProjectMembers` | `projectmembers` | `$match project` → `$lookup users` (email, username, avatar, **`_id: 0`**) | Omits user ids ([KI-21](../audit/known-issues.md#ki-21)) |
| `task.controller.getTaskById` | `tasks` | `$lookup` assignedTo, assignedBy, subtasks(+createdBy), attachments(+uploadedBy) | Attachments are **not** projected, so `storagePath` leaks ([KI-06](../audit/known-issues.md#ki-06)) |
| `subtask.controller.getSubTaskById` | `subtasks` | `$lookup` createdBy, **completedBy (array, not unwrapped)**, task (+assignedBy/assignedTo) | |
| `note.controller.getNoteById` | `notes` | `$lookup` createdBy, project (+members +users) | Returns the project's full member list inside a note |
| `user.controller.getUserProfile` / `getUserProfileByDetails` | `users` | (by-details: `$match` with `$or` on `_id`, `email`, `username`) 5-level nested `$lookup`: memberships → projects → (createdBy, tasks → assignedBy/assignedTo) | Unbounded; identical pipeline copy-pasted ([KI-01](../audit/known-issues.md#ki-01), [KI-23](../audit/known-issues.md#ki-23)) |

Aggregations return **arrays**; several controllers send the array under a singular key (`task`, `subTask`, `note`) — see the [response-shape cheat sheet](../api/endpoint-reference.md#response-shape-cheat-sheet).

## Population (non-aggregate)

| Query | Populated fields |
| --- | --- |
| `getTasks` | `assignedTo` → `avatar username email` |
| `getSubTask` | `createdBy` → `username email avatar` |
| `getNote` | `createdBy` → `_id avatar username email` |
| `getAttachmentsByTaskId` / `ByProjectId` | `uploadedBy` → `avatar username email`; `-storagePath` |
| `getAttachmentsDetailsById` | + `taskId` (`title description`), `projectId` (`name description`) |

## Data consistency

| Scenario | Behaviour | Risk |
| --- | --- | --- |
| Create project | `Project.create` then `ProjectMember.create` — **two separate writes, no transaction** | A failure between them leaves a project nobody can access |
| Delete project | One Mongo **transaction** (`session.withTransaction`) deleting notes, attachments, subtasks, tasks, members, project; files unlinked **after** commit, best effort | Needs a replica set / Atlas; missing files reported as `fileCleanup.failed` |
| Delete task | Transaction over task, subtasks, attachments; files unlinked after commit | Same; failure details returned to client |
| Delete attachment | `fs.unlink` first, then `Attachment.deleteOne` (no transaction) | If the file is already gone the request fails 500 and the record can never be deleted ([KI-25](../audit/known-issues.md#ki-25)) |
| Remove member / change role | Single write | Can remove the last admin ([KI-07](../audit/known-issues.md#ki-07)); tasks assigned to the removed user keep the dangling reference |
| Add member | `findOneAndUpdate(..., {upsert: true})` without a unique index | Concurrent calls can create duplicate memberships ([KI-08](../audit/known-issues.md#ki-08)) |
| Delete user | **No endpoint exists** | — |

## Missing indexes (query → suggested index)

| Hot query | Suggested index |
| --- | --- |
| `roleBaseAccess`: `ProjectMember {project, user}` | unique `{ project: 1, user: 1 }` |
| `getProjects`: `ProjectMember {user}` | `{ user: 1 }` |
| `Task {project}` | `{ project: 1 }` |
| `SubTask {task}` | `{ task: 1 }` |
| `Note {project}` | `{ project: 1 }` |
| `Attachment {projectId}` | `{ projectId: 1 }` |
