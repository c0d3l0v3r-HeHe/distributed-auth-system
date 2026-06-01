# Distributed Auth System

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.0.0-green.svg)]()

Hi, I'm c0d3l0v3r.

I am a B.Tech Computer Science student, and this repository serves as one of my learning and resume projects. The goal of this project is not to build a production-ready authentication platform, but to explore and experiment with distributed systems concepts through a real-world use case.

This repository will likely never be "finished." Instead, it is a long-term experimental playground where I continuously test new ideas, evaluate design decisions, measure trade-offs, and document my findings. As I learn more about distributed systems, I will keep updating the project and sharing the results with the open-source community.

<details>
<summary><strong>Why an Authentication Service?</strong></summary>

When choosing a distributed systems project, there were many possible directions: log aggregation systems, OLTP/OLAP platforms, analytics pipelines, message processing systems, and more.

I chose authentication because it introduces a unique combination of challenges. In addition to the typical distributed systems concerns—such as consistency, scalability, fault tolerance, caching, and database performance—authentication systems are also heavily affected by computationally expensive operations like password hashing and verification.

This makes authentication an interesting domain for studying both software architecture and hardware limitations. It allows me to explore bottlenecks caused by CPU-intensive workloads, database interactions, network communication, and system design decisions within a single project.

For an experimental repository focused on learning distributed systems, authentication provides a practical and challenging environment to investigate these trade-offs.

</details>

## 📖 Description

Authentication is a critical part of an application's security infrastructure and one of the most important components that must be carefully designed when building a system.

This repository aims to build a Distributed Authentication System. However, its objective is not to build the most secure authentication platform possible. Instead, it is intended as an experimental playground for exploring distributed systems concepts, system design patterns, scalability challenges, performance bottlenecks, and architectural trade-offs.

<details>
<summary>What do I mean by "Best Security Auth System"?</summary>

Production-grade authentication systems are usually built with a strong focus on security, threat modeling, compliance requirements, penetration testing, and carefully designed APIs.

Although security remains important in this repository, the primary goal is not to create a production-ready authentication platform. The focus is on experimenting with distributed systems concepts and understanding how different architectural choices affect system behavior under load.

If you are interested in a more security-focused implementation, including features such as mandatory 2FA, refresh token rotation, backup-code recovery, multi-device session management, detailed request-response diagrams, and authentication flow discussions, you can check out:

https://github.com/c0d3l0v3r-HeHe/job-portal-backend

That repository contains a more complete authentication implementation along with detailed architectural discussions and diagrams. The deployment may not always be active, but the source code and documentation remain available for review.

</details>

<details>
<summary>What are the features of a Best Security Auth System?</summary>

A security-focused authentication system typically contains features such as:

- **Refresh Token Rotation** – Prevents replay attacks by invalidating refresh tokens after use.
- **Security Testing** – Unit tests, integration tests, penetration testing, and validation of security requirements.
- **Rate Limiting** – Protection against brute-force and abuse attacks.
- **Multi-Factor Authentication (MFA)** – Additional authentication factors beyond passwords.
- **Session Management** – Secure creation, tracking, revocation, and expiration of sessions.
- **Audit Logging** – Tracking authentication-related activities for security analysis.

The APIs generally fall into the following categories:

- **A (Authentication APIs)** – Login, Signup, Logout.
- **C (Credential Management APIs)** – Password updates, secret management, credential rotation.
- **F (Verification APIs)** – Email verification, OTP verification, TOTP verification, account validation.
- **L (Lifecycle APIs)** – Token refresh, session lifecycle management, account activation/deactivation.
- **S (Support & Recovery APIs)** – Password reset, backup-code recovery, account recovery, trusted-device management.

This repository may not implement all ACFLS APIs because its primary objective is to study distributed systems behavior rather than provide a complete end-user authentication platform.

</details>

<details>
<summary>Why not a full-fledged Auth System?</summary>

