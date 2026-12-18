# External integrations

## MongoDB

- `db/dbConnector.js`: `mongoose.connect(process.env.MONGO_URI)`, no options; failure logs and `process.exit(1)`.
- `index.js` overrides DNS servers to `8.8.8.8` / `8.8.4.4` before connecting (after the imports in revision 2). This is commonly done to make `mongodb+srv://` (SRV record) lookups work; the connection string type is not visible in the code, so that purpose is *unverified*. Side effect: the override applies to **all** Node DNS resolution, including SMTP host lookup.
- Multi-document **transactions** are used by `deleteProject` and `deleteTask` and require a replica set / Atlas cluster. On a standalone `mongod` those two endpoints fail ([KI-24](../audit/known-issues.md#ki-24)).
- No connection event handlers, retry, pool tuning or graceful shutdown.

## SMTP e-mail (`utils/mail.js`)

| Item | Detail |
| --- | --- |
| Libraries | `nodemailer` transport, `mailgen` templates (theme `default`, product name "project manager", placeholder product link) |
| Config | `MAILTRAP_SMTP_HOST`, `MAILTRAP_SMTP_PORT`, `MAILTRAP_SMTP_USERNAME`, `MAILTRAP_SMTP_PASSWORD` (names imply Mailtrap, a testing inbox; any SMTP server works) |
| Sender | `from` address is **hard-coded** in `utils/mail.js` (a personal mailbox) — not configurable |
| Templates | `emailVerificationMailgenContent(username, url)`, `forgetPasswordMailgenContent(username, url)` |
| Transport lifetime | A new transporter is created on every send; no pooling, no timeouts configured |
| Failure behaviour | `sendMail` returns `true` on success; on error logs to console and returns `undefined`. Callers (`registerUser`, `resendVerificationEmail`, `forgetPasswordRequest`) **ignore the result** and still answer success |
| Used by | register (verification link), resend verification, forgot password |

Links in e-mails:

- Verification: `${req.protocol}://${req.get("host")}/api/v1/auth/verify-email/<token>` — built from request headers, so it is wrong behind a TLS-terminating proxy without `trust proxy`, and Host-header controllable ([KI-29](../audit/known-issues.md#ki-29)). The link hits the **API** (`GET`), not a frontend page.
- Password reset: `${FORGET_PASSWORD_REDIRECT_URL}/<token>` — a **frontend** URL; the frontend must then `POST /api/v1/auth/reset-password/:resetToken`.

## Local file storage

- Uploads (attachments and avatars) are written by multer to `public/images/` relative to the process cwd and served statically ([KI-02](../audit/known-issues.md#ki-02)).
- The database stores an absolute-or-relative `storagePath` composed from `STORAGE_PATH`; delete and download use `path.resolve(storagePath)`. `STORAGE_PATH` must therefore match the process cwd or file operations break ([KI-26](../audit/known-issues.md#ki-26)).
- Local disk means: no horizontal scaling without shared storage, files vanish on ephemeral hosts, no backups, no virus scanning, no size quota per project.
- No cloud storage, CDN, or third-party API is integrated.
