# LekkaLoop security checklist

The list of vulnerabilities LekkaLoop must be immune to. Every change, and every new
feature (payments, uploads, voice assistant), is checked against the categories that
apply. The latest audit of the app against this list is in `docs/security/audit.md`.

Severity: 🔴 Critical · 🟠 High · 🟡 Medium

## 1. Hardcoded secrets and credential exposure — 🔴 Critical
- Hardcoded API keys.
- Exposed database passwords.
- Exposed OAuth client secrets.
- Committed .env files.
- Credentials remaining in Git history.
- Private keys included in frontend bundles.
- Sensitive information in build logs.
- Secrets exposed through error messages.
- Production credentials shared with development environments.
- Credentials accidentally included in AI conversations.
- Unrestricted third-party API keys.
- Failure to rotate compromised credentials.

Consequence: complete database compromise, unauthorised service usage and unexpected infrastructure bills.

## 2. Broken authentication — 🔴 Critical
- Trusting authentication status supplied by the frontend.
- Improper Google ID token verification.
- Missing token expiration validation.
- Incorrect token issuer or audience validation.
- Insecure OAuth redirect configuration.
- Missing OAuth anti-forgery protections.
- Insecure account linking.
- Authentication bypasses left over from development.
- Insecure password recovery mechanisms.
- Unlimited authentication attempts.
- Missing session expiration.
- Improper logout implementation.
- Account enumeration.
- Missing administrator MFA.

Use a maintained authentication library or managed provider for Google sign-in.

## 3. Broken authorisation — 🔴 Critical
- Broken Object Level Authorization (BOLA).
- Insecure Direct Object References (IDOR).
- Horizontal privilege escalation.
- Vertical privilege escalation.
- Frontend-only permission checks.
- Missing administrator permission checks.
- Unprotected backend functions.
- Unprotected API endpoints.
- Trusting user-supplied role information.
- Missing ownership verification.
- Excessive permissions.
- Former employees retaining access.
- Unrestricted account ownership transfers.
- Authorisation checks that fail open.

## 4. Multi-tenant data leakage — 🔴 Critical
The most important category for LekkaLoop: many independent businesses share one app and
database, and every business must stay isolated from every other.
- Missing business ownership restrictions.
- Cross-business database queries.
- Shared caches containing private information.
- Cross-business search results.
- Unrestricted Excel exports.
- Incorrect dashboard aggregation.
- Shared file storage permissions.
- Cross-business notification delivery.
- Incorrect real-time subscription permissions.
- Background jobs operating on the wrong business.
- Incorrectly assigned staff permissions.
- Data remaining visible after switching accounts.

## 5. Database security vulnerabilities — 🔴 Critical
- Missing Row Level Security where applicable.
- Overly permissive database policies.
- Publicly accessible private tables.
- Exposed database connection strings.
- Excessive database administrator privileges.
- Missing restrictions on database functions.
- Unrestricted database views.
- Missing foreign key constraints.
- Missing data integrity constraints.
- Unencrypted sensitive backups.
- Insecure database migrations.
- Production data used for development.
- Publicly accessible storage buckets.
- Missing backup procedures.
- Untested database restoration.

With Supabase, pay particular attention to RLS, database grants and privileged service credentials.

## 6. Injection vulnerabilities — 🔴 Critical to 🟠 High
SQL, NoSQL, command, code, template, LDAP, XPath, CSV (spreadsheet exports), header (HTTP and
email), log, and prompt injection (future AI features). Spreadsheet injection deserves
particular attention for CSV and Excel exports.

## 7. Cross-site scripting (XSS) — 🟠 High
- Stored XSS.
- Reflected XSS.
- DOM-based XSS.
- Unsafe HTML rendering.
- Unsanitised member notes.
- Unsafe rich-text editors.
- Unsafe Markdown rendering.
- Rendering untrusted AI-generated HTML.
- Unsafe third-party scripts.
- Missing or ineffective Content Security Policy.

## 8. Session and cookie vulnerabilities — 🔴 Critical to 🟠 High
- Session fixation.
- Session hijacking risks.
- Long-lived authentication tokens.
- Insecure token storage.
- Missing HttpOnly where applicable.
- Missing Secure cookie attributes.
- Improper SameSite configuration.
- Missing session revocation.
- Session persistence after logout.
- Authentication tokens in URLs.
- Incorrect cookie domain configuration.
- Missing session rotation.
- Sensitive operations without reauthentication.
- Sessions remaining valid after permission changes.