The requirements of this repository are largely fulfilled by implementing the core ACFL functionality. These APIs are sufficient for measuring system behavior under load, experimenting with different distributed systems patterns, and evaluating architectural trade-offs.

Adding every feature present in a production authentication platform would significantly increase development complexity while providing limited value for the experiments being conducted.

Contributions are welcome. If you would like to add additional APIs, features, or experiments, feel free to open a Pull Request. Please include appropriate tests and documentation whenever possible.

</details>

## ✨ Features

### 🔐 Authentication Service (`/services/auth-service`)

- **Signup & Login** — Email/password registration and authentication backed by PostgreSQL (via Drizzle ORM).
- **bcrypt Password Hashing** — Passwords are hashed with bcrypt (cost factor 10) before storage; never stored in plaintext.
- **JWT Access Tokens** — Short-lived (15 min) JWTs signed with a server secret, delivered as `httpOnly` cookies to prevent XSS access.
- **Opaque Refresh Tokens** — 64-byte cryptographically random tokens stored in Redis with a 7-day TTL; never stored in the database.
- **Refresh Token Rotation** — Every `/refresh` call deletes the old token and issues a brand-new pair, providing replay-attack protection.
- **Stateless Logout** — `/logout` immediately deletes the refresh token from Redis and clears both cookies, invalidating the session server-side.

### 🗄️ Data Layer

- **PostgreSQL** — Primary user store (`id`, `email`, `password_hash`, `created_at`) managed with Drizzle ORM and schema migrations.
- **Redis** — Ephemeral session store for refresh tokens with automatic TTL expiry. No session data is kept in the primary database.
- **MongoDB** — Document store for user profile data, populated automatically by the CDC pipeline (no direct writes from the auth service).

### 🔄 CDC Pipeline — Postgres → Kafka → MongoDB

- **Logical Replication** — PostgreSQL is configured with `wal_level=logical` to emit row-level change events.
- **Debezium Connector** — Captures `INSERT` events from the `public.users` table and publishes them to the `jpbackend.public.users` Kafka topic.
- **Apache Kafka (KRaft mode)** — Single-broker Kafka cluster (no ZooKeeper) used as the event bus between services.
- **Profile Service Consumer** — Subscribes to the Kafka topic and materialises a MongoDB profile document for every newly created user, with idempotency checks to prevent duplicate writes.
- **Connector Bootstrap** — A one-shot `connector-bootstrap` container automatically registers the Debezium PostgreSQL connector with the Kafka Connect REST API on first startup.

### 📊 Observability Stack

- **Prometheus Metrics** — Both services expose a `/metrics` endpoint (prom-client) scraped by a Prometheus instance. Metrics include:
  - `jp_backend_http_request_duration_ms` — request latency histogram (p50/p95/p99) per method, route, and status code.
  - `jp_backend_http_requests_total` — total request counter.
  - `jp_backend_cpu_usage_percent`, `jp_backend_memory_usage_bytes`, `jp_backend_heap_usage_bytes` — per-process resource gauges.
  - `jp_backend_event_loop_lag_ms` — Node.js event-loop health indicator.
- **Grafana** — Dashboard server pre-wired to the Prometheus datasource for real-time visualisation. (No Dashboard Saved Yet. You would need to setup one after docker compose up)

### ⚖️ Infrastructure & Load Balancing

- **Nginx Reverse Proxy** — Sits in front of the auth service, using the `least_conn` algorithm to distribute traffic across horizontally-scaled auth-service replicas.
- **Docker Compose** — Single-command spin-up of the full stack: Postgres, Redis, MongoDB, Kafka, Debezium, auth-service, profile-service, Nginx, Prometheus, and Grafana.


## 🗺️ Architecture

The diagrams below show the data flow for each core operation. They were drawn to capture how the pieces actually fit together — not as a spec, but as a running record of the current design.

---

### Signup

![Signup Data Flow](diagrams/signup-architecture-diagram.png)

