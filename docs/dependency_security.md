# Dependency security review

Audit date: 2026-08-04

## Scope and baseline

The root, backend, frontend, and shared package roots were reviewed with `npm audit --omit=dev`, `npm audit`, `npm outdated`, and `npm ls`. The recorded pre-remediation baseline was: root 2 high findings; backend 4 findings (3 high, 1 low); frontend 6 findings (5 high, 1 moderate); shared 0 findings.

Registry responses for `npm outdated` were not consistently available in the local environment, so version freshness is reported only where a compatible version was explicitly installed and verified by the lockfile.

Post-remediation successful production audits reported root 0 findings, backend 2 findings (1 high, 1 low), frontend 1 high finding, and shared 0 findings. The final registry endpoint was intermittent, so full-audit details are retained from the successful reports; remaining build/development advisories are tracked below.

## Changes applied

- Axios was pinned to `1.18.0` in backend and frontend. Frontend request validation, cancellation, and timeout behavior are unchanged.
- Frontend Vite was pinned to `8.0.16` and PostCSS to `8.5.23` as compatible build-tool updates.
- The unused root Axios, LangGraph checkpoint, and icon dependencies were removed. Playwright remains a root development dependency for the custom acceptance runner.
- `react-router-dom` was removed from frontend because no application source imports it; no route behavior changes.
- Deterministic mock products now use `imageUrl: null`, eliminating the fictional external image request while preserving the public product shape and local fallback UI.

## Exposure classification

- Axios in frontend API clients: `FRONTEND_BROWSER_BUNDLE`.
- Axios in backend SerpAPI/Ollama adapters: `BACKEND_RUNTIME_CONDITIONAL`; those adapters are optional and are not reached by deterministic mock mode.
- `form-data` reached through Axios: `BACKEND_RUNTIME_CONDITIONAL` where Node provider adapters are enabled; browser bundling exposure is reviewed separately and no direct browser upload path exists.
- Vite/PostCSS and related advisories: `BUILD_TIME_ONLY`/`DEVELOPMENT_ONLY`; they affect local development and release builds, not the generated runtime assets.
- Removed unused React Router and root-only packages: no reachable production path.
- Any remaining transitive advisory without a compatible parent upgrade is `REQUIRES_FURTHER_REVIEW` and tracked below.

## Remaining debt

`TD-SEC-001` — backend optional product/LLM provider dependency chain. Runtime-conditional; deterministic mock production does not load the affected path. Resolve with the next compatible upstream parent release and provider regression tests.

`TD-SEC-002` — frontend/build-tool transitive advisories. Build-time exposure; no evidence of shipped browser-bundle reachability. Resolve through patched upstream Vite/PostCSS parent releases and repeat bundle inspection.

## Verification

The following checks are required after dependency changes: package-root `npm audit --omit=dev`, `npm audit`, `npm outdated`, and `npm ls`; shared, backend, frontend, and root typecheck/build/test commands; and inspection of the built frontend for fictional external image URLs, credentials, stack traces, and unintended localhost production fallbacks.

No `npm audit fix` or `npm audit fix --force` command was used. No external provider, credential, Redis server, embedding service, or vector database was accessed.
