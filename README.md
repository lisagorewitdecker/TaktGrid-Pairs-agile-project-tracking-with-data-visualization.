# TaktGrid

Pairs agile project tracking with data visualization.

TaktGrid is an enterprise resource hub built with the MEAN stack. It brings project management, analytics and key performance indicators (KPIs), and a Kanban board together in one application.

## Repository Structure

The repository contains two npm workspaces, `backend/` (Express + MongoDB API) and `frontend/` (Angular SSR app), plus a root `package.json` that installs and runs both together.

```text
repository root/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── tests/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── .env.example
│   ├── jest.config.ts
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/
│   │   │   ├── guards/
│   │   │   ├── interceptors/
│   │   │   ├── services/
│   │   │   ├── auth/
│   │   │   ├── app.routes.ts
│   │   │   ├── app.config.server.ts
│   │   │   └── app.routes.server.ts
│   │   ├── app.component.ts
│   │   ├── app.config.ts
│   │   ├── main.ts
│   │   ├── main.server.ts
│   │   ├── server.ts
│   │   └── tests/
│   ├── angular.json
│   └── package.json
├── docker-compose.yml
└── README.md
```

The frontend keeps Angular components, auth pages, guards, interceptors, services, and the standalone route list in `frontend/src/app/`; application bootstrap and the root component live directly under `frontend/src/`. `frontend/src/app.config.ts` registers routes from `frontend/src/app/app.routes.ts`. The backend keeps API code and tests under `backend/src/`. Supporting lockfiles, TypeScript settings, styles, assets, and SSR test files remain alongside their respective workspaces.

## Development

### Quick start (one command)

Requires Node.js 24.15 or newer (Node 24 LTS is used by CI and the Docker images). From the repository root:

```bash
npm install   # installs backend and frontend dependencies
npm run dev   # starts the API (port 5000 by default; automatically chooses a free port if busy) and Angular on http://localhost:4200
```

The API port comes from the `PORT` environment variable, then `backend/.env`, then defaults to `5000`; if that port is occupied, the dev launcher finds a free port and configures Angular's API proxy automatically. If `MONGODB_URI` is not set (environment or `backend/.env`), `npm run dev` starts a local MongoDB automatically (via `mongodb-memory-server`, data kept in `backend/.mongo-data`) and seeds demo accounts on first run: `lgorewit@gmail.com` / `Password123!` (Admin) and `prod@taktgrid.net` / `Password123!`. Press `Ctrl+C` to stop everything.

Other root scripts: `npm run build`, `npm test`, `npm run seed`, `npm run dev:backend`, `npm run dev:frontend`, `npm run mail` / `npm run mail:stop` (local Mailpit SMTP server). In `backend/`, `npm run dev`, `npm run seed` and `npm run start:local` use the same local MongoDB fallback; `npm start` is the production entry point and always requires `MONGODB_URI`.

### Credentials and local configuration

> These credentials and settings are for **local development only**. Change the demo passwords and set real secrets before deploying anywhere public, and never commit `backend/.env` or SMTP passwords.

#### Demo accounts

Created by the seed script (`backend/src/scripts/seed.ts`) on the first `npm run dev`, or any time with `npm run seed` (which **deletes all users and projects** and recreates the demo data):

| Role        | Name                 | Email (username)     | Password       | Permissions                                      |
|-------------|----------------------|----------------------|----------------|--------------------------------------------------|
| Admin       | lgorewit             | `lgorewit@gmail.com` | `Password123!` | View, create, change status and delete projects  |
| Contributor | Dev Team Contributor | `prod@taktgrid.net`  | `Password123!` | View, create and change project status (no delete) |

The seed also creates 8 sample projects across the `Planning`, `Active`, `On-Hold` and `Completed` states. Accounts created through the **Sign up** page get the `Contributor` role.

Email addresses are normalized to lowercase, so `prod@TaktGrid.net` also works. Existing databases are not automatically reseeded or migrated: a previously seeded contributor continues to use `prod@taktgrid.io` or its existing email until updated. Reseeding creates the new account but deletes all existing users and projects.

