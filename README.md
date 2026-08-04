# BUYWISE

BUYWISE helps people narrow down product choices without jumping between dozens of tabs. Describe what you need in natural language and it returns a ranked shortlist, explains the trade-offs, lets you compare finalists, and answers follow-up questions. General buying guidance can include citations to the committed BUYWISE knowledge corpus.

Purchases happen outside BUYWISE. Prices, availability, and source coverage depend on the providers that are configured.

**Status:** active local development; deterministic Render staging is validated; no remote production deployment yet.

## Why it exists

Generic “best product” lists rarely match a particular budget or workload, and incomplete specifications make comparisons harder than they should be. BUYWISE keeps the reasoning next to the products: what matched, what is missing, and what changes when you choose one option over another.

The homepage includes a deterministic preview of that journey. Its Save and Compare buttons are local demonstrations; they do not modify the real wishlist or comparison state.

## How it works

The frontend talks to an Express API through the shared `@buywise/contracts` Zod boundary. The backend parses requirements, gathers products from configured sources, normalizes and deduplicates them, ranks the result, and optionally generates grounded explanations. Comparison and advisor requests use the same product context; the advisor can also use optional Redis memory and the local buying-knowledge retriever.

```mermaid
flowchart TD
  UI[React frontend] --> API[Express API]
  API --> ORCH[Recommendation orchestration]
  ORCH --> REQ[Requirement parsing]
  ORCH --> SOURCES[Product-source providers]
  ORCH --> NORM[Normalization and deduplication]
  ORCH --> RANK[Deterministic ranking]
  ORCH --> EXPL[Grounded explanations]
  API --> COMP[Comparison]
  API --> ADV[Advisor]
  ADV --> REDIS[Optional Redis memory]
  ADV --> KNOW[Buying knowledge retrieval and citations]
  UI -. shared schemas .-> CONTRACTS[@buywise/contracts]
  API -. shared schemas .-> CONTRACTS
```

The product-source layer has deterministic mocks plus optional Google Shopping and Amazon SerpAPI adapters. Live sources are not used unless their backend credentials are configured. Requirement parsing, explanations, and advisor responses likewise have mock, Gemini, and Ollama paths. Lexical retrieval works without an embedding service; the hybrid architecture is available when embeddings are enabled.

Requirement-aware ranking keeps product order stable and gives reasons rather than an unexplained score. Normalization makes comparison criteria consistent and keeps missing values visible instead of treating them as zero. Explanations are grounded in returned product facts, while advisor replies can reference current products or BUYWISE guidance; public citations omit retrieval internals. The backend also owns typed runtime configuration, provider safeguards, health/readiness checks, graceful shutdown, CORS validation, request limits, and safe public errors.

## Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, TanStack Query, React Hook Form.
- **Backend:** Node.js, TypeScript, Express, Zod, Axios, LangGraph, optional Redis.
- **AI and retrieval:** Gemini and Ollama adapters, deterministic mocks, lexical retrieval, and an optional embedding-provider abstraction.
- **Quality and release:** Vitest, Testing Library, Playwright, Docker, Nginx, npm verification scripts, and a Render Blueprint.

## Repository layout

```text
BUYWISE/
├── frontend/                 React app and component tests
├── backend/                  Express API, providers, routes, and tests
├── shared/                   @buywise/contracts and fixtures
├── backend/knowledge/        Committed buying-guidance corpus
├── docs/                     Runtime, security, deployment, and staging notes
├── deploy/                   Nginx and environment examples
├── scripts/                  Release, smoke, and Blueprint checks
├── Dockerfile.backend        Backend image
├── Dockerfile.frontend       Static frontend image
├── compose.release.yml       Local production-like stack
└── render.yaml               Render staging Blueprint
```

## Run it locally

Use mock mode first. It needs no API key, Redis server, or external provider. This repository is not an npm workspace, so install the four package roots separately:

```bash
npm install
npm --prefix shared install
npm --prefix backend install
npm --prefix frontend install
npm run build:shared
```

Create `backend/.env` from [backend/.env.example](backend/.env.example) and use the following local values:

```env
NODE_ENV=development
HOST=127.0.0.1
PORT=5000
CORS_ALLOWED_ORIGINS=http://localhost:5173
PRODUCT_SOURCE_PROVIDERS=mock
REQUIREMENT_LLM_PROVIDER=mock
EXPLANATION_LLM_PROVIDER=mock
ADVISOR_LLM_PROVIDER=mock
ADVISOR_MEMORY_PROVIDER=none
KNOWLEDGE_RETRIEVAL_MODE=lexical
KNOWLEDGE_EMBEDDING_PROVIDER=none
```

