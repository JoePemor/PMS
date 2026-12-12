# `user-profile` module

Profile read/update endpoints for the signed-in user, plus a profile lookup by id. Files: `routes/user.routes.js`, `controller/user.controller.js`, `model/user.model.js`, `middleware/multer.middleware.js`.

## Overview

| Item | Detail |
| --- | --- |
| Mount | `/api/v1/user` (singular; PRD says `/users`) |
| Auth | `router.use(verifyJWT)` — every route needs a valid access token. **No `roleBaseAccess`** (the routes carry no `:projectId`) |
| Dependencies | `User` model, `node:fs/promises`, multer |
| Route order | `GET /me` is declared before `GET /:userId` so `/me` is not captured as an id |
| Pattern | Each updater loads the user, assigns one field and `save({validateBeforeSave:false})` (schema validators are skipped; only the express-validator rules protect the data) |

Routes use different HTTP methods for the writes (`PATCH`) vs reads (`GET`), so `PATCH /avatar` never collides with `GET /:userId`.

## Routes

All under `/api/v1/user`; source `routes/user.routes.js` → `controller/user.controller.js`; chain begins `verifyJWT →`.

### `GET /api/v1/user/me`

| | |
| --- | --- |
| Handler | `getUserProfile` |
| Middleware | `verifyJWT → getUserProfile` |
| DB | `User.aggregate`: `$match _id` → `$project` (`_id avatar email username phoneNumber bio gender age`) → `$lookup projectmembers` → each: `$lookup projects` → (`$lookup users` as `createdBy`, `$lookup tasks` → `$lookup users` as `assignedBy`/`assignedTo`) |
| Success | `200` `data: { userDetails: [ {…profile, projectmembership: [ {project, user, role, projects: [..], project: {..tasks..}} ] } ] }` — an **array with one element** |
| Errors | `404` if the aggregate is empty |
| Edge cases | Returns **every task of every project** the user belongs to, each with assignee phone numbers and e-mail — unbounded payload and N-level lookups ([KI-23](../audit/known-issues.md#ki-23)). `projects` (array) and `project` (first element) are both returned. For a lightweight "who am I" use `GET /auth/current-user`; for project lists use `GET /projects` |

### `GET /api/v1/user/:userId`

| | |
| --- | --- |
| Handler | `getUserProfileById` |
| Middleware | `verifyJWT → getUserProfileById` |
| Params | `userId` — must satisfy `mongoose.isValidObjectId` else `400 invaild req data` |
| DB | Same aggregate as `/me` with `$match` on `userId` |
| Success | `200` `data: { userDetails: [...] }`; **empty array with 200** if the id does not exist (no 404 here, unlike `/me`) |
| Errors | `400` invalid id; `401` |
| Edge cases | **Any authenticated user can read any user's e-mail, phone number, age, gender, bio and the complete project/task graph of every project that user belongs to**, including projects the caller is not a member of. The PRD requires "role-based access and privacy restrictions"; none exist ([KI-01](../audit/known-issues.md#ki-01), **Critical**) |

### `PATCH /api/v1/user/avatar`

| | |
| --- | --- |
| Handler | `uploadAvatar` |
| Middleware | `verifyJWT → upload.single("attachment") → uploadAvatarValidator() → validateReq → uploadAvatar` |
| Request | `multipart/form-data`, file field **`attachment`** (not `avatar`), ≤ 5 MB |
| Logic / DB | multer writes `public/images/<Date.now()>-<name>` → controller loads user, checks `mimetype ∈ {jpeg,png,webp}` (400 `unsupported file type`) → `findByIdAndUpdate($set {"avatar.localpath": join(STORAGE_PATH,"public","images",filename)})` → unlink the **previous** `localpath` (ENOENT ignored; any other unlink error → 500 *after* the DB update) |
| Success | `200` `data: { avatar: "<server filesystem path>" }`, `"Avatar uploaded successfully"` |
| Errors | `400` no file / wrong type; `404`; `500` (multer errors, unlink failure, `STORAGE_PATH` unset); `422` |
| Edge cases | **`avatar.url` is never updated** — it stays the `placehold.co` URL; only `avatar.localpath` (a server path) changes, so clients have no usable image URL from the API. The static URL would be `/images/<filename>` but the filename is not returned except inside the path. Rejected non-image uploads stay on disk. The file is publicly reachable via `express.static` ([KI-02](../audit/known-issues.md#ki-02), [KI-03](../audit/known-issues.md#ki-03), [KI-06](../audit/known-issues.md#ki-06)) |

### `PATCH /api/v1/user/username`

| | |
| --- | --- |
| Handler | `editUsername` |
| Body | `username` — string, trimmed, 3–30 chars |
| Logic / DB | `findById` → set → `save({validateBeforeSave:false})` (stored lower-cased by the schema setter) |
| Success | `200` `data: { username }` |
| Errors | `400`; `404`; `422`; **duplicate username → Mongo E11000 → 500** ([KI-10](../audit/known-issues.md#ki-10)) |
| Edge cases | No uniqueness pre-check; no character whitelist |

### `PATCH /api/v1/user/bio`

Handler `updatebio`. Body `bio`: non-empty string ≤ 250 after trim. Success `200` `data: { bio }`. Errors `400/404/422`. Edge: a bio cannot be cleared (empty is rejected).

### `PATCH /api/v1/user/age`

Handler `updateAge`. Body `age`: integer ≥ 1 (`toInt()` converts numeric strings). Success `200` `data: { age }`. Errors `400 invaild req data, user can't be 0yr old`, `404`, `422`. Edge: no upper bound; the schema's `min: 0` is bypassed by `validateBeforeSave:false` but the validator already enforces ≥ 1.

### `PATCH /api/v1/user/gender`

Handler `editGender`. Body `gender` ∈ `male | female | other`. Success `200` `data: { gender }`. Errors `400/404/422`.

All four small updaters use the same middleware shape: `verifyJWT → <validator> → validateReq → handler`.

## Not implemented

Email change, phone change, display-name field, delete-account, avatar removal, listing "my projects" here (use `GET /projects`).
