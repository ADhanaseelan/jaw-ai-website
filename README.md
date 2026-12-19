# Factory Live — web console

Responsive companion website for the Nithil Innovations Jaw AI Android app.
The website and Android application use **one live FastAPI backend and one
plant registry**. No demo data, default credentials, separate database or
simulated camera is included in the running website.

## Features

- Desktop navigation sidebar; mobile browser bottom navigation matching the app.
- Live dashboard, machine operating status, production/runtime history and alerts.
- Client plant directory, search, district/machine-type filters (closed by
  default), GPS map, saved plant locations and optional device geolocation.
- Plant → machine → machine camera; camera streams are authenticated and
  scoped to the selected machine, never to a generic plant-wide fallback.
- Reports by plant, machine type or custom plant/machine selection; date range,
  PDF download and browser file sharing (where supported). Filters collapsed
  by default.
- Admin-only plant and machine registration, source selection (direct PLC/AI
  or existing factory API), per-machine gateway key rotation and copy.
- Admin-only user creation, administrator/operator roles, assignment to a
  single registered plant, account enable/disable, account search and filters.
- Operator accounts read only their assigned plant. Access is enforced by
  the shared server, not just hidden navigation.
- Light/dark theme; authentication token held only in memory.

## Prerequisites

Node.js 22.12+ or 24 LTS, npm, Git, and the **multi-plant** backend in the
[Android repository](https://github.com/ADhanaseelan/jaw-ai-app/tree/feature/admin-demo-standalone-20261218).
Use the live service described in
[backend/deploy/LIVE-README.md](https://github.com/ADhanaseelan/jaw-ai-app/blob/feature/admin-demo-standalone-20261218/backend/deploy/LIVE-README.md)
(`backend/live_app.py`, port 8001). The older single-machine API on port 8000
is not compatible. Use the actual backend admin account created upon deployment.

## Run on Windows

```cmd
cd /d "E:\Downloads"
git clone https://github.com/ADhanaseelan/jaw-ai-website.git
cd jaw-ai-website
npm ci
npm run dev
```

Open **http://127.0.0.1:5173**. With no environment variable, the local Vite
server proxies API and WebSocket calls to `http://127.0.0.1:8001`, so run
the backend locally first. Do not expose the Vite development server publicly.

To use an existing EC2 live HTTPS server instead, stop Vite, create
`.env.local` (see `.env.example`), substitute the **actual** HTTPS origin,
and restart Vite:

```cmd
echo VITE_API_URL=https://YOUR-REAL-LIVE-DOMAIN>.env.local
npm run dev
```

The backend's `LIVE_CORS_ORIGINS` must explicitly include
`http://127.0.0.1:5173` for development and the actual website's
HTTPS origin for production; keep existing Android origins as well. The
server checks WebSocket Origin too. Do not use wildcard access. Do not put
passwords or gateway keys in Vite environment variables, which are public in
the compiled client.

## Temporary login-free UI preview

For the current UI review, the website opens directly to the dashboard by
default (including the compiled build). This is **not** an authenticated
account. No backend credentials are fabricated, no real data is fetched,
and saving plants, machines, user accounts or historical reports requires
sign-in. All navigation and management forms remain available to inspect.
Click **Sign in** in the preview notice to connect with a real account.

To restore the login screen on startup, add `VITE_UI_PREVIEW=false` to
`.env.local` and restart Vite or rebuild. For production/live operation
always use this setting. This does not change server-side authentication.

## Production hosting

```sh
npm ci
npm test
# Set VITE_UI_PREVIEW=false in .env.local before building for live use.
npm run build
```

Deploy `dist/` to an HTTPS web server. If `VITE_API_URL` is set, the build
uses that HTTPS API origin. If it is unset, the build uses the website's own
origin, allowing an HTTPS reverse proxy in front of the same live backend.
Example Caddy site block for a hostname you own (replace the placeholder
hostname and directory; preserve existing sites):

```caddyfile
factory.your-domain.example {
    @backend path /api/* /ws/* /health
    handle @backend {
        reverse_proxy 127.0.0.1:8001
    }
    handle {
        root * /var/www/factory-live
        file_server
    }
}
```

The backend still requires `LIVE_CORS_ORIGINS` with the website origin.
Use valid HTTPS, keep backend port 8001 private, and follow the existing
EC2 deployment guide. No server deployment, credentials, DNS or database
migration is included in this repository. The website does not generate
telemetry; plant PCs need the configured live gateway and actual data sources.

## Tests

`npm test` tests plant selection/camera scoping, filters, map math/location
parsing, report filtering and PDF construction, role-based navigation and
secure API origin handling. Test fixtures are used only by the tests.

`scripts/live-smoke.mjs` is an optional local integration check against a
**disposable isolated** live backend on 8001. It creates plant and user
records, registers both machine source modes, saves a location, rotates a
gateway credential, checks reports, permissions and WebSocket snapshots,
and disables a test account. Never run it against production. Set
`SMOKE_ISOLATED_DB=yes`, `SMOKE_ADMIN_USER` and `SMOKE_ADMIN_PASSWORD`
in the local shell to run `node scripts/live-smoke.mjs`.

## Browser differences from the APK

- PDF downloads use the browser. File sharing requires browser/OS Web Share
  API support; otherwise download then share the PDF manually.
- Location needs the browser's permission and HTTPS (or loopback in local
  testing). Business pins are stored by the server; short map links may need
  to be opened in Maps and expanded before pasting. Map/address providers
  require internet and may impose their own quotas and CORS limits.
- Both web and app sign in to the same server, but sessions are separate.
  Refreshing a web tab requires signing in again.
- Monitoring is read-only with respect to production equipment. There are
  no PLC control/write commands.
