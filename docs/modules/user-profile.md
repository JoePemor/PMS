# `user-profile` module

Profile read/update endpoints for the signed-in user, plus a profile lookup by id. Files: `routes/user.routes.js`, `controller/user.controller.js`, `model/user.model.js`, `middleware/multer.middleware.js`.

## Overview

| Item | Detail |
| --- | --- |
| Mount | `/api/v1/user` (singular; PRD says `/users`) |
| Auth | `router.use(verifyJWT)` — every route needs a valid access token. **No `roleBaseAccess`** (the routes carry no `:projectId`) |
| Dependencies | `User` model, `node:fs/promises`, multer |
| Route order | `GET /me` and `POST /:userId` use different methods, so there is no collision; `PATCH /avatar` etc. never clash with `POST /:userId` |
| Pattern | Each updater loads the user, assigns one field and `save({validateBeforeSave:false})` (schema validators are skipped; only the express-validator rules protect the data) |

Writes use `PATCH`; the by-details lookup is `POST /:userId`, which does not collide with the `PATCH` routes.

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

### `POST /api/v1/user/:userId`

> **History.** Revision 1: `GET /user/:userId` (id only). Revision 2: `POST`, matching id **or** e-mail **or** username. **Revision 3: a same-project check was added** (details below). The PRD already describes the `POST` form.

| | |
| --- | --- |
| Handler | `getUserProfileByDetails` |
| Middleware | `verifyJWT → getUserByDetailValidator() → validateReq → getUserProfileByDetails` |
| Params | `userId` — must satisfy `mongoose.isValidObjectId` else `400 invaild req data` |
| Body | `email` (**required**: string, trimmed, `normalizeEmail()`, valid e-mail), `projectId` (**required since revision 3**: `trim().notEmpty()` only — *not* checked to be an ObjectId), `username` (validator: optional string; the controller still requires it: `if (!username || !email)` → `400 user name or email address need`, so `username` is mandatory in practice) |
| Authorization (new) | Two `ProjectMember.findOne` calls: the **caller** and the **`userId` from the URL** must both be members of `projectId`; otherwise `400 unauthorized access user can only view profile of people in same project` (a 400, not a 403) |
| DB | After the checks: `User.aggregate`, `$match: { $or: [ {_id: userId}, {email}, {username} ] }`, then the same 5-level projection/lookup as `/me` |
| Success | `200` `data: { userDetails: [...] }` — **every user matching any one of the three conditions** (up to three), each with phone, age, gender, bio and **all** their project memberships and tasks (not only the shared project); empty array if none match |
| Errors | `400` invalid `userId` / missing `username` or `email` / not in the same project; `422` (e.g. missing `projectId`); `401`; **`500`** when `projectId` is not a valid ObjectId (`new ObjectId(<bad string>)` throws, no validator catches it) |
| Edge cases | (1) **The new check is bypassable:** it authorizes only the `userId` in the URL, but the query still uses `$or` on `email`/`username`. A caller can put **their own id** in the URL, one of their projects in `projectId`, and **any victim's e-mail or username** in the body; both membership checks pass and the victim's full profile and project/task graph are returned ([KI-01](../audit/known-issues.md#ki-01), [KI-38](../audit/known-issues.md#ki-38)). (2) Even a legitimate colleague lookup returns the colleague's data from projects the caller does not share. (3) `$match` in an aggregate skips Mongoose casting: `username` is case-sensitive and `normalizeEmail()` can rewrite Gmail addresses, so some valid users are missed ([KI-20](../audit/known-issues.md#ki-20)). (4) Two extra DB round trips per call |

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