## 9. API security vulnerabilities — 🔴 Critical to 🟠 High
- Unauthenticated API routes.
- Missing request validation.
- Excessive data exposure.
- Mass assignment.
- Missing pagination limits.
- Unrestricted bulk operations.
- Missing request size restrictions.
- Missing rate limiting.
- Undocumented development endpoints.
- Deprecated API versions remaining accessible.
- Insecure third-party API consumption.
- Missing webhook authentication.
- Unrestricted internal APIs.
- Sensitive information returned unnecessarily.
- Inconsistent permissions between endpoints.
- Unsafe server-side URL fetching (SSRF).
- Insecure deserialisation.

In Next.js, every exported Server Action is a reachable backend endpoint and needs its own
authentication and authorisation checks.

## 10. Browser and HTTP security misconfigurations — 🟠 High to 🟡 Medium
- Cross-Site Request Forgery (CSRF).
- Overly permissive CORS.
- Clickjacking.
- Open redirects.
- Missing HTTPS enforcement.
- Missing HSTS where appropriate.
- Missing Content Security Policy.
- Missing content-type protections.
- Improper referrer policies.
- Mixed HTTP and HTTPS content.
- Unsafe cross-window communication.
- Sensitive pages cached by shared infrastructure.
- Personal information stored in browser history.

## 11. Vercel and deployment vulnerabilities — 🔴 Critical to 🟡 Medium
- Production secrets available to preview deployments.
- Publicly accessible staging environments.
- Unprotected historical deployments.
- Incorrect environment-variable configuration.
- Private credentials marked with public frontend prefixes.
- Debug mode enabled in production.
- Excessive deployment permissions.
- Untrusted pull requests accessing secrets.
- Exposed source maps containing sensitive information.
- Unrestricted serverless functions.
- Insecure scheduled jobs.
- Production and development sharing databases.
- Publicly visible error stack traces.
- Abandoned domain configurations.
- Missing infrastructure spending controls.

## 12. Business logic vulnerabilities — 🔴 Critical to 🟠 High
| Flaw | Consequence |
|---|---|
| Duplicate renewal processing | Multiple extensions for one payment |
| Incorrect expiry calculation | Membership expires incorrectly |
| Race conditions | Conflicting simultaneous updates |
| Unverified payment status | Unpaid membership activated |
| Client-controlled pricing | Incorrect charges |
| Missing transaction integrity | Payment recorded without renewal |
| Timezone inconsistency | Premature membership expiry |
| Incorrect trial enforcement | Unlimited free access |
| Missing subscription checks | Premium features available without payment |
| Unrestricted refunds | Financial discrepancies |
| Missing audit history | Changes cannot be traced |
| Duplicate scheduled tasks | Repeated reminders |
| Incorrect archived-member handling | Inaccurate revenue calculations |
| Month-end calculation errors | Incorrect subscription duration |

An owner tapping the renewal button twice on a slow connection must never create two payment records.

## 13. Payment gateway vulnerabilities — 🔴 Critical
Relevant when LekkaLoop starts collecting its own subscription payments.
- Trusting frontend payment confirmation.
- Missing payment signature verification.
- Unverified webhook events.
- Duplicate webhook processing.
- Missing transaction reconciliation.
- Incorrect currency validation.
- Incorrect amount validation.
- Payments assigned to the wrong business.
- Subscription access persisting after cancellation.
- Insecure refund processing.
- Incorrect handling of chargebacks.
- Missing idempotency.
- Storing unnecessary payment card information.
- Exposed payment gateway secrets.

## 14. File upload and storage vulnerabilities — 🔴 Critical to 🟠 High
Relevant for member photographs, invoices and spreadsheet imports.
- Unrestricted file uploads.
- Missing file content validation.
- Trusting filenames and extensions.
- Missing upload size limits.
- Unsafe document processing.
- Path traversal.
- Unrestricted file downloads.
- Public storage permissions.
- Predictable filenames combined with missing access controls.
- Permanent private download links.
- Excessive image dimensions.
- Unsafe compressed file extraction.
- Cross-business file access.
- Failure to delete temporary files.
- Malicious spreadsheet content.

