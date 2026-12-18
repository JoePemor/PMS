# Middleware

Global middleware is described in [application lifecycle](../architecture/application-lifecycle.md#global-middleware-registration-order-in-appjs). This page covers the project's own middleware in `src/middleware/`.

## verifyJWT

`middleware/auth.middleware.js` — wrapped in `asyncHandler`.

| Aspect | Detail |
| --- | --- |
| Registered | `router.use(verifyJWT)` on projects, tasks, subtasks, attachments, notes, user routers; per route on 4 auth routes (`/logout`, `/current-user`, `/change-password`, `/resend-email-verification`) |
| Reads | `req.cookies.accessToken`, else `Authorization: Bearer <token>` (cookie wins) |
| Verifies | `jwt.verify(token, ACCESS_TOKEN_SECRET)`; no algorithm pinned, no audience/issuer check |
| Loads | `User.findById(decoded._id).select("-password -refreshToken -emailVerificationToken -emailVerificationExpiry")` — **one DB read per request** |
| Sets | `req.user` = full Mongoose document minus those four fields (still contains `forgetPasswordToken`, `forgetPasswordExpiry`, `phoneNumber`, …) |
| Terminates | Throws `ApiError(401, "Unauthorized reqest")` (sic) if no token; `ApiError(401, "Invalid Access Token")` for any failure |
| Quirk | The `try/catch` wraps the DB lookup too, so a database error is reported as a 401 instead of a 500 |
| Not checked | Email verified, account disabled (no such flag), token revoked (no revocation list; logout only clears the stored refresh token) |

Security implications: stateless access tokens stay valid until `ACCESS_TOKEN_EXPIRY` even after logout ([KI-15](../audit/known-issues.md#ki-15)); the extra fields on `req.user` are what `GET /auth/current-user` returns ([KI-16](../audit/known-issues.md#ki-16)).

## roleBaseAccess

Factory: `roleBaseAccess(roles = [])` returns an `asyncHandler` middleware.

Order of checks:

1. `req.params.projectId` missing → `400 "Unable to find Project id"`.
2. `!mongoose.isValidObjectId(projectId)` → `400 "invalid project credentials"`.
3. `ProjectMember.findOne({ project, user: req.user._id })`.
4. No row → **`401 "User unreached"`** (a non-member is reported as *unauthenticated*, not forbidden; [KI-32](../audit/known-issues.md#ki-32)).
5. Row without `role` → `404 "user role not found"` (cannot happen with the schema default).
6. Sets `req.user.role = role`.
7. `roles.includes(role)` false → `403 "You do not have permission to perform this action"`.

It only works on routes whose path contains `:projectId`. Consequently the controllers' own repeated `Project.findById` / membership checks are redundant ([technical debt](../audit/technical-debt.md)). A project that does not exist produces **401** (no membership), not 404, so the controllers' "Project not found" branches are effectively unreachable behind this middleware.

Role arrays used: `UserRoles` (all three), `[ADMIN]`, `[ADMIN, PROJECT_ADMIN]`.

## upload (multer)

`middleware/multer.middleware.js` exports `upload`.

| Setting | Value |
| --- | --- |
| Storage | `diskStorage`, destination `"public/images"` (relative to the process working directory) |
| File name | `` `${Date.now()}-${file.originalname}` `` — the client's extension is preserved |
| `fileFilter` | Accepts if `file.mimetype` ∈ `AllowedFileTypes`: `application/pdf`, `image/jpeg`, `image/png`, `image/webp`, `.docx` and `.xlsx` MIME types, `text/plain`, `text/csv`. The MIME type is the **client-declared** `Content-Type` of the part; content is never inspected ([KI-03](../audit/known-issues.md#ki-03)) |
| Rejection | `cb(new Error("Unsupported file type: …"))` — a plain `Error` with no status → 500 |
| Limits | `fileSize: 5 MB` per file; file count is set per route (`array("attachment", 20)`, `single("attachment")`); no total-size limit (≤ 100 MB per request) |
| Field name | `attachment` for both attachments and avatar |

Used by: `POST …/attachments` (`array`) and `PATCH /user/avatar` (`single`). The avatar route accepts *all* allowed types at the multer stage; the controller later restricts to jpeg/png/webp but does not delete a rejected file.

## validateReq + validators

`middleware/validator.middlewares.js`: runs `validationResult(req)`; if non-empty throws `ApiError(422, "User details invalid", [{ <field>: <message> }, …])`. Placed after the express-validator chain on every route that has one.

Chains live in `validators/main.validator.js` (one factory function per route). Patterns:

- `body().custom(...)` for whole-body rules (allow-lists, "at least one field", "only `status`").
- Strictness varies: task create/update and note update **reject unknown fields**; project, subtask, user and auth validators **ignore** them.
- **No validators exist** for: `PUT /projects/:projectId`, `PUT /projects/:projectId/members/:userId`, any `:param` (ids are checked ad hoc in controllers, and not at all in subtask/member routes), or the `/auth/refresh-token` body.

Validator inventory:

| Validator | Used by | Rules |
| --- | --- | --- |
| `userRegistrationValidator` | `POST /auth/register` | email (valid), phoneNumber (numeric, 10–15), username (3–30), password (≥ 8) |
| `userLoginValidator` | `POST /auth/login` | email required and valid (**revision 2**), password non-empty |
| `userForgotPasswordValidator` | `POST /auth/forgot-password` | email valid |
| `userResetForgotPasswordValidator` | `POST /auth/reset-password/:resetToken` | `newPassword` non-empty (no length rule) |
| `userChangeCurrentPasswordValidator` | `POST /auth/change-password` | `oldPassword`, `newPassword` non-empty (no length rule) |
| `createProjectValidator` | `POST /projects` | `name` string non-empty; `description` optional string |
| `addMembersToProjectValidator` | `POST /projects/:projectId/members` | `email` string/valid, **`normalizeEmail()`**; `role` optional, must equal `member` (the revision-2 controller gate on `role` was removed in revision 3) |
| `createTaskValidator` / `updateTaskValidator` | task POST / PUT | allow-list `title, description, assignedTo, status`; update needs ≥ 1 field; `assignedTo` MongoId — **required on create since revision 2**, still optional on update; `status` in enum |
| `updateTaskStatusValidator` | task PATCH status | body has exactly one key, `status`, in enum |
| `createSubTaskValidator` / `updateSubTaskValidator` | subtask POST / PUT | `title` ≤ 150; update: boolean `isCompleted` only; since revision 3 no "at least one field" rule, so `{}` and `{ "title": … }` pass |
| `getUserByDetailValidator` | `POST /user/:userId` | `email` string, trimmed, `normalizeEmail()`, valid; `username` optional string (the controller makes it mandatory); **`projectId` required (rev. 3), only `trim().notEmpty()` — not validated as an ObjectId** |
| `createNoteValidator` / `updateNoteValidator` | note POST / PUT | `content` non-empty string; update allows only `content` |
| `uploadAttachmentValidator` | attachment POST | `req.files` non-empty |
| `uploadAvatarValidator` | `PATCH /user/avatar` | `req.file` present |
| `editUsernameValidator`, `updateBioValidator`, `updateAgeValidator`, `editGenderValidator` | `/user/username`, `/bio`, `/age`, `/gender` | username 3–30; bio non-empty ≤ 250; age int ≥ 1 (`toInt()`); gender enum |

Note: in Express 5, `req.body` is `undefined` when no body was parsed; validators using `value.title`-style access (`updateSubTaskValidator`) will report an error message of a `TypeError`, and controllers that destructure `req.body` without a validator (`updateProject`, `updateMemberRole`) would throw ([KI-31](../audit/known-issues.md#ki-31), *not executed*).

## asyncHandler

`utils/async-handler.js`: `Promise.resolve(fn(req,res,next)).catch(next)`. Every controller (except the removed test mailer) and two middlewares use it, so rejected promises reach Express's error pipeline. Synchronous throws (as in `validateReq`) are also caught by Express 5 itself.

## Execution order summary

```
global:  json → urlencoded → static → cookieParser → cors
auth:    [validator → validateReq →] controller            (public)
         verifyJWT → [validator → validateReq →] controller (secured)
others:  verifyJWT → roleBaseAccess(roles) → [multer →] [validator → validateReq →] controller
user:    verifyJWT → [multer →] [validator → validateReq →] controller   (no role check)
```
