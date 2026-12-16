# Security Policy

## Supported versions

Identity is an early-stage project. Security fixes are applied to the `main` branch; there are
no maintained release branches yet.

## Reporting a vulnerability

**Please do not open a public issue for security problems.**

Report vulnerabilities privately through GitHub's
[private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)
on the repository's **Security** tab, or email the maintainers at
`security@profileforge.dev`.

Include:

- A description of the issue and its impact.
- Steps to reproduce, including a proof of concept if possible.
- The affected commit, deployment mode (local, self-hosted, hosted) and configuration relevant to
  the issue (for example, OAuth or SQLite/PostgreSQL) — without secrets.
- Any suggested remediation.

We aim to acknowledge reports within **3 business days** and to provide a remediation timeline after
triage. Please give us reasonable time to fix and release before public disclosure.

## Scope

In scope:

- The API in `identity-be` (authentication, sessions, GitHub token handling, publishing).
- The web app in `identity-fe` (XSS through rendered Markdown, secret leakage, CSRF).
- The shared packages under `packages/`.

Out of scope:

- Vulnerabilities in third-party services (GitHub, hosting providers) — report those upstream.
- Denial of service through unrealistic resource exhaustion.
- Missing hardening headers on preview deployments with no sensitive data.
- Social engineering of maintainers.

## Security model (summary)

- Sessions are server-side; the browser receives an HttpOnly, SameSite cookie. In production the
  cookie is `Secure` and `TRUST_PROXY` enables correct `Secure` handling behind a proxy.
- GitHub OAuth tokens are encrypted at rest with AES-256-GCM. The encryption key derives from
  `TOKEN_ENCRYPTION_KEY`, falling back to `SESSION_SECRET`. Tokens are never returned by the API and
  are never stored in `localStorage`.
- The API requires a 32+ character `SESSION_SECRET` in production and refuses to start otherwise.
- The development demo login (`POST /api/auth/dev`) is disabled whenever `NODE_ENV=production`.
- Publishing requires an authenticated session and a connected GitHub account. Writes use the
  GitHub Contents API with the current SHA and fail with `409 GITHUB_CONFLICT` if the file changed
  since the preview. An existing README also requires explicit `confirmOverwrite: true`.
- Rendered Markdown is sanitized with DOMPurify on the client. Generated SVG text is escaped.
- CORS is restricted to `WEB_ORIGIN` and credentials are only allowed from that origin.

Operational expectations:

- Use HTTPS for both the web app and the API in production.
- Rotate `SESSION_SECRET` and `TOKEN_ENCRYPTION_KEY` if compromise is suspected. Rotating the token
  key invalidates stored GitHub tokens and forces users to reconnect.
- Restrict database access to the API; do not expose PostgreSQL publicly.
- Keep dependencies patched (`npm audit`).

## Contact

Maintainers: see the repository's `CODEOWNERS`/maintainer list. For conduct issues, follow
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md); for security, use the private channel above.