Password rules (sign-up and password reset): at least 8 characters with an uppercase letter, a lowercase letter, a digit and a special character from `@$!%*?&#^`.

#### Local URLs and ports

| Service                  | URL / address                              | Notes                                                       |
|--------------------------|--------------------------------------------|-------------------------------------------------------------|
| Web app (Angular)        | http://localhost:4200                      | Pages: `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/projects`, `/analytics` |
| Backend API              | http://localhost:5000/api by default       | The dev launcher logs the actual URL if it selects a fallback port; proxied from the web app at http://localhost:4200/api |
| API docs (Swagger UI)    | http://localhost:5000/api/docs by default  | Served from `backend/src/docs/swagger.yaml`; use the selected fallback port if applicable |
| Local MongoDB            | `mongodb://127.0.0.1:27018/taktgrid`       | Started by `npm run dev` when `MONGODB_URI` is unset; data in `backend/.mongo-data`; port configurable with `LOCAL_MONGO_PORT` |
| Mailpit SMTP             | `localhost:1025`                           | Started with `npm run mail` (needs Docker running)           |
| Mailpit inbox            | http://localhost:8025                      | Read password-reset emails here                              |

API endpoints: `POST /api/auth/signup` (alias `/register`), `/login`, `/refresh`, `/forgot-password`, `/reset-password`, `/logout`; `GET/POST /api/projects`, `PATCH /api/projects/:id/status`, `DELETE /api/projects/:id` (Admin only); `GET /api/analytics`; `GET /api/activity/stream` (live events). Project, analytics and activity routes need a `Bearer` access token from `/api/auth/login`.

#### SMTP settings (password-reset email)

For local development, Mailpit catches every message instead of delivering it. Mailpit does not require SMTP authentication in this configuration, so leave `SMTP_USER` and `SMTP_PASS` empty. The demo account password is for application login, not SMTP. To use Mailpit, configure `backend/.env` as follows:

```dotenv
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_SECURE=false
SMTP_REQUIRE_TLS=false
SMTP_USER=
SMTP_PASS=
MAIL_FROM=TaktGrid <lgorewit@gmail.com>
```

To test a reset: run `npm run mail`, open http://localhost:4200/forgot-password, enter `lgorewit@gmail.com` (or `prod@taktgrid.net`), then open the email "Reset your TaktGrid password" at http://localhost:8025 and follow its link. Reset links are valid for **1 hour** and can be used once. If SMTP is not configured, the backend prints the reset link in its log instead (development only).

To deliver to real inboxes with GoDaddy Professional Email or legacy SMTP, use these settings in the environment or `backend/.env`:

```dotenv
SMTP_HOST=smtpout.secureserver.net
SMTP_PORT=587
SMTP_SECURE=false
SMTP_REQUIRE_TLS=true
SMTP_USER=prod@taktgrid.net
MAIL_FROM=prod@taktgrid.net
```

Supply `SMTP_PASS` through local environment configuration or your deployment's secret manager; never commit it. Use the mailbox password and an authorized sender. `SMTP_SECURE=false` starts an unencrypted connection that is upgraded with mandatory STARTTLS; it does not disable TLS. Restart the backend after changing settings. Docker Compose defaults to Mailpit; pass these variables and the secret into the Compose environment to use GoDaddy SMTP instead.

#### Environment variables (`backend/.env`)

| Variable             | Default                                   | Purpose                                                                 |
|----------------------|-------------------------------------------|-------------------------------------------------------------------------|
| `MONGODB_URI`        | unset (local MongoDB is started)          | MongoDB connection string; required by `npm start` and in production    |
| `PORT`               | `5000`                                    | API port                                                                |
| `FRONTEND_ORIGIN`    | `http://localhost:4200`                   | Allowed CORS origin and base URL for emailed reset links                |
| `JWT_ACCESS_SECRET`  | built-in development value                | Signs access tokens (valid 15 minutes); set a strong value outside dev  |
| `JWT_REFRESH_SECRET` | built-in development value                | Signs refresh tokens (valid 7 days, stored in an httpOnly cookie)        |
| `SMTP_HOST`          | unset                                     | SMTP server; email is disabled when empty                               |
| `SMTP_PORT`          | `587`                                     | SMTP port                                                               |
| `SMTP_SECURE`        | `true` on port 465, otherwise `false`     | Use TLS from the start of the connection                                |
| `SMTP_REQUIRE_TLS`   | `false`                                   | Require STARTTLS before sending email                                   |
| `SMTP_USER` / `SMTP_PASS` | unset                                | SMTP login, if the provider requires one                                |
| `MAIL_FROM`          | `SMTP_USER`                               | Sender shown on emails                                                  |
| `NODE_ENV`           | unset                                     | `production` requires MongoDB and strong JWT secrets, and marks cookies `secure` |
| `LOCAL_MONGO_PORT`   | `27018`                                   | Port for the automatically started local MongoDB                        |

