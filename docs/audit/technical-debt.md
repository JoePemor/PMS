# Technical debt

Maintainability issues that are not security or functional defects. Where a defect exists it is cross-referenced to [Known issues](known-issues.md).

## Architecture

| Debt | Evidence | Suggested direction |
| --- | --- | --- |
| No service or repository layer; controllers contain business rules, Mongoose queries, aggregation pipelines and `fs` calls | all `controller/*.js` | Extract services (`ProjectService`, `TaskService`, …) so rules such as cascade deletes are reusable and unit-testable |
| Folder-by-layer structure spreads one feature over five folders | `src/` | Move to feature folders (`modules/tasks/{routes,controller,model,validator}`) |
| One monolithic validator file (418 lines) | `validators/main.validator.js` | Split per feature; add shared `param()` id validators |
| Authorization split between route-level role arrays and controller-level extra checks | `roleBaseAccess` + `UpdateStatus` assignee filter | Central policy functions |

## Duplication

- The 5-level user aggregation is copy-pasted between `getUserProfile` and `getUserProfileByDetails` (~140 lines each).
- Repeated "load project → load task → load child" preamble in every subtask and attachment handler.
- Repeated `.select("-password -refreshToken -emailVerificationExpiry -emailVerificationToken")` in 9 places instead of `select:false` or a serializer.
- The user-lookup `$project` stages (`_id avatar email username phoneNumber …`) are repeated ~15 times.
- Four near-identical profile field updaters (`editUsername`, `updatebio`, `updateAge`, `editGender`).
- Redundant membership checks inside `updateProject`, `addMembersToProject`, `updateMemberRole`, `deleteMember`, `deleteProject` after `roleBaseAccess`.

## Consistency

- File names: `*.model.js` (user, attachment) vs `*.models.js` (others).
- Function names: `CreateTask`, `UpdateStatus` (PascalCase) vs camelCase elsewhere; `forgetPassword*` vs "forgot-password" routes; `updatebio` casing.
- Response keys: `User`/`user`, `task` for arrays, `Subtask` capital S, `attachment` vs `attachments` — see the [cheat sheet](../api/endpoint-reference.md#response-shape-cheat-sheet).
- Id validation helper: `mongoose.isValidObjectId` vs `mongoose.Types.ObjectId.isValid`; many unnecessary `new mongoose.Types.ObjectId(...)` casts (Mongoose casts automatically).
- HTTP status usage ([error handling](../infrastructure/error-handling.md#per-layer-conventions)); `ApiResponse` messages embed server timestamps.
- Mixed `PUT`/`PATCH` semantics: `PUT` routes are partial updates.
- Messages with typos: "Unauthorized reqest", "invaild", "falied", "siliently", "feteched".

## Dead or unused code

- `if (!attachment)` after `Attachment.find` (`getAttachmentsByTaskId`); `if (!note)` after `Note.create`.
- Unused imports: `TaskStatuses` in `note.controller.js` and `subtask.controller.js`.
- `role` destructured and unused in `registerUser`.
- `.catch` in `index.js` after a `connectDb` that already exits the process.
- `resend` dependency declared but never imported (revision 2); `src/db/.gitkeep` holds free-form planning notes rather than being an empty placeholder.
- `email` and `username` now both carry `unique` + `index: true`.
- Commented-out `healthChecker` implementation; explanatory comments at file ends.
- Duplicate `username` index declaration.
- `avatar.url` is defined and returned but never written after creation.

## Tooling and operations

- No lint config (only Prettier); no CI; no `.env.example`; no `README` at the repository root; no logging library, request ids or metrics; no graceful shutdown; healthcheck does not touch dependencies.
- `dns.setServers` override hard-coded in `index.js` ([integrations](../infrastructure/integrations.md#mongodb)).
- Hard-coded mail sender and product name/link.
- Documentation artefacts (`apitestCmd.md`) are stale and contain personal data ([KI-36](known-issues.md#ki-36)).
