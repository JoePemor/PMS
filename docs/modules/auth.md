# `auth` module

Registration, login, token refresh, e-mail verification, password reset and change. Files: `routes/auth.routes.js`, `controller/auth.controller.js`, `model/user.model.js` (token/password methods), `middleware/auth.middleware.js`, `utils/mail.js`. Profile editing is in [user-profile](user-profile.md).

## Contents

- [Overview](#overview) · [Authentication lifecycle](#authentication-lifecycle) · [Routes](#routes) · [Errors and limits](#errors-and-limits) · [Open items](#open-items)

## Overview

| Item | Detail |
| --- | --- |
| Mount | `/api/v1/auth` (router has no blanket auth; 4 routes add `verifyJWT`) |
| Dependencies | `User` model, `utils/mail.js` (SMTP), `jsonwebtoken`, `crypto` |
| Design decisions | Access + refresh JWTs delivered as `httpOnly; secure` cookies; refresh token stored **hashed** (SHA-256) on the user document → exactly **one active session per user**; one-time e-mail/reset tokens are random 54-hex strings stored hashed with a 20-minute expiry |
| State | Implemented: register, login, logout, refresh, verify e-mail, resend verification, forgot/reset/change password. **Not enforced:** e-mail verification is never required ([KI-12](../audit/known-issues.md#ki-12)) |

## Authentication lifecycle

```mermaid
sequenceDiagram
  participant C as Client
  participant API
  participant DB
  participant SMTP
  C->>API: POST /auth/register
  API->>DB: findOne($or username,email,phone) / create
  API->>SMTP: verification link (result ignored)
  API-->>C: 201 user
  C->>API: GET /auth/verify-email/:token
  API->>DB: findOne(hash(token), expiry>now) → isEmailVerified=true
  C->>API: POST /auth/login
  API->>DB: findOne(email), bcrypt.compare
  API->>DB: user.refreshToken = sha256(refreshJWT)
  API-->>C: 200 + Set-Cookie accessToken, refreshToken
  C->>API: any secured route (cookie or Bearer)
  API->>DB: jwt.verify → User.findById
  C->>API: POST /auth/refresh-token (cookie or body)
  API->>DB: compare hash, findOneAndUpdate(refreshToken: old → new)
  API-->>C: 200 + new cookies
```

| Stage | Implementation |
| --- | --- |
| Registration | `registerUser`: duplicate check on username/email/phone together (`409`), `User.create` (bcrypt in `pre('save')`), verification token, e-mail, return user without secrets |
| Password verification | `user.isPasswordCorrect` → `bcrypt.compare` |
| Access token | JWT payload `{_id, email, username}`, signed with `ACCESS_TOKEN_SECRET`, `ACCESS_TOKEN_EXPIRY` |
| Refresh token | JWT payload `{_id}`, `REFRESH_TOKEN_SECRET`, `REFRESH_TOKEN_EXPIRY`; stored as SHA-256 in `user.refreshToken` |
| Cookies | `accessToken`, `refreshToken`: `httpOnly: true, secure: true`; **no** `maxAge`/`expires` (session cookies) and **no** `sameSite` ([KI-28](../audit/known-issues.md#ki-28)). Tokens are **not** returned in JSON bodies |
| Token verification | `verifyJWT` (see [middleware](../infrastructure/middleware.md#verifyjwt)); cookie preferred, `Authorization: Bearer` accepted |
| Refresh | Verifies the refresh JWT, compares hash, **rotates** both tokens with a compare-and-set update (`findOneAndUpdate` filtered on the old hash) so a replayed token fails with 401 |
| Logout | Sets `refreshToken = ""` and clears both cookies. The access token remains valid until it expires ([KI-15](../audit/known-issues.md#ki-15)) |
| Role authorization | Not part of this module; roles are per project ([middleware](../infrastructure/middleware.md#rolebaseaccess)) |
| Session management | Single session: a new login overwrites the stored hash, so the previous device's refresh stops working ([KI-14](../audit/known-issues.md#ki-14)). No device list, no revoke-all |
| Ownership | Not applicable; routes act on `req.user` |

## Routes

Common: all return the standard envelope `{statusCode, data, message, success}` on success; errors are delivered as Express default responses (see [error handling](../infrastructure/error-handling.md)). Validation failures are `422`. `Source` for every route below is `routes/auth.routes.js` → `controller/auth.controller.js`.

### `POST /api/v1/auth/register`

| | |
| --- | --- |
| Handler | `registerUser` |
| Auth | none |
| Middleware | `userRegistrationValidator() → validateReq → registerUser` |
| Body | `username` (3–30), `email`, `phoneNumber` (numeric string, 10–15 digits), `password` (≥ 8). Extra keys ignored (`role` is destructured but never used) |
| Logic / DB | `User.findOne({$or:[{username},{email},{phoneNumber}]})` → `User.create` → `generateTemporaryToken` → `save` (token + expiry) → `sendMail` → `User.findById(...).select("-password -refreshToken -emailVerificationExpiry -emailVerificationToken")` |
| External | SMTP verification e-mail (failure ignored) |
| Success | `201` `data: { User: <user> }`; `message: "user successfully registered to database"`. The user object still contains `forgetPasswordToken`/`forgetPasswordExpiry` when set (not at registration) |
| Errors | `409 User already exits` (any of the three identifiers taken); `422`; duplicate-key race → 500 |
| Edge cases | Registration succeeds even if the e-mail cannot be sent; user can log in without verifying; `phoneNumber` is stored as a Number ([KI-33](../audit/known-issues.md#ki-33)); username/email are lower-cased by the schema |

### `POST /api/v1/auth/login`

| | |
| --- | --- |
| Handler | `loginUser` |
| Auth | none |
| Middleware | `userLoginValidator() → validateReq → loginUser` |
| Body | `email` and `password`, both required (since revision 2 the validator no longer marks `email` optional, so a missing e-mail is a `422`; the controller keeps its own `400` check). Login by username or phone is **not** supported |
| Logic / DB | `findOne({email})` → `bcrypt.compare` → `generateRefreshAndAccessToken` (`findById`, `save` with `validateBeforeSave:false`) → `findById(...).select(...)` |
| Success | `200` `data: { user }`; cookies `accessToken`, `refreshToken` |
| Errors | `400` (controller fallback, now mostly unreachable); `404 user not found or does not exits`; `400 invalid credential` (wrong password); `422` |
| Edge cases | Different status for unknown e-mail (404) vs wrong password (400) reveals which e-mails exist ([KI-11](../audit/known-issues.md#ki-11)); no `isEmailVerified` check; no lockout/rate limit ([KI-04](../audit/known-issues.md#ki-04)); invalidates the user's previous session |

### `POST /api/v1/auth/logout`

| | |
| --- | --- |
| Handler | `logoutUser` |
| Middleware | `verifyJWT → logoutUser` |
| Logic / DB | `User.findByIdAndUpdate(req.user._id, {$set:{refreshToken:""}}, {new:true}).select(...)`; `clearCookie` ×2 with `{httpOnly, secure}` |
| Success | `200` `data: { User: <user> }` |
| Errors | `401` (token missing/invalid) |
| Edge cases | Access JWT keeps working until expiry; POST with no body is fine |

### `GET /api/v1/auth/current-user`

| | |
| --- | --- |
| Handler | `getCurrentUser` |
| Middleware | `verifyJWT → getCurrentUser` |
| Logic | Returns `req.user` as loaded by `verifyJWT` — **no extra DB call** |
| Success | `200` `data: <user document>` (the user *is* `data`, not nested). Includes `avatar` (with server `localpath`), `phoneNumber`, `bio`, `gender`, `age`, `isEmailVerified`, and also `forgetPasswordToken` / `forgetPasswordExpiry` if a reset is pending ([KI-16](../audit/known-issues.md#ki-16)) |
| Errors | `401` |
| Edge cases | Does not include the project role (role is per project) |

### `POST /api/v1/auth/change-password`

| | |
| --- | --- |
| Handler | `changeCurrentPassword` |
| Middleware | `verifyJWT → userChangeCurrentPasswordValidator() → validateReq → changeCurrentPassword` |
| Body | `oldPassword`, `newPassword` (both only checked for non-empty) |
| Logic / DB | `findById` → `isPasswordCorrect(oldPassword)` → `user.password = newPassword` → `save({validateBeforeSave:false})` (pre-save hook hashes) |
| Success | `200` `data: {}`, `message: "password Successfully save"` |
| Errors | `400 Invalid OldPassword`; `404`; `401`; `422` |
| Edge cases | No minimum length or complexity on the new password (registration requires ≥ 8); new may equal old; **does not** revoke the refresh token or other sessions ([KI-13](../audit/known-issues.md#ki-13)) |

### `POST /api/v1/auth/refresh-token`

| | |
| --- | --- |
| Handler | `refreshAccessToken` |
| Auth | none (the refresh token is the credential) |
| Middleware | `refreshAccessToken` only (no validator) |
| Inputs | Cookie `refreshToken`, else JSON body `refreshToken` |
| Logic / DB | `jwt.verify(REFRESH_TOKEN_SECRET)` → `User.findById` → compare `sha256(incoming)` with stored hash → generate new pair → `findOneAndUpdate({_id, refreshToken: oldHash}, {$set:{refreshToken:newHash}})` |
| Success | `200` `data: {}`; **new** `accessToken` and `refreshToken` cookies; message `"Access token successfully refreshed"` |
| Errors | `401` for: no token / invalid or expired / bad payload / unknown user / hash mismatch (`Refresh token is no longer valid`) / lost the rotation race (`already been used`) |
| Edge cases | The new tokens are **only** in cookies; no tokens in the body, so non-cookie clients cannot obtain them. Reuse of an old refresh token just fails — there is no family revocation. Two tabs refreshing at once: one wins, the other gets 401 |

### `GET /api/v1/auth/verify-email/:verificationToken`

| | |
| --- | --- |
| Handler | `verifyUserEmail` |
| Auth | none |
| Params | `verificationToken` — the raw token from the e-mail link |
| Logic / DB | `findOne({emailVerificationToken: sha256(token), emailVerificationExpiry: {$gt: Date.now()}})` → clear token fields, `isEmailVerified = true`, `save` |
| Success | `200` `data: { isEmailVerified: true }` |
| Errors | `400 Token invalid or expired` |
| Edge cases | State-changing `GET` (link prefetchers can trigger it, though that only verifies the owner's own e-mail). The expiry is stored as a String but compared to a number ([KI-30](../audit/known-issues.md#ki-30)). The e-mail link points at the API host, so a browser user lands on a raw JSON response |

### `GET /api/v1/auth/resend-email-verification`

| | |
| --- | --- |
| Handler | `resendVerificationEmail` |
| Middleware | `verifyJWT → resendVerificationEmail` |
| Logic / DB | `findById` → `409` if already verified → new token + `save` → `sendMail` |
| Success | `200` `data: {}`, `"Email successfully resend to user"` |
| Errors | `409 user email is already verified`; `404`; `401` |
| Edge cases | The PRD lists this as **`POST`**; the code registers **`GET`** (a GET that sends mail and changes state). No rate limit → mail-bombing own address ([KI-04](../audit/known-issues.md#ki-04)). Mail failure is ignored |

### `POST /api/v1/auth/forgot-password`

| | |
| --- | --- |
| Handler | `forgetPasswordRequest` |
| Auth | none |
| Middleware | `userForgotPasswordValidator() → validateReq → forgetPasswordRequest` |
| Body | `email` |
| Logic / DB | `findOne({email})` → `404` if none → temp token → `forgetPasswordToken`/`Expiry` saved → mail with `${FORGET_PASSWORD_REDIRECT_URL}/<unhashedToken>` |
| Success | `200` `data: {}`, `"reset password request email sent to user"` |
| Errors | `404 User Not Found` (enumeration, [KI-11](../audit/known-issues.md#ki-11)); `422` |
| Edge cases | Reports success even when the mail failed; a new request overwrites the old token; no rate limit |

### `POST /api/v1/auth/reset-password/:resetToken`

| | |
| --- | --- |
| Handler | `resetForgotPassword` |
| Auth | none |
| Params / Body | `resetToken` (URL), `newPassword` (non-empty only) |
| Logic / DB | `findOne({forgetPasswordToken: sha256(token), forgetPasswordExpiry: {$gt: now}})` → clear token fields → `password = newPassword` → `save({validateBeforeSave:false})` |
| Success | `200` `data: {}`, `"password Successfully reset"` |
| Errors | `409 invalid token or expired token` (409 is an unusual choice); `400`; `422` |
| Edge cases | No password-strength check; existing refresh token and sessions are **not** revoked ([KI-13](../audit/known-issues.md#ki-13)); token is single-use because it is cleared on success |

## Errors and limits

See the table in [error handling](../infrastructure/error-handling.md#error-sources-and-the-status-they-produce). Rate limiting does not exist on any auth route.

## Open items

- Enforce e-mail verification or document that it is advisory ([KI-12](../audit/known-issues.md#ki-12)).
- Return the same response for known/unknown e-mails on login and forgot-password ([KI-11](../audit/known-issues.md#ki-11)).
- Apply the registration password rule to change/reset and revoke the stored refresh token on both ([KI-13](../audit/known-issues.md#ki-13)).
- Add rate limiting ([KI-04](../audit/known-issues.md#ki-04)), `sameSite`/`maxAge` on cookies ([KI-28](../audit/known-issues.md#ki-28)).
- Decide on multi-device sessions ([KI-14](../audit/known-issues.md#ki-14)).