#### Deploying the API on Netlify

The repository includes a Netlify Function at `netlify/functions/api.ts`. Netlify rewrites `/api/*` requests to that function, which runs the existing Express routes; no separate server process or public API subdomain is needed. The frontend and API are then served from the same site origin.

In Netlify, set these variables with the **Functions** scope enabled:

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string, including the database name; required for API requests |
| `JWT_ACCESS_SECRET` | Unique random signing secret, at least 32 characters |
| `JWT_REFRESH_SECRET` | A different unique random signing secret, at least 32 characters |
| `FRONTEND_ORIGIN` | The deployed site origin, such as `https://taktgrid.net` |
| `NODE_ENV` | Set to `production` for Functions only |

To send password-reset emails, also set the `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_REQUIRE_TLS`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM` variables. Keep `SMTP_PASS` and the database URI in Netlify's environment settings, never in the repository. Do not set `NODE_ENV=production` for the build scope because that can cause npm to omit build dependencies. Generate both JWT secrets separately with `openssl rand -base64 32`.

Changed environment variables only reach the function after a new deploy. Trigger a production deploy after adding or editing any of them.

Put the database name in `MONGODB_URI` between the host and the `?`, for example `mongodb+srv://<user>:<password>@<cluster-host>/taktgrid?retryWrites=true&w=majority`. The connection string Atlas provides has no database name, and without one the data is stored in a database called `test`. URL-encode special characters in the password.

Netlify Functions use dynamic outbound IP addresses. Configure the Atlas network access list to allow connections from the function environment (commonly `0.0.0.0/0`), and protect the database with a dedicated user and a strong password; use static outbound IPs if your plan supports them and you need a narrower allowlist.

The function returns `503` for every `/api/*` request until its configuration is valid. The message shows which check failed:

| `503` message | Cause | Where to look |
|---|---|---|
| "The API is temporarily unavailable. Please try again later." | `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` is missing, shorter than 32 characters, a default value, or the same as the other secret | The `api` function log gives the reason after `Netlify Function configuration error:` |
| "The API database is unavailable. Please try again later." | `MONGODB_URI` is missing, or the database cannot be reached | No log line means the variable is missing or lacks the Functions scope; `Netlify Function could not connect to MongoDB:` means Atlas network access, credentials, or cluster state |

The JWT secrets are checked first, so the database message appears only once both secrets are valid.

Generate JWT secrets with `openssl rand -base64 32`. Docker Compose requires `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` to be set and uses its `mailpit` service for SMTP by default.

#### Troubleshooting