When a user signs up, the auth service hashes the password and writes the credentials to PostgreSQL. On a successful transaction commit, Debezium picks up the WAL event and publishes it to Kafka. The profile service consumes that event and creates the user's MongoDB document — no direct write from the auth service to MongoDB. Tokens (a short-lived JWT access token and a 64-byte opaque refresh token) are generated and returned to the frontend; the refresh token is stored in Redis.

---

### Login & Token Refresh

![Login Data Flow](diagrams/login-architecture-diagram.png)

**Login:** the submitted password is compared against the stored bcrypt hash. On a match, a new access/refresh token pair is issued and the refresh token is stored in Redis.

**Token refresh:** when the access token expires, the frontend sends the refresh token. The service validates it against Redis, issues a fresh token pair, and atomically revokes the old one — preventing replay attacks. Any security change (password update, etc.) also invalidates all existing refresh tokens.

---

### Logout

![Logout Data Flow](diagrams/logout-architecture-diagram.png)

On logout, both the access and refresh tokens are added to a Redis blacklist and the browser cookies are cleared via a `Set-Cookie: Max-Age=0` header. Blacklisted tokens are rejected by middleware on any subsequent request, so the session is dead immediately even if someone still holds the tokens.

---

### Password Reset

![Reset Password Data Flow](diagrams/reset-architecture-diagram.png)

The user submits their email; the service generates a short-lived temporary token (15-minute TTL in Redis) and emails a reset link with the token in the query string. When the user submits a new password, the service hashes it, updates PostgreSQL, removes the temp token from Redis, and invalidates all existing sessions across devices by deleting every refresh token tied to that account. The MongoDB profile document is not touched — it holds no password data.

---

## 🧪 Experiments & Results

All load tests use k6 with the same multi-stage profile: ramp 100 → 500 → 1 000 VUs, hold peak for 30 s, ramp down. Every VU runs the full auth lifecycle — **signup → CDC profile poll → login → token refresh → logout** — and records both HTTP performance and CDC replication lag.

The tests were run in four configurations, progressively evolving the architecture to find and address bottlenecks.

---

### Experiment 1 — Single Auth Service, 100 ms Poll Interval

> [Full HTML report](tests/load/Single-CPU-Sleep-100ms/report.html)

**Setup:** A single auth-service instance (no Nginx, no load balancing). After signup, each VU polls the profile service every **100 ms** (up to 100 times, i.e. a 10 s window) to measure CDC replication lag.

**Results:**

| Metric | Value |
| ---------------------------------------- | ---------------------------------- |
| Total HTTP requests | 128 984 |
| Completed iterations | 2 066 |
| Avg HTTP request duration | 954 ms |
| Median HTTP request duration | 1 043 ms |
| p(95) request duration | **1 716 ms** ❌ (threshold: < 500 ms) |
| HTTP error rate (`http_req_failed`) | **91.7%** ❌ (threshold: < 1%) |
| Signup errors | 0 ✅ |
| Login errors | 0 ✅ |
| CDC replication lag — avg | 4 246 ms |
| CDC replication lag — p(95) | **23 534 ms** ❌ (threshold: < 10 s) |
| CDC replication success rate | **71.9%** ❌ (threshold: > 90%) |
| Checks passed | 19 036 / 19 036 (100%) ✅ |

**Key observations:**

The extremely high `http_req_failed` rate (91.7%) is misleading at first glance — it is almost entirely driven by the CDC **polling requests** to the profile service returning 404 (profile not yet materialised). The actual auth checks (signup, login, refresh, logout) all passed with **0 failures**, meaning the auth service itself was healthy.

However, the polling interval of 100 ms saturated the profile service and MongoDB with read requests during the peak load window. With 1 000 VUs each hammering the profile endpoint up to 100 times at 100 ms intervals, MongoDB was hit with enormous concurrent read pressure, which caused it to fall behind — producing the high p(95) CDC lag of 23.5 s and a 28% miss rate on profile materialisation within the 10 s window.

