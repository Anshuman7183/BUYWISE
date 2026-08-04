# Render staging validation

The Render staging Blueprint now has exactly two services in the Staging environment. Validation completed on 4 August 2026 using the deterministic mock configuration:

- `buywise-api-staging`: Docker web service, Singapore region, free plan, `/ready` health check.
- `buywise-web-staging`: static site built from `frontend/dist`.

Both services use deterministic mocks, lexical retrieval, no Redis, and no credentials. The Blueprint copies each service's platform-provided `RENDER_EXTERNAL_URL` through a cross-service `fromService.envVarKey` reference: the frontend receives the backend's public HTTPS URL at build time, while backend `CORS_ALLOWED_ORIGINS` receives the frontend's public HTTPS origin. Render's private `host` and `hostport` values are not suitable for browser traffic, and no generated hostname is committed to the repository.

The backend image initially exposed a packaging defect: shared production dependencies were copied outside the `@buywise/contracts` package boundary. The corrected image packages those dependencies with the contracts module, starts successfully, and passes `/health`, `/ready`, and `/version`. The full deterministic release smoke also passes against staging. The frontend remains live and unchanged.

## Authorized deployment flow

1. Review the local Blueprint and release verification output.
2. Commit and push only after explicit approval.
3. Create a Render Blueprint from the repository and select `render.yaml`.
4. Review the two proposed staging services and confirm no secret is requested.
5. Create the Blueprint and wait for backend readiness.
6. Verify `/health`, `/ready`, and `/version`.
7. Load the static frontend and confirm its build received the backend service URL.
8. Confirm backend CORS received the frontend service URL.
9. Run `BUYWISE_BACKEND_URL=<staging-api-url> BUYWISE_FRONTEND_URL=<staging-web-url> node scripts/release-smoke.mjs`.
10. Exercise recommendation, comparison, advisor, and citations, then inspect logs for safe errors only.

Do not commit staging URLs as application defaults. Free-tier backends may cold-start, and the server filesystem is not persistent. Suspend or delete both services from the Render dashboard when no longer needed. Rollback means selecting the prior known-good deployment/artifact. Promotion to paid infrastructure and switching to live providers require a separate review of secrets, CORS, budgets, and persistence.

Staging is not production. Live providers remain disabled, no credentials are configured, and free-tier cold starts are expected. No production deployment has been performed.
