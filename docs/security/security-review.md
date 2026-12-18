# Security review

Static review of the source. **No dynamic testing, dependency audit or penetration test was performed**, and no audit results are claimed. Findings link to [Known issues](../audit/known-issues.md), which hold the evidence.

## Summary by area

| Area | Assessment | Main findings |
| --- | --- | --- |
| Password storage | Good: bcrypt cost 10 in a `pre('save')` hook | Weak policy on change/reset ([KI-13](../audit/known-issues.md#ki-13)) |
| Session tokens | Reasonable base: short-lived access JWT, hashed + rotated refresh token with compare-and-set | One session per user ([KI-14](../audit/known-issues.md#ki-14)); access tokens not revocable ([KI-15](../audit/known-issues.md#ki-15)); no `sameSite`/`maxAge` ([KI-28](../audit/known-issues.md#ki-28)) |
| One-time tokens | Good: 27 random bytes, stored hashed, 20-minute expiry, cleared on use | Expiry typed as String ([KI-30](../audit/known-issues.md#ki-30)); Host-derived link ([KI-29](../audit/known-issues.md#ki-29)) |
| Authentication abuse | **Weak**: no rate limiting or lockout | [KI-04](../audit/known-issues.md#ki-04), [KI-11](../audit/known-issues.md#ki-11) |
| Authorization (project RBAC) | Sound pattern (`roleBaseAccess` before handler; ids scoped by `project`) | Last-admin issues ([KI-07](../audit/known-issues.md#ki-07)), 401 vs 403 ([KI-32](../audit/known-issues.md#ki-32)) |
| Authorization (users) | **Still broken** for `POST /user/:userId`: a same-project check was added in revision 3 but it only covers the id in the URL, so the `$or` on e-mail/username can still reach any user | [KI-01](../audit/known-issues.md#ki-01) **Critical** |
| Input validation | Partial: strong allow-lists on tasks/notes; none on project update, member role, params | [KI-10](../audit/known-issues.md#ki-10), [KI-31](../audit/known-issues.md#ki-31) |
| File handling | **Weak**: public static root, client-trusted MIME, preserved extension, leaked paths | [KI-02](../audit/known-issues.md#ki-02), [KI-03](../audit/known-issues.md#ki-03), [KI-06](../audit/known-issues.md#ki-06), [KI-25](../audit/known-issues.md#ki-25) |
| Injection | No raw query strings, `$where` or string-built filters; request bodies are destructured field by field (no whole-body mass assignment). **Possible operator injection in `registerUser`:** `username` and `password` are not converted to strings by their validator chains (only `email` and `phoneNumber` use `.trim()`), so an object-valued JSON field such as `{"$regex": "^a"}` may pass `notEmpty/isLength` and reach `User.findOne({$or:[{username},…]})`. Impact is limited to a username-existence oracle (the same information the 409 already gives) and a 500 on create. *Needs verification (not executed); Mongoose `sanitizeFilter` is not enabled* | *Needs verification* |
| Transport / headers | `Secure` cookies; no `helmet`, no HSTS or security headers; single-origin CORS | [KI-27](../audit/known-issues.md#ki-27) |
| Error handling | Stack traces possible outside production | [KI-05](../audit/known-issues.md#ki-05) |
| Secrets / config | Secrets from env; no `.env.example`; sample credentials committed in a docs file | [KI-36](../audit/known-issues.md#ki-36) |
| Auditing / logging | None (console only) | — |

## Authorization matrix as implemented

Roles are per project. "—" = no role check (any authenticated user). Differences from the PRD are in the [PRD comparison](../audit/prd-comparison.md).

| Action | admin | project_admin | member | non-member |
| --- | --- | --- | --- | --- |
| Create project | ✔ (any user) | ✔ | ✔ | ✔ (becomes its admin) |
| List own projects | ✔ | ✔ | ✔ | ✔ (only their own) |
| View project / members / tasks / subtasks / notes / attachments | ✔ | ✔ | ✔ | 401 |
| Update/delete project, manage members | ✔ | 403 | 403 | 401 |
| Create/update/delete task | ✔ | ✔ | 403 | 401 |
| Change task status | assignee only | assignee only | assignee only | 401 |
| Create/delete subtask | ✔ | ✔ | 403 | 401 |
| Update subtask (completion only since rev. 2) | ✔ | ✔ | ✔ | 401 |
| Create note / delete note | ✔ | 403 | 403 | 401 |
| Update note | ✔ | ✔ | 403 | 401 |
| Upload/delete attachment | ✔ | ✔ | 403 | 401 |
| View / download attachment (API) | ✔ | ✔ | ✔ | 401 |
| **Fetch any file under `/images/…`** | ✔ | ✔ | ✔ | **✔ (no auth)** |
| **`POST /user/:userId`** — members of a shared project; **plus any user via the e-mail/username bypass** | ✔ | ✔ | ✔ | ✔ (any logged-in user, via bypass) |

Resource scoping is done correctly inside controllers: task, subtask, note and attachment queries always include the `project` (and parent) id from the URL after `roleBaseAccess` has verified membership of **that** project, so cross-project ID tampering (changing `:taskId` to a task of another project) fails with 404. That is a strength of the current design.

## Prioritised remediation

1. **Now:** [KI-01](../audit/known-issues.md#ki-01) restrict profile-by-id; [KI-02](../audit/known-issues.md#ki-02)/[KI-03](../audit/known-issues.md#ki-03) take uploads out of the static root and stop trusting client type/extension; [KI-04](../audit/known-issues.md#ki-04) add rate limits; [KI-05](../audit/known-issues.md#ki-05) add the error handler; [KI-06](../audit/known-issues.md#ki-06) remove path leakage.
2. **Soon:** [KI-07](../audit/known-issues.md#ki-07), [KI-08](../audit/known-issues.md#ki-08) (unique membership index), [KI-11](../audit/known-issues.md#ki-11), [KI-12](../audit/known-issues.md#ki-12), [KI-13](../audit/known-issues.md#ki-13), [KI-27](../audit/known-issues.md#ki-27), [KI-28](../audit/known-issues.md#ki-28), add `helmet`.
3. **Later:** session model, token revocation, central input validation, structured logging and audit trail, dependency scanning in CI.

## Not assessed

Dependency vulnerabilities (no install/audit run), infrastructure/hosting, TLS configuration, backups, secrets management outside the repository, denial-of-service testing, and runtime verification of the items marked *Needs verification*.