The single-CPU auth service was also pushed hard by bcrypt hashing at peak load (1 000 VUs). Inspecting the running container at peak showed the process consuming upwards of **1 600% CPU** — Node.js was maxing out all available CPU cores on a single process, with all bcrypt work serialised through the libuv thread pool.

---

### Experiment 2 — Single Auth Service, 1 s Poll Interval

> [Full HTML report](tests/load/Single-CPU%20and%201Second%20Sleep/report.html)

**Setup:** Same single-service architecture, but the CDC polling interval was relaxed to **1 second** (sleep 1 s between attempts, max 100 s window).

**Results:**

| Metric | Value |
| ---------------------------------------- | ---------------------------------- |
| Total HTTP requests | 46 760 |
| Completed iterations | 9 349 |
| Avg HTTP request duration | 2 128 ms |
| Median HTTP request duration | 93 ms |
| p(95) request duration | **12 183 ms** ❌ (threshold: < 500 ms) |
| HTTP error rate (`http_req_failed`) | **0.011%** ✅ (5 failed out of 46 760) |
| Signup errors | 0 ✅ |
| Login errors | 0 ✅ |
| CDC replication lag — avg | 1 039 ms |
| CDC replication lag — p(95) | **1 075 ms** ✅ (threshold: < 10 s) |
| CDC replication success rate | **100%** ✅ (9 351 / 9 351) |
| Checks passed | 74 808 / 74 808 (100%) ✅ |

**Key observations:**

Slowing the poll interval to 1 s dramatically reduced MongoDB read pressure. The CDC pipeline now had breathing room to materialise profiles before VUs checked again — replication success hit **100%** with a median lag of just **1 032 ms** and p(95) at **1 075 ms**, both well within the 10 s threshold.

The HTTP error rate dropped to a near-perfect **0.011%** (effectively zero — just 5 requests failed across the entire run). The auth success probability in this configuration is approximately **99.99%**.

The trade-off is that with 1 s sleep intervals, each VU holds an iteration much longer, so fewer iterations complete overall (9 349 vs. 2 066). The high p(95) latency on the overall `http_req_duration` metric (12 183 ms) reflects the long CDC polling window being averaged in, not slow auth endpoints — the median actual HTTP response was only **93 ms**.

This experiment confirmed that the poll interval is a critical lever: it directly controls how aggressively VUs flood MongoDB with speculative reads.

---

### Experiment 3 — 4× Auth Services (Nginx, `--scale`), 100 ms Poll Interval

> [Full HTML report](tests/load/MSST_100ms/report.html)

**Setup:** The auth service was horizontally scaled to **4 replicas** using `docker compose up --scale auth-service=4`. Nginx (with `least_conn`) was placed in front to distribute traffic. CDC poll interval returned to **100 ms**.

**Results:**

| Metric | Value |
| ---------------------------------------- | ---------------------------------- |
| Total HTTP requests | 107 585 |
| Completed iterations | 1 585 |
| Avg HTTP request duration | 1 171 ms |
| Median HTTP request duration | 1 263 ms |
| p(95) request duration | **2 078 ms** ❌ (threshold: < 500 ms) |
| HTTP error rate (`http_req_failed`) | **92.1%** ❌ |
| Signup errors | 0 ✅ |
| Login errors | 0 ✅ |
| CDC replication lag — avg | 5 007 ms |
| CDC replication lag — p(95) | **25 864 ms** ❌ |
| CDC replication success rate | **76.1%** ❌ |
| Checks passed | 15 463 / 15 463 (100%) ✅ |

**Key observations:**

Adding 4 auth service replicas successfully distributed the CPU load — the 1 600% CPU spike on a single container was replaced by each replica consuming a proportionate share (~400% each), making the auth tier much more stable under peak load.

