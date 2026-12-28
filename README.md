# Jaw AI — Responsive Admin Website

Production-oriented browser companion for the existing Jaw AI Admin Android application, built with Preact and Vite.

**Source repository:** [Jaw AI Android application](https://github.com/ADhanaseelan/jaw-ai-app), Admin Portal source. The website shares the production FastAPI backend; it does **not** use a separate database, seeded users or fake production telemetry. The Android repository has not been modified by this website rollout.

## Screens and functionality

- Secure account sign-in and sign-out; authorization is enforced by FastAPI.
- Responsive overview with plant and machine KPIs, status, history, alerts and charts.
- Plant directory with search, filters, GPS map and machine drill-down.
- Machine details and authenticated plant/machine-specific camera streaming.
- Admin plant registration, machine registration and gateway-key rotation.
- Admin account creation, plant assignment and active/inactive controls.
- Plant/machine/custom reports, historical date range, PDF export and browser sharing.
- Alerts, account profile, role information and persistent light/dark appearance.

**Role model:** `admin` may manage plants, machines and users; `operator` is restricted to its assigned plant by backend authorization. No PLC or equipment-write operations are exposed.

## Required production services

- Backend: `https://13.204.243.60` (current IP-based HTTPS endpoint).
- API: `/api/auth/login`, `/api/admin/*`, `/api/reports`.
- WebSockets: `/ws/app`, `/ws/camera/{plantId}/{machineId}`.
- Backend storage: existing DynamoDB and S3; no credential or DB migration.

**Important:** Successful HTTPS `/health` alone does not prove browser login and WebSocket access. For a website hosted on a separate domain, explicitly add its **exact HTTPS origin** to the backend `LIVE_CORS_ORIGINS` (and retain existing Android origins), restart the backend, and verify browser login, `/ws/app` and camera access. The backend also validates WebSocket `Origin`. Never set wildcard origins.

## Local development

Node.js 22+ or 24 LTS:

```sh
npm ci
npm test
npm run dev
```

Local Vite at `http://127.0.0.1:5173` proxies API and WebSocket paths to `127.0.0.1:8001` when `VITE_API_URL` is unset. To test against production from a local browser, create ignored `.env.local`:

```dotenv
VITE_API_URL=https://13.204.243.60
```

The backend must allow `http://127.0.0.1:5173` as an explicit origin for that development configuration.

**Plant logos and other signed media:** the backend returns same-origin relative URLs
such as `/api/media/plant/{plantId}/logo?exp=...&sig=...`. The local Vite
proxy now forwards those requests to the `VITE_API_URL` backend, rather than
always targeting `127.0.0.1:8001`. Restart Vite after updating `.env.local`.
The Vite development proxy can tolerate a private-IP HTTPS certificate, but
**a production browser still requires trusted HTTPS for direct API/WebSocket
access**. Never use `curl -k` as evidence that a browser TLS connection works.
If a signed image returns 403, refresh the dashboard to obtain a fresh signed
URL before checking S3 permissions or the media signing secret.

## Production build

```sh
npm ci
npm test
npm run build
```

`.env.production` currently targets `https://13.204.243.60`. To host behind a **same-origin** reverse proxy, override `VITE_API_URL` to an empty string at build time and route `/api/*` and `/ws/*` to the FastAPI backend. This avoids cross-origin requirements and is the preferred deployment architecture.

Deploy only `dist/` to an HTTPS website. **GitHub repository push is not the same as web hosting.** No web domain, DNS record, hosting service or TLS certificate for the website was supplied; this repository does not change EC2/Nginx or DNS.

Example Nginx routing for a **separate** web hostname (adapt TLS certificates and add HTTPS/HTTP redirect):

```nginx
server {
    listen 443 ssl;
    server_name admin.example.com;
    # Configure real certificate and private key for admin.example.com.
    root /var/www/jaw-ai-website;
    index index.html;
    location /api/ { proxy_pass http://127.0.0.1:8001; proxy_set_header Host $host; }
    location /ws/ {
        proxy_pass http://127.0.0.1:8001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 75s;
    }
    location / { try_files $uri $uri/ /index.html; }
}
```

Do not modify the existing production Nginx site blindly; verify coexistence and certificate issuance first.

## Security and operational details

- Real login is mandatory. The former unauthenticated UI-preview entrypoint has been removed.
- Tokens are kept in memory only and discarded on logout, expiration or tab reload.
- Store no passwords, token values, machine ingest keys, AWS keys or other secrets in `VITE_*` variables.
- A gateway key is displayed after creation/rotation only for immediate secure transfer.
- Telemetry and camera require the factory-side gateway to send genuine data; UI code cannot synthesize live readings.
- Browser PDF download/share follows browser security policies; GPS permission requires a secure context.
- Cache-sensitive screens and real-time connectivity need browser-device verification.

## Verification

`npm test` tests configuration and domain logic. The CI workflow builds on Node 22. For release acceptance, manually verify authenticated login, role permissions, every registration/edit action present in this codebase, real WebSocket and camera traffic, PDF exports, and mobile/desktop viewport widths 320, 375, 390, 480, 768, 1024, 1280, 1440 and 1920 pixels.

## Branches

- `backup/pre-admin-web-refresh-20261228` — untouched original website snapshot.
- `feature/admin-web-portal` — website modernization branch.
- `main` — publish target after tests and review.

The Android application repository is not altered.
