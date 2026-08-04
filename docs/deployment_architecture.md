# BUYWISE deployment architecture

Milestone 17A provides provider-neutral release packaging. Render is the selected initial staging provider; production deployment remains out of scope.

```text
Browser -> static frontend (Nginx)
                    |
                    v
             Node backend API -> optional Redis / configured providers
                    |
                    +-> bundled BUYWISE knowledge corpus
```

The frontend is a static artifact. `VITE_BACKEND_URL` is a public build-time value and contains no credentials. Provider keys and optional Redis credentials are backend runtime environment values only. Mock providers are permitted only by the explicitly labelled local/CI smoke configuration.

## Build and local release stack

```text
npm ci
npm run verify:release
docker compose -f compose.release.yml build
docker compose -f compose.release.yml up -d
node scripts/release-smoke.mjs
docker compose -f compose.release.yml down --remove-orphans
```

The compose file publishes only localhost ports, has no source or `node_modules` mounts, and does not require Redis. The backend image is a non-root Node runtime containing compiled JavaScript, production dependencies, and `backend/knowledge`. The frontend image is an unprivileged Nginx static server with SPA fallback, immutable hashed-asset caching, and a no-cache index.

`/health` is a process liveness check; `/ready` confirms local initialization. Neither endpoint calls external providers. Graceful SIGINT/SIGTERM shutdown remains owned by the backend production entry point.

Nginx adds baseline `nosniff`, referrer, frame, and permissions headers. HSTS belongs at the production TLS edge and is intentionally absent from local HTTP packaging. CORS must be set to the real frontend origin in production.

Release smoke validates health, readiness, recommendation, comparison, and a cited knowledge-advisor response using local deterministic providers. It does not use browser automation or a process supervisor.

Rollback is provider-neutral: retain the previous image/artifact pair, stop the current compose stack, and start the prior pair with the same validated environment. Secrets are injected at runtime; `.env` files and credentials are excluded from image contexts.

Known follow-up debt remains `TD-SEC-001`, `TD-SEC-002`, and `TD-E2E-WIN-001`. Docker validation is local-only; no image is published and no cloud provider is configured.

Render is the selected initial staging provider: a Singapore Docker web service for the API and a Render Static Site for the frontend. The staging services are live for validation, use cross-service URL references, deterministic mocks, disabled automatic deploys, and no Redis. This is provider-specific staging, not a change to the provider-neutral architecture.

`TD-REL-001` is closed for staging release validation: the single local registry-dependent attempt remains unverified because of transient connectivity, but Render subsequently built the backend image, the initial runtime dependency-layout defect was corrected, and the replacement image passed startup, readiness, and full deterministic release smoke validation.
