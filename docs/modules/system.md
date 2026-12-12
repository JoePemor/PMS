# `system` — root and healthcheck

`/api/v1/testmailer` is intentionally **not documented** (excluded by request).

### `GET /`

Defined inline in `src/app.js`. No middleware beyond the global stack. Returns `200` plain text `hello express` (not JSON).

### `GET /api/v1/healthcheck/`

| | |
| --- | --- |
| Source | `routes/healthcheck.routes.js` → `controller/healthcheck.controller.js` (`healthChecker`, wrapped in `asyncHandler`) |
| Auth | none |
| Middleware | none |
| Success | `200` `{ "statusCode": 200, "data": { "message": "server still up and running" }, "message": "success", "success": true }` |
| Errors | none expected |
| Limitations | Does **not** check MongoDB, SMTP or disk, so it reports "up" when the database is down. The old commented-out implementation is left in the file |