- **"Another local MongoDB (PID …) is already using …/.mongo-data"**: TaktGrid is already running in another terminal or IDE run. Use that copy at http://localhost:4200, or stop it with `Ctrl+C` there (or the `kill <PID>` command shown) and start again.
- **`npm run mail` fails**: start Docker Desktop first.
- **API calls reach the wrong server**: `npm run dev` automatically selects a free backend port and configures the Angular proxy. It uses `PORT` from the environment, then `backend/.env`, then `5000`; the selected API URL is printed at startup. For a manually started frontend, set `TAKTGRID_API_PORT` to the backend port (defaults to `5000`).
- **Reset email never arrives**: check that Mailpit is running (http://localhost:8025 opens) and that `SMTP_HOST`/`SMTP_PORT` in `backend/.env` match it; the backend log shows SMTP errors.

### Manual setup

Install frontend dependencies and start the Angular application:

```bash
npm --prefix frontend install
npm --prefix frontend start
```

In a separate terminal, install backend dependencies, copy the safe environment template, edit `backend/.env` with local settings, and start the API:

```bash
npm --prefix backend install
cp backend/.env.example backend/.env
openssl rand -base64 32
openssl rand -base64 32
npm --prefix backend run build
npm --prefix backend start
```

Set the two generated values as distinct `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values in `backend/.env`. Do not commit this local file.

The API listens on port `5000` by default and requires MongoDB. Angular proxies `/api` requests to `http://127.0.0.1:5000` through `frontend/proxy.conf.cjs`; set `TAKTGRID_API_PORT` to match a manually started backend on another port. The root `npm run dev` launcher checks the configured API port, falls back to a free port when needed, and supplies that port to the proxy automatically. This proxy is for local development only. The SSR server accepts `localhost` and `127.0.0.1` by default; configure trusted production hostnames in `frontend/angular.json`. The compose file is present but is not documented as a runnable deployment configuration because its referenced container setup is incomplete.

### Legacy identifiers

The browser storage keys `flowmatrix_token` and `flowmatrix_user` retain their old names so existing sessions remain usable. Previously seeded contributor accounts may still use `dev@flowmatrix.io`, as described above.

### Password reset email

Configure the GoDaddy SMTP settings above and supply `SMTP_PASS` securely to send password reset links. `SMTP_SECURE` defaults to `true` on port `465` and `false` otherwise; `MAIL_FROM` defaults to `SMTP_USER`. Set `FRONTEND_ORIGIN` to the public frontend origin so emailed links return to the correct app.

For local development, run `npm run mail` from the repository root to start [Mailpit](https://mailpit.axllent.org/) in Docker (SMTP on `localhost:1025`, inbox at http://localhost:8025) and use the Mailpit settings above in `backend/.env`. Mailpit captures every email instead of delivering it, so reset links are opened from its inbox. In Docker Compose the backend uses the `mailpit` service by default.

When SMTP is not configured in local development, the API logs a warning and the reset link instead of sending email. In production, a reset request still returns the usual success message when SMTP is missing or delivery fails, so that the response does not reveal whether an account exists. No email is sent, the reset token is cleared, and the reason is logged after `Password reset email delivery failed:` (in the `api` function log on Netlify).

## Build and Tests

- `npm --prefix frontend run build` builds the Angular browser and SSR bundles.
- Angular's persistent build cache is disabled to avoid sharing a native cache across Git worktrees.
- `npm --prefix frontend test` runs Angular component and HTTP service tests.
- `npm --prefix frontend run test:ssr` checks SSR host validation after a frontend build.
- `npm --prefix backend run build` compiles the API into `backend/dist`.
- `npm --prefix backend test` runs the Jest API, model, route, server, and in-memory MongoDB integration tests.

## System Architecture

```mermaid
flowchart TD
    subgraph Client ["Frontend (Angular 19 Standalone)"]
        UI[Tailwind & Accessible UI Components]
        Signals[Angular Signals State Store]
        Interceptors[JWT & Error Interceptors]
        UI --> Signals
        Signals --> Interceptors
    end

    subgraph Gateway ["Reverse Proxy Gateway"]
        Nginx[Nginx HTTP/2 Proxy]
    end

    subgraph API ["Backend (Node.js & Express)"]
        AuthMid[Auth & RBAC Middleware]
        ProjCtrl[Project Controller]
        AnalytCtrl[Faceted Analytics Controller]
        AuthCtrl[Auth Controller]

        
        AuthMid --> ProjCtrl
        AuthMid --> AnalytCtrl
        AuthMid --> AuthCtrl
    end

    subgraph Storage ["Persistence Layer"]
        Mongo[(MongoDB 7.0 Multi-Index Engine)]
    end

    Interceptors -->|JWT API Calls| Nginx
    Nginx -->|Reverse Proxy :5000| AuthMid
    ProjCtrl -->|CRUD Operations| Mongo
    AnalytCtrl -->|$facet Aggregations| Mongo
    AuthCtrl -->|Bcrypt & Refresh Tokens| Mongo
```
