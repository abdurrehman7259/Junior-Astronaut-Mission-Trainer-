# Security report: Moon Base Cadets

_Written Sun 15 Nov 2026; updated 26 Nov 2026 to describe the current design. Sources: the team's audit notes and the commits listed below._

## 1. Summary
- **Stack:** a React 19 and Next.js app in JavaScript, with one pre-rendered page and one server route (`/api/donki`). It is hosted on **Vercel**, with security headers set in `vercel.json`. The only server code is that route, a proxy for NASA's DONKI API (`server/donki.js`).
- **Data:** the static NASA snapshots live in `public/data/`. The live banner calls `/api/donki` on our own site; that route fetches NASA's keyless DONKI API from the server, so players' browsers never contact NASA.
- **Not used:** accounts, a database, cookies, analytics and client secrets. Only `mbc.*` localStorage keys are stored.
- **Audit:** 0 Critical, 0 High, 3 Medium and 4 Low, plus one rate-limit "Needs decision". All of them are now fixed or removed along with the server.
- **Re-audit:** every item is PASS or N/A, with Critical 0, High 0, Medium 0 and Low 0. The Vercel change was then re-checked. It found 2 Low items in the new live fetch, and both are fixed: a failed feed now cancels the other request, and an invalid clock can no longer escape as an error.
- **Open findings: Critical 0, High 0, Medium 0, Low 0.**
- The audit below ran before the proxy was added (D-041, 18 Nov 2026). The proxy is covered in section 6.

## 2. Findings
Statuses are as recorded on 15 Nov, for the static-only version. F4, F6 and F8 are affected by the later proxy: see section 6.

| ID | Category | Severity | Issue | Status |
|---|---|---|---|---|
| F1 | Response size | Medium | Unbounded live body | Fixed: the browser live fetch reads at most 1 MiB and 1,000 records (`src/app/live.js`) |
| F2 | Redirects | Medium | Upstream fetch followed redirects | Fixed: `redirect: 'error'` in `src/app/live.js` and in every script fetch |
| F3 | Links | Medium | Data links were checked for https but not against a host allowlist | Fixed (`9c1bd10`): https on nasa.gov or noaa.gov only |
| F4 | Methods | Low | The function returned 405 for HEAD | Removed: there is no server function; static files only |
| F5 | Storage | Low | A loaded crew name could be 40 characters | Fixed (`f69b4d8`): the 12-character rule, else the default name |
| F6 | CSP | Low | Unused `api.nasa.gov` connection | Fixed: `connect-src 'self' https://ccmc.gsfc.nasa.gov` (exactly the live-banner host) |
| F7 | HSTS | Low | No explicit HSTS | Fixed: `Strict-Transport-Security: max-age=31536000` in `vercel.json` |
| F8 | Rate limiting | Needs decision | The public function had no per-IP limit | Removed: there is no endpoint of ours to abuse, and requests go to NASA directly |

## 3. Proof
- **Live fetch (`src/app/live.js`):**
  - It requests exactly two same-origin `/api/donki` URLs (FLR and CME), with nothing from the player in them.
  - It uses `credentials: 'omit'`, `redirect: 'error'` and `referrerPolicy: 'no-referrer'`, with a 3 s timeout, a 1 MiB / 1,000-record limit and schema validation. It never throws; any failure falls back to the archived snapshot.
  - When one feed fails, the other request is cancelled at once; an invalid clock resolves to the archived fallback instead of throwing.
  - Tests: `tests/ui/live.test.js` and `tests/security/redirects.test.js`.
- **Headers:** `vercel.json` applies the CSP, HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy and Cross-Origin-Opener-Policy to all routes. Tests: `tests/security/headers.test.js` and `tests/scripts/privacy.test.js` (both read `vercel.json`).
- **Links:** `tests/ui/link-allowlist.test.js` and `tests/security/links.test.js`.
- **Build output:** `tests/security/dist.test.js` checks for no source maps and no key-like strings.
- **CI:** runs the security proof suite on the built output.
- **Secrets:** gitleaks 8.30.1 scanned all commits and found no leaks. Both `npm audit` runs report 0 vulnerabilities.

## 4. Not applicable
Passwords, MFA, RLS/IDOR, JWT, SQL/NoSQL, CSRF, webhooks, open redirects and CORS don't apply. There is no auth, no database and no cookies. The one endpoint, `/api/donki`, is read-only (GET) and sends no CORS headers.

## 5. Manual follow-ups for Abdur Rehman Khan
- **Secrets to rotate:** none. There are no environment variables.
- **After deploy:** check the response headers in DevTools (docs/DEPLOY.md, check 2).
- **Before going public:** keep local archives and presentation files out of the repo (they are gitignored).

## 6. Remaining risks
- Resolved by D-041 (18 Nov 2026): the live banner now goes through our same-origin Next.js route `/api/donki` (`server/donki.js`). Players' browsers never contact `ccmc.gsfc.nasa.gov`; NASA sees only Vercel's server, with no player IP address, user agent, referrer or cookies. CSP is now `connect-src 'self'`.
- The proxy accepts only `type=FLR|CME` and a date window ending within 2 days of today and at most 8 days long, so very few distinct URLs exist; the CDN caches each for 15 minutes, which bounds NASA calls and function runs.
- The proxy has **no per-IP rate limit**. Strict input checks and CDN caching reduce the load on NASA, but they are not a rate limit.
- NASA's API is often slow. The game then shows the archived snapshot and labels it "archived".
