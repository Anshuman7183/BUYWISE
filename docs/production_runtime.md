# BUYWISE production runtime

Deployment is not implemented in this milestone. Use a supported current Node.js LTS release and npm, install dependencies in the repository, then build shared, backend, and frontend with `npm run build`.

The backend starts from compiled output with `npm run start:backend`; the frontend preview uses `npm run preview:frontend`. Configure backend values in `backend/.env` (or explicit process environment) and frontend build values in `frontend/.env`. Explicit process values take precedence over backend values, then the root fallback, then defaults.

Production must not select mock product, requirement, explanation, advisor, or embedding providers unless `ALLOW_MOCK_PROVIDERS_IN_PRODUCTION=true` is set for a controlled smoke environment. Live provider credentials remain server-only.

`/health` confirms the process can answer HTTP requests without touching external providers. `/ready` confirms runtime initialization only; it does not make live provider calls. Configure `CORS_ALLOWED_ORIGINS` as comma-separated origins, `REQUEST_BODY_LIMIT` conservatively, and `TRUST_PROXY` only for a known proxy deployment.

The backend handles SIGINT and SIGTERM by closing its HTTP listener before exit. Redis and external provider calls are optional and are not started by health/readiness checks.

Milestone 15A is acceptance-complete: all seven browser scenarios passed with zero unexpected application external requests. `TD-E2E-WIN-001` remains: Windows npm/cmd development-server descendants can prevent the custom E2E harness from terminating cleanly after assertions. This is tooling debt; deployment is still out of scope.

Provider-neutral release packaging is available through `Dockerfile.backend`, `Dockerfile.frontend`, and `compose.release.yml`. Run `npm run verify:release` for deterministic artifact checks and `node scripts/release-smoke.mjs` against a local release backend. Docker images contain no `.env` files; the backend image bundles `backend/knowledge`, while the frontend receives only the public `VITE_BACKEND_URL` build value.