## 15. Dependency and software supply-chain vulnerabilities — 🔴 Critical to 🟠 High
- AI-hallucinated package names.
- Installing malicious lookalike packages.
- Abandoned dependencies.
- Dependencies with known vulnerabilities.
- Vulnerable transitive dependencies.
- Unreviewed installation scripts.
- Missing lockfiles.
- Uncontrolled dependency versions.
- Compromised third-party libraries.
- Excessive CI/CD permissions.
- Untrusted GitHub Actions.
- Unsupported framework versions.
- Unreviewed automated updates.
- Insecure build pipelines.

## 16. Denial of service and financial abuse — 🟠 High
- Unlimited API requests.
- Unlimited account creation.
- Unrestricted database queries.
- Unlimited file storage.
- Unrestricted report generation.
- Missing request timeouts.
- Unbounded retry loops.
- Excessive background jobs.
- Unlimited email generation.
- Unlimited WhatsApp messaging.
- Unlimited AI token consumption.
- Missing per-business resource quotas.
- Missing infrastructure billing alerts.
- One customer consuming all shared resources.

## 17. Privacy and sensitive data exposure — 🔴 Critical to 🟡 Medium
Data held: names, phone numbers, email addresses, photographs, payment history, membership
records, attendance history, business revenue.
- Collecting unnecessary personal information.
- Logging sensitive customer data.
- Sending personal information to analytics providers unnecessarily.
- Exposing private information through notifications.
- Indefinite data retention.
- Incomplete account deletion.
- Unrestricted customer data exports.
- Sensitive information in support screenshots.
- Production customer records shared with AI tools.
- Unnecessary employee access.
- Personal information included in URLs.
- Missing data retention procedures.

## 18. Mobile and PWA security vulnerabilities — 🟠 High to 🟡 Medium
- Sensitive information cached by service workers.
- Customer data remaining after logout.
- Insecure offline storage.
- Previous account information appearing after account switching.
- Sensitive lock-screen notifications.
- Stale application versions remaining cached.
- Unsafe deep links.
- Excessive browser permissions.
- Unnecessary microphone or camera access.
- Offline changes synchronised under the wrong account.
- Duplicate transactions during reconnection.
- Private information accessible through browser history.

## 19. Logging, monitoring and recovery failures — 🟠 High
- Missing security event logging.
- Missing administrator action history.
- No monitoring of unusual access patterns.
- Missing failed login monitoring.
- No alerts for abnormal data exports.
- Credentials recorded in logs.
- Unrestricted log access.
- Missing database backups.
- Untested restoration procedures.
- Missing incident response plan.
- No credential rotation procedure.
- No deployment rollback procedure.
- Missing payment reconciliation.
- Failure to detect unexpected infrastructure costs.

When something goes wrong, be able to answer: What happened? Which customers were affected? How do I recover?

## 20. AI-specific vulnerabilities — 🔴 Critical to 🟠 High
Relevant when the multilingual voice assistant is introduced.
- Direct prompt injection.
- Indirect prompt injection.
- Excessive AI permissions.
- Unrestricted database access by the LLM.
- AI-generated commands executed without validation.
- Cross-business conversation memory.
- Sensitive information sent to model providers.
- Insecure conversation history storage.
- Unverified AI tool calls.
- Incorrect interpretation of spoken payment amounts.
- Ambiguous member identification.
- Unauthorised voice commands.
- Missing confirmation for financial operations.
- Excessive audio retention.
- Unrestricted microphone access.
- AI-generated content rendered unsafely.
- Unlimited inference costs.
- Incorrect regional language interpretation.

## 21. Practices associated with vibe coding
Development practices that introduce the vulnerabilities above.
- Accepting AI-generated code without reviewing it.
- Allowing AI to disable security controls to resolve errors.
- Allowing AI to weaken database permissions.
- Generating tests that only verify successful operations.
- Trusting AI-generated security assurances.
- Using outdated framework conventions.
- Implementing unnecessarily complex custom authentication.
- Generating custom cryptographic algorithms.
- Accidentally retaining temporary debugging code.
- Allowing coding agents unrestricted production access.
- Giving AI agents unnecessary terminal permissions.
- Sharing production credentials with coding agents.
- Following malicious instructions embedded in external project content.
- Making enormous changes without incremental commits.
- Accumulating inconsistent security implementations across files.
- Confusing successful compilation with security verification.
- Allowing documentation to become inconsistent with implementation.
