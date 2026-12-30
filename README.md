# ResolveAI

An IT helpdesk workspace with a celestial navy and gold interface. The Java 21 service handles authenticated tickets, knowledge articles and AI-assisted troubleshooting. The React console also runs as a self-contained browser demo when no API URL is configured.

## Features

- Employee, agent and administrator sign-in with expiring bearer sessions
- Ticket creation, automatic category and priority suggestions, staff assignment, status updates and resolution notes
- Search and priority/status filters, similar resolved tickets and category reports
- Knowledge base with admin PDF, TXT and Markdown uploads
- Grounded support answers with source titles, optional Spring AI tool calling and optional pgvector embedding retrieval
- Local browser demo with persistent sample data, clearly marked in the interface

## Role workspaces

The sign-in screen offers Employee, Support agent and Administrator workspaces. In the browser demo, choose a role and enter its sample workspace. With the Java API connected, sign in with an account for that role.

- Employee: personal dashboard, own tickets, knowledge base and AI assistant.
- Agent: assigned and unassigned ticket queue, incident triage, resolution and knowledge search. The AI assistant is available only to employees.
- Admin: organization-wide dashboard, all tickets, knowledge management and reports.

Each workspace has its own URL fragment such as `#/employee/overview`, `#/agent/overview` or `#/admin/overview`. The backend enforces ticket visibility and staff permissions. The browser-only demo simulates roles and is unsuitable for real data.

## Run the full stack with Docker

Install Docker with Compose, then run

```bash
docker compose -f compose.yml up --build
```

Open http://localhost:5173. The API is at http://localhost:8080/api.

Demo sign-in accounts are `admin@resolveai.demo`, `agent@resolveai.demo` and `employee@resolveai.demo`. The password for each is `ResolveDemo123!`. Compose is for local development only.

For generated answers and vector search, copy `.env.example` to `.env`, set a valid `OPENAI_API_KEY`, and set `AI_ENABLED=true` and `VECTOR_ENABLED=true` before starting. The embedding model uses 1536 dimensions. Enabling embeddings sends document chunks and queries to the configured model provider and incurs API usage. The PostgreSQL user needs permission to install the vector extension. Existing documents added before vector indexing was enabled must be re-uploaded to index them.

## Run without Docker

Requirements are Java 21, Maven 3.9+ and Node.js 20+.

```bash
cd backend
DEMO_ENABLED=true mvn spring-boot:run
```

In another terminal

```bash
cd frontend
npm ci
VITE_API_URL=http://localhost:8080 npm run dev
```

The backend defaults to a local H2 file database. For PostgreSQL set `DATABASE_URL` to a JDBC URL and set `DATABASE_USER` and `DATABASE_PASSWORD`. For frontend-only demo mode run `npm run dev` without `VITE_API_URL`.

## Deployment

The Vercel configuration builds the static React console. Without `VITE_API_URL`, it runs the browser-local demo. To connect a hosted Java service, set `VITE_API_URL` to its HTTPS origin in the frontend build environment and rebuild. Host the backend Docker image on a container service with PostgreSQL. Set `CORS_ORIGIN` to the exact frontend origin.

For a public backend set `DEMO_ENABLED=false`, configure a strong `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 12 characters) to create the first administrator, and use the admin-only `POST /api/users` endpoint to provision users. Use TLS, secret management, rate limiting, database backups and a production migration strategy before handling real company data. Never commit API keys or passwords. The default schema update setting is intended for development.

## API

| Method | Path | Access |
|---|---|---|
| POST | /api/auth/login | Public |
| POST | /api/auth/logout | Signed in |
| GET | /api/me | Signed in |
| GET, POST | /api/tickets | Signed in |
| PATCH | /api/tickets/{id} | Staff |
| GET | /api/similar?q=VPN | Signed in, scoped to visible tickets |
| POST | /api/chat | Employee |
| GET | /api/documents | Signed in |
| POST, DELETE | /api/documents, /api/documents/{id} | Admin |
| POST | /api/users | Admin |
| GET | /api/staff | Staff |

Login accepts JSON with `email` and `password`. Use the returned token in the `Authorization: Bearer <token>` header. Document upload uses multipart fields `title` and `file`. Ticket creation accepts `title` and `description`. Ticket updates accept `status`, `priority`, `resolution` and optional `assigneeId`.

## Architecture

```text
React console → Spring Security → REST controllers → Helpdesk services → JPA / PostgreSQL
                                            └→ Spring AI → model provider
                                            └→ pgvector / lexical knowledge search
```

The AI assistant retrieves internal knowledge and can call a read-only search tool. Ticket creation and changes go through authenticated endpoints. With AI disabled or unavailable, the service returns matching article text. Category and priority suggestions use deterministic rules. The browser demo uses local storage and keyword retrieval, with no real authentication or external AI calls.

## Tests

```bash
cd backend && mvn test
cd ../frontend && npm ci && npm run build
```

Backend tests cover triage, ticket assignment, authentication, role boundaries, resolution and knowledge retrieval.