However, the high `http_req_failed` rate (92.1%) and poor CDC lag persisted for the same reason as Experiment 1: with 100 ms polling, **MongoDB was still the bottleneck**. The auth services were healthy, but the profile-service's MongoDB reads were overwhelmed by 1 000 VUs each firing 10 requests per second into MongoDB. Scaling the application servers without addressing the downstream data store just shifted the pressure onto the database layer.

---

### Experiment 4 — 4× Auth Services (Nginx, `--scale`), 1 s Poll Interval

> [Full HTML report](tests/load/MSST_1s/report.html)

**Setup:** Same 4-replica + Nginx architecture, with the CDC poll interval relaxed back to **1 second**.

**Results:**

| Metric | Value |
| ---------------------------------------- | ---------------------------------- |
| Total HTTP requests | 80 726 |
| Completed iterations | 3 980 |
| Avg HTTP request duration | 856 ms |
| Median HTTP request duration | 971 ms |
| p(95) request duration | **1 681 ms** ❌ (threshold: < 500 ms) |
| HTTP error rate (`http_req_failed`) | **74.3%** ❌ |
| Login errors | **1** (within threshold ✅) |
| CDC replication lag — avg | 15 416 ms |
| CDC replication lag — p(95) | **147 077 ms** ❌ |
| CDC replication success rate | **100%** ✅ (4 018 / 4 018) |
| Checks passed | 34 051 / 34 054 (99.99%) ✅ |

![CPU load distribution across 4 auth-service replicas under peak load](tests/load/MSST_1s/image.png)

**Key observations:**

Auth check reliability remained near-perfect (99.99%), and CDC **replication success hit 100%** — every signup eventually produced a profile in MongoDB. However, the p(95) CDC lag exploded to 147 s. This is because at 1 000 VUs with 1 s polling, 4 auth replicas were generating far more successful signups per second than Experiment 2 (3 980 iterations vs. 9 349, but with more concurrency), and the Kafka → Debezium → MongoDB pipeline began queuing. MongoDB could not keep up with the volume of write-then-read operations even with the gentler poll rate.

The `http_req_failed` rate (74.3%) in this run is again dominated by 404 profile-poll requests during the wait window — not auth failures.

---

### Summary & What's Next

| Configuration | Req Error Rate | Auth Success | CDC Success | CDC p(95) Lag |
| -------------------------------------------------- | -------------- | ------------ | ----------- | ------------- |
| Single CPU, 100 ms poll | ~91.7% ❌ | 100% ✅ | 71.9% ❌ | 23 534 ms ❌ |
| Single CPU, 1 s poll | 0.011% ✅ | ~99.99% ✅ | 100% ✅ | 1 075 ms ✅ |
| 4× Auth (Nginx), 100 ms poll | ~92.1% ❌ | 100% ✅ | 76.1% ❌ | 25 864 ms ❌ |
| 4× Auth (Nginx), 1 s poll | ~74.3% ❌ | ~99.99% ✅ | 100% ✅ | 147 077 ms ❌ |

The core finding is that **MongoDB is the bottleneck**, not the auth service. Scaling application servers horizontally solved the CPU saturation problem (CPU load distributed evenly across all 4 replicas, as visible in the Docker stats screenshot above), but it also amplified write throughput into the CDC pipeline — which then overwhelmed MongoDB's read capacity when polled aggressively.

**The next architectural step** is introducing a **read queue / request coalescing layer** between the application servers and MongoDB. Rather than every VU polling MongoDB directly, profile-read requests can be enqueued and batched, or a short TTL cache (e.g. Redis) can serve profile lookups while Debezium catches up. This would decouple the CDC write path from the read query storm and allow both to scale independently.


## 🚀 Installation

### Prerequisites