Create `frontend/.env` from [frontend/.env.example](frontend/.env.example):

```env
VITE_DATA_MODE=api
VITE_BACKEND_URL=http://127.0.0.1:5000
```

Start the two packages in separate terminals:

```bash
# from backend/
npm run dev

# from frontend/
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Then open `http://127.0.0.1:5173`. For isolated UI work, the frontend also supports `VITE_DATA_MODE=mock`.

## Provider choices

| Capability | Local default | Optional alternative | Configuration |
| --- | --- | --- | --- |
| Product sources | `mock` | Google Shopping or Amazon SerpAPI | Backend provider selection and the relevant SerpAPI key |
| Requirement parsing | `mock` | Gemini or Ollama | `REQUIREMENT_LLM_PROVIDER` and provider settings |
| Explanations | `mock` | Gemini or Ollama | `EXPLANATION_LLM_PROVIDER` and provider settings |
| Advisor | `mock` | Gemini or Ollama | `ADVISOR_LLM_PROVIDER` and provider settings |
| Advisor memory | `none` | Redis | `ADVISOR_MEMORY_PROVIDER=redis`, `REDIS_URL` |
| Knowledge embeddings | `none` with lexical retrieval | Hybrid embeddings | Knowledge mode and embedding settings |

Mock mode is deterministic and is the normal path for development and controlled staging. Production rejects mock providers unless the explicit smoke-only permission is enabled. Provider credentials stay in the backend environment; frontend variables are public.

## Commands

Run from the repository root unless noted:

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Typecheck shared, backend, and frontend. |
| `npm run test` | Run backend and frontend tests. |
| `npm run build` | Build all three package roots. |
| `npm run verify:production` | Typecheck and build the production configuration. |
| `npm run verify:release` | Build and inspect release artifacts. |
| `npm run verify:render` | Validate `render.yaml` locally. |
| `npm run start:backend` | Start the compiled backend. |
| `npm run preview:frontend` | Serve the compiled frontend preview. |
| `npm run test:e2e` | Run the seven browser acceptance scenarios. |

The recorded test layers are **212 backend tests**, **46 frontend tests**, and **7/7 browser acceptance scenarios** with zero unexpected application external requests. The seven browser scenarios pass, but the custom Windows runner can hang while shutting down its local development processes; this is tracked as `TD-E2E-WIN-001`.

## Release and staging

Docker packaging is available for the compiled backend and static frontend, and `compose.release.yml` provides a local production-like stack without requiring Redis. `scripts/release-smoke.mjs` checks health, readiness, recommendation, comparison, and cited advisor responses using deterministic providers.

The Render Blueprint is running two deterministic mock-backed staging services for validation. The backend image builds and passes readiness; the frontend static site is live. `TD-REL-001` is closed for staging release validation after the corrected Render image passed startup and smoke checks; the original local registry-dependent build remains unverified.

## Security and privacy

Provider and Redis credentials stay in backend runtime variables and are never meant for the frontend bundle. Release images exclude `.env` files. Mock products use local-safe image behavior, and public advisor citations do not expose retrieval metadata. Production errors omit stacks and provider response bodies.

See [docs/production_runtime.md](docs/production_runtime.md) and [docs/dependency_security.md](docs/dependency_security.md) for the detailed runtime and audit notes.

## Limitations

- `TD-E2E-WIN-001`: Windows npm/cmd development-server descendants can keep the custom E2E runner alive after assertions finish.
- `TD-SEC-001`: backend optional product/LLM dependency chain with runtime-conditional exposure.
- `TD-SEC-002`: frontend/build-tool transitive advisories with build-time exposure.
- `TD-REL-001`: closed for staging release validation after Render image build and runtime checks passed; the original local registry-dependent build remains unverified.
- Live providers require credentials, and their source data can change.
- There are no user accounts, persistent cloud history, or purchase processing. Staging is validation-only and not production.

## Further reading

- [ROADMAP](ROADMAP.md)
- [Production runtime](docs/production_runtime.md)
- [Dependency security](docs/dependency_security.md)
- [Deployment architecture](docs/deployment_architecture.md)
- [Render staging readiness](docs/render_staging.md)
- [Root environment example](.env.example), [backend](backend/.env.example), and [frontend](frontend/.env.example)

No reviewed screenshots are committed yet; screenshots will be added after final visual QA. No external image URLs are embedded here.

## Contributing locally

Use deterministic mocks for standard development and tests. Keep the shared contract boundary intact, run the relevant checks before submitting changes, keep frontend variables credential-free, and never call live providers from deterministic tests. Do not commit `.env` files or credentials.

## License

No open-source license has been added yet.
