# Error handling

## Building blocks

| Piece | File | Behaviour |
| --- | --- | --- |
| `ApiError` | `utils/api-error.js` | `extends Error`; fields `statusCode`, `message`, `data = null`, `success = false`, `errors = []`, stack captured |
| `ApiResponse` | `utils/api-response.js` | `{ statusCode, data, message = "success", success: statusCode < 400 }` |
| `asyncHandler` | `utils/async-handler.js` | forwards rejections to `next(err)` |
| `validateReq` | `middleware/validator.middlewares.js` | converts validation results into `ApiError(422)` |

Intended success shape (always used):

```json
{ "statusCode": 200, "data": { "…": "…" }, "message": "…", "success": true }
```

Intended error shape — **not what clients actually receive** (next section):

```json
{ "statusCode": 422, "data": null, "message": "User details invalid", "success": false, "errors": [{ "email": "invalid email format" }] }
```

## There is no error-handling middleware

`app.js` registers no `(err, req, res, next)` handler and no 404 handler. Every `throw new ApiError(...)` therefore reaches **Express's built-in final handler** ([KI-05](../audit/known-issues.md#ki-05)). From the documented behaviour of that handler *(not executed)*:

- The HTTP **status code is honoured**: it uses `err.status` or `err.statusCode` when it is a 4xx/5xx number, so `ApiError(404, …)` still produces HTTP 404.
- The **body is HTML (`text/html`), not JSON.** The `message`, `errors` array, `success` and `statusCode` fields of `ApiError` are not serialised.
- When `NODE_ENV` is not `production`, the body is the error's **stack trace** (file paths, internals). With `NODE_ENV=production` it is only the standard status text, which also hides the specific message (e.g. "User details invalid").
- Errors with no `status`/`statusCode` become **500**.

Practical consequence for the frontend: to show a message or field errors you cannot rely on `response.json()` for non-2xx responses. Until a handler is added, read `response.status` and treat the body as text. The `errors` array (validation field messages) is never delivered.

Unknown URLs fall through to Express's default `Cannot GET /path` HTML with status 404.

## Error sources and the status they produce

| Source | Example | HTTP status |
| --- | --- | --- |
| `ApiError` thrown by validators/middleware/controllers | see per-endpoint tables | as coded (400/401/403/404/409/422/500) |
| `express.json` malformed body | invalid JSON | 400 (error carries its own status) |
| `express.json` too large (> 17 kb) | | 413 |
| Multer `MulterError` (file too large, too many files, unexpected field) | 6 MB file | **500** (no status property) |
| Multer `fileFilter` rejection (plain `Error`) | `.exe` upload | **500** |
| Mongo duplicate key `E11000` | duplicate project name, username change to taken name, register race | **500** |
| Mongoose `CastError` | invalid id in an unguarded query | **500** |
| BSON error from `new mongoose.Types.ObjectId(invalid)` | invalid `:taskId`, `:subTaskId`, `:userId` in subtask/task-member routes | **500** |
| `TypeError` from destructuring an `undefined` `req.body` | `PUT /projects/:id` with a non-JSON content type | **500** *(Express 5 behaviour, not executed)* |
| `verifyJWT` catching a DB error | | 401 (masked) |

## Per-layer conventions

- **Validators → 422** with a field list (undelivered, see above).
- **Controllers** re-validate ids and re-check existence with their own `ApiError(400|404)`; messages are inconsistent in wording and spelling (`"invaild req data"`, `"Unauthorized reqest"`, `"User unreached"`, `"users can't be 0yr old"`).
- **Status codes are used inconsistently:** unknown user at login is **404** but wrong password is **400**; a non-member is **401**; "User can't make request" is **400**; "invalid token or expired token" on password reset is **409**; successful member add returns **200** (not 201).
- **Try/catch usage:** only token generation (`generateRefreshAndAccessToken` rewrites any error as 500), `verifyJWT`, refresh-token verify, file unlink and transaction wrappers use `try/catch`. Everything else relies on `asyncHandler`.
- **Swallowed errors:** `sendMail` catches SMTP failures, logs them and returns `undefined`; callers never check it ([KI-12](../audit/known-issues.md#ki-12)).
- **File cleanup errors** after delete transactions are logged and summarised in the response body (`fileCleanup`), not thrown. In `deleteTask` the raw rejection objects are returned in `fileCleanup.failures` ([KI-06](../audit/known-issues.md#ki-06)).

## Inconsistencies to fix first

1. Add a terminal error middleware that serialises `ApiError` (and maps Mongoose/multer/body-parser errors) to the documented JSON shape and hides stacks in production.
2. Add a JSON 404 handler.
3. Map `E11000` → 409, `CastError`/BSON errors → 400, `MulterError` → 400/413.
4. Make `roleBaseAccess` return 403 for non-members.