| Tool                                                    | Version | Purpose                                     |
| ------------------------------------------------------- | ------- | ------------------------------------------- |
| [Bun](https://bun.sh)                                   | ≥ 1.1   | Runtime & package manager for both services |
| [Docker](https://docs.docker.com/get-docker/) + Compose | ≥ 24    | Runs the full infrastructure stack          |
| [k6](https://k6.io/docs/get-started/installation/)      | any     | Load testing (optional)                     |

### 1. Clone the repository

```bash
git clone https://github.com/c0d3l0v3r-HeHe/distributed-auth-system.git
cd distributed-auth-system
```

### 2. Configure environment variables

```bash
cp .env.example .env   # then edit .env with your JWT_SECRET and DB credentials
```

The auth service reads these keys from `.env` (see the root `.env` file for the full list):

```
JWT_SECRET=your-secret-here
```

### 3. Start the infrastructure

```bash
docker compose up -d
```

This brings up Postgres, Redis, MongoDB, Kafka (KRaft), Debezium, the profile service, Nginx, Prometheus, and Grafana in one command. The `connector-bootstrap` container will automatically register the Debezium Postgres connector on first startup.

### 4. Start the auth service (development)

```bash
cd services/auth-service
bun install
bun --watch AuthService.ts
```

The auth service listens on port `25000` internally and is exposed via Nginx on `localhost:8080`.

---

## 💻 Usage

All auth endpoints are proxied through Nginx at `http://localhost:8080/api/auth`.

### Signup

```bash
curl -c cookies.txt -X POST http://localhost:8080/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "Password123!"}'
```

### Login

```bash
curl -c cookies.txt -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "Password123!"}'
```

Both endpoints set two `httpOnly` cookies: `access_token` (15 min JWT) and `refresh_token` (7-day opaque token stored in Redis).

### Refresh tokens

```bash
curl -b cookies.txt -c cookies.txt -X POST http://localhost:8080/api/auth/refresh
```

The old refresh token is deleted from Redis and a brand-new pair is issued (rotation).

### Logout

```bash
curl -b cookies.txt -X POST http://localhost:8080/api/auth/logout
```

Immediately invalidates the session in Redis and clears both cookies.

### Profile lookup (profile service)

```bash
curl http://localhost:25002/profile/user@example.com
```

Profiles are created automatically by the CDC pipeline when a user signs up — no direct write to MongoDB from the auth service.

### Running tests

```bash
# Integration tests (requires Docker Compose stack to be running)
bun test tests/infra.compose.test.ts   # verifies Postgres, Redis, MongoDB, Grafana, Prometheus
bun test tests/auth.test.ts            # end-to-end auth flow: signup → login → refresh → logout

# Load test (requires k6)
k6 run tests/load/load_test.js
# Results are written to tests/load/report.html and tests/load/report.json
```

### Observability

| Service            | URL                            | Credentials   |
| ------------------ | ------------------------------ | ------------- |
| Grafana            | http://localhost:54999         | admin / admin |
| Prometheus         | http://localhost:55000         | —             |
| Auth `/metrics`    | http://localhost:8080/metrics  | —             |
| Profile `/metrics` | http://localhost:25002/metrics | —             |

---

## 🤝 Contributing

Contributions, experiments, and write-ups are welcome! This is an evolving research project, so the bar for a PR is intentionally low — if you have something interesting to test or measure, open one.

1. **Fork** the repository and create a branch off `main`
   ```bash
   git checkout -b experiment/your-idea
   ```
2. **Make your changes.** If you're adding a new experiment or endpoint, please include:
   - At least one test in `tests/` (Bun test runner or k6)
   - A short comment or doc update explaining what you changed and why
3. **Commit** with a descriptive message
   ```bash
   git commit -m "experiment: test Argon2id vs bcrypt throughput under load"
   ```
4. **Push** and open a Pull Request against `main`
5. Describe the trade-off or finding you observed — even negative results are valuable here

> [!NOTE]
> This is an experimental learning repo. PRs don't need to be production-perfect — clear intent, working tests, and a brief explanation of the trade-off being explored are what matter most.

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for full terms.
