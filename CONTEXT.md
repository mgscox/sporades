# Sporades

A CLI-first tool for building, running, inspecting, and hosting full-stack web Capsules. Agents and developers use one CLI for local Dev sessions, local Container sessions, and Hosted Capsules on Host servers.

## Language

**Capsule**:
The deployable unit of a Sporades app — server bundle, client bundle, config, and data volume combined into a running container.
_Avoid_: app (too generic), project (the scaffold), deployment (the act)

**Dev session**:
A local Node process running the bundled app with file watching, hot rebuild, and SQLite persistence. For iteration speed.
_Avoid_: dev server (it's more than a server — it's a whole feedback loop)

**AppContext**:
The immutable, runtime-resolved application identity exposed as `ctx.app`. Its `publicOrigin` is the trusted base URL for Capsule-generated links: local HTTP for Dev and Container, and the canonical HTTPS alias or Host subdomain for Hosted.
_Avoid_: request origin, Host header, hostedUrl (which continues to identify the Host subdomain)

**Public Dev session**:
A Dev session mode that deliberately relaxes local access defaults for temporary demos, device testing, or public tunneling. It is never the default and does not apply to Container sessions or Hosted Capsules.
_Avoid_: open dev, unsafe mode, fully accessible dev

**Container session**:
A local Docker container running the bundled app with the base image, mounted bundle files, and a persistent SQLite volume. For production-like testing.
_Avoid_: deploy (that's the command), deployment (remote connotation)

**Container SSH access**:
Opt-in SSH access into a local Container session or Hosted Capsule using configured authorized public keys. It is a compatibility and emergency access path, not the primary Sporades management interface.
_Avoid_: SSH to Docker, interactive management, default shell access

**Capsule service**:
A runtime companion service provisioned for a Capsule, such as Postgres, Redis, or object storage. Capsule services are owned by the Capsule's execution environment rather than by app code.
_Avoid_: sidecar, dependency, add-on

**Container Capsule service**:
An opt-in local companion declared as `services.<name>.kind: "container"`: a
pinned third-party image, literal command, internal port, required health,
explicit literal/Sealed/generated env, and classified Compose passthrough.
Sporades owns hardening, credential custody and Dev/Container lifecycle.
Resolved-model preflight checks fields Sporades consumes or owns; Compose handles
unread passthrough representations. Every lifecycle call pins the Capsule-owned
`sporades-<capsule>-services` project, shared by Dev and Container, independently
of ambient process or `.env` project names. A shared project lifecycle fence
serializes service rendering, secret resolution, startup and finalization with
both modes' stop/reset commands, including Dev rebuilds. Reset revokes generated
credentials first and uses a confined Docker helper for foreign-owned state;
partial cleanup failures remain retryable with secrets revoked.
Trusted server handlers receive deeply frozen
`ctx.services.<name>` connections and generated secrets; ACL, browser and
inspection surfaces receive none. Acknowledged bridge mode retains Dev loopback
publication; Container requires managed service DNS or acknowledged host mode.
Unaddressable network modes fail before startup. Hosted orchestration is deferred and
`host push` refuses these declarations. See
[container service configuration](docs/reference/projects-and-configuration.md#declare-a-container-service).
_Avoid_: arbitrary Compose override, forwarded Capsule env

**Bundle**:
The esbuild output — a self-contained JavaScript file with all dependencies inlined. Server bundle (`server.mjs`) and client bundle (`client.js`).
_Avoid_: build (that's the act), artifact (too abstract)

**Bundle pipeline**:
The build-time path that turns a Capsule's server entry, client entry, `sporades.json`, `index.html`, and Server env into the server Bundle and normalized public tree in the Runtime directory. The optional project `public/` directory contributes explicitly unauthenticated regular files at their original paths and bytes through the same pipeline for esbuild and Vite. Dev, Container, and Hosted consumers use this release-owned tree; failed candidates retain the last successful tree.
Node.js container build scripts use the supported `sporades/build` entry point's
`createBundle(projectDir, config)` and copy `paths.serverBundle` and
`staticFiles.publicDir`, then call `releasePublicTreeLease()` in `finally`.
_Avoid_: build system (too broad), compiler (only part of the work), bundler (esbuild is just one adapter inside it)

**Base image**:
The thin Sporades-owned Docker image used by local Container sessions and Hosted Capsules: `ghcr.io/sporades/sporades-base:0.3.0-node24-alpine`. It provides Node 24.22.1 LTS on Alpine 3.23 and the non-root `sporades` runtime user (`10001:10001`) for Hosted Capsules and fallback local execution, known read-only release paths, and the `/app/data` writable data contract. Local Container sessions run as the invoking host UID/GID when available so `.sporades/data` remains normal local user-owned state. Runtime hardening lives in the container lifecycle: read-only root filesystem, hardened `/tmp`, dropped capabilities, Docker's default seccomp profile, `no-new-privileges`, loopback-only Hosted Capsule ports behind Caddy, and Docker labels for Base image version/update policy.
_Avoid_: runtime image, host image

**Runtime directory**:
The `.sporades/` directory in a project. Contains build output (`build/server.mjs`, `build/client.js`), Dev-session SQLite data (`data.db`), uploaded file bytes, local container binding (`binding.json`), remote binding (`remote-binding.json`), and host-push artifacts as needed. Gitignored. Owned by Sporades - the user does not touch it.
_Avoid_: build directory, cache directory

**Container binding**:
A `.sporades/binding.json` file tracking the running local Container session's ID and name. Used by `sporades deploy` to find and replace the existing local container. The current local model supports one container per project - redeploy replaces, does not multiply.
_Avoid_: deploy metadata, container record

**Host server**:
An SSH-reachable machine that runs the remote Sporades hosting stack: Docker, reverse proxying, the remote registry, and Hosted Capsule containers.
_Avoid_: host, server, box

**Host server registry**:
The Host-server-owned state for Hosted Capsule registration, release pointers, route state, and lifecycle metadata. It is remote hosting state rather than Database adapter state; registry writes use Host server safety mechanisms such as locking and atomic replacement instead of DB Transaction boundaries.
_Avoid_: database registry, app table, deployment database

**Capsule data backup**:
An opt-in encrypted restic snapshot of a Hosted Capsule's consistent SQLite data
and uploaded file bytes, with a release/schema/checksum manifest. Host-owned
policy selects a local or HTTPS S3 repository, retention, schedule and freshness
threshold. Create briefly stops the exact container while capturing data; restore
requires a stopped registered destination and explicit confirmation, verifies
content before a journaled replacement and preserves destination Host secrets.
It is distinct from full Host server disaster recovery.
_Avoid_: Host image, release rollback, automatic schema migration

**Host profile**:
A local CLI configuration entry that names a Host server plus a Hosted domain, scheme, remote root, and TLS mode. Used so commands can target a configured hosting destination without repeating connection details.
_Avoid_: host, remote config, environment

**Hosted domain**:
A DNS domain where Capsule subnames resolve to a Host server, such as `example.com`.
_Avoid_: host, hostname, server domain

**Hosted Capsule**:
A Capsule registered on a Hosted domain and managed by a Host server. Registration reserves the Capsule subname and server-side state before any release is pushed.
_Avoid_: deployment, app, remote app

**Agent-operable Hosted Capsule**:
A Hosted Capsule that an agent can safely deploy, observe, diagnose, and recover using structured Sporades commands without scraping logs, manually inspecting SSH state, or guessing across platform failure modes.
_Avoid_: production-ready app, observable deployment

**Capsule subname**:
The DNS-safe name reserved for a Hosted Capsule within a Hosted domain, forming URLs such as `subname.example.com`.
_Avoid_: app name, project name, hostname

**Hosted Capsule unavailable response**:
A Host-server-owned HTTP `503 Service Unavailable` response for a registered Hosted Capsule that has no running container, including no-release, stopped, and failed-start states.
_Avoid_: 404, proxy error, default error page

**Capsule route**:
A generated reverse-proxy route file for one Hosted Capsule's full subdomain and optional custom domain aliases, pointing each hostname either to its running container or to the Hosted Capsule unavailable response. Aliases do not change the Capsule identity or canonical hostedUrl.
Production route files remain root-owned and readable by the Caddy service group
(`0640`), including after replacement or rollback. Bootstrap repairs legacy
access without changing route contents; internal probe/address tokens are not
readable by unrelated users.
_Avoid_: wildcard route, dynamic route, proxy rule

**Edge TLS**:
TLS handled by Cloudflare for a Hosted domain before traffic reaches the Host server.
_Avoid_: app TLS, Caddy TLS

**Automatic TLS**:
Caddy-managed certificate issuance and renewal for a Hosted domain route. This is the default Host profile TLS mode.
_Avoid_: no TLS, self-signed TLS

**Origin certificate**:
The Cloudflare-issued server certificate presented by the Host server to Cloudflare for a Hosted domain when the Host profile uses `cloudflare-origin` TLS mode.
_Avoid_: LetsEncrypt certificate, public certificate

**Hosted domain TLS directory**:
The domain-scoped Host server directory that contains optional preinstalled Cloudflare origin certificate material for a Hosted domain.
_Avoid_: cert folder, SSL directory

**Prerender fragment**:
Trusted static HTML returned by an explicitly configured project render module
during a Vite client build. It is placed in emitted HTML through author markers
or body fallback, bounded by private comments, and carried by the normalized
public tree. It is not SSR, personalized runtime content or hydration.

**Prerender boundary**:
One placed fragment instance. Browser discovery exposes only its configured name
and an idempotent dismissal operation through an opaque snapshot handle. The
Capsule owns the readiness decision; Sporades never dismisses automatically.

**Request-admission quota**:
A deployer-owned `rate-limit` rule that counts a canonical trusted Hosted client
address under a stable rule ID in a monotonic fixed window before Capsule code.
Its combined local table is bounded to 10,000 buckets with deterministic eviction
and aggregate protected health diagnostics. Compatible reloads retain buckets;
process restart resets them. v1 quotas are per-process and allow boundary bursts.
_Avoid_: token bucket, global quota, distributed limiter

**Request-admission evidence**:
Process-owned versioned aggregate counters and sampled redacted decision events
for admission, reload health and quota eviction. Authenticated runtime health,
doctor and Hosted Capsule stats expose active digest and last-known-good health.
Fixed unsigned 64-bit totals and a twenty-event monotonic-minute sample budget
keep hostile traffic from growing retained state or log volume. Evidence never
contains request values or client addresses.
_Avoid_: firewall dashboard, match explanation, per-client metrics

## Server runtime

**sporades/server**:
A runtime context, not just a set of exports. Internally manages the SQLite connection, runtime-owned auth storage, env vars, row-level cache, endpoint routing, file metadata, and app-message fan-out. When imported, it initialises the runtime. `capsule()` registers the app definition (schema, queries, mutations, endpoints, messages) against this runtime. The user never touches the runtime directly.
_Avoid_: server module, server library (it's a living context, not a static library)

**Card identity token**:
A server-only, 43-character base64url HMAC-SHA256 equality token over a Stripe
card fingerprint and payment mode, using a dedicated Sealed Server secret.
Checkout reads and runtime-owned Team Billing capture return only this token or
an explicit non-card/none result. Capsules own trial-ledger uniqueness and
post-Checkout consequences. Key rotation invalidates stored tokens with no v1
dual-key window; wallets may differ per device. HMAC binds key, mode and fingerprint, not account ID; cross-account separation relies on Stripe’s account-scoped fingerprints.
_Avoid_: card fingerprint API, PaymentMethod ID, raw fingerprint

**Stripe payment integration**:
The separately exported server-only `sporades/server/stripe` boundary for Sporades-owned Stripe mechanics. Its server-only `readCheckoutCardIdentity` reads completed payment/setup/subscription Sessions, including trial pending SetupIntents, and returns only a keyed Card identity token or null. Its public contract consists of named payment operations rather than a generic provider request or raw Stripe client. A dormant integration returns `STRIPE_PAYMENTS_DISABLED`; complete activation admits only validated Sealed Server credentials and lets a durable Job create either a Stripe-hosted Checkout Session in an explicit server-owned one-time `payment` or recurring `subscription` mode, or a short-lived Customer Portal Session for an existing Capsule-authorized Customer. Both use stable business idempotency and return bounded validated redirects. The same boundary verifies a Stripe callback signature over the exact bounded request bytes and returns one frozen Verified Stripe event without exposing verification diagnostics.
_Avoid_: Stripe client, payment proxy, browser Stripe SDK

User-level subscription Checkout also admits server-owned `trialDays` (integer
1–90), explicitly collecting a card even with zero due now. Omitting it
preserves ordinary Checkout. The Capsule owns trial eligibility, duplicate-trial
policy, Catalogue authority and entitlements; Team Billing's per-Team trial
reservation remains a separate runtime-owned path.

**Headless Team Billing**:
The optional top-level `teamBilling` Capsule declaration. It is dormant when omitted. When present, it binds stable product keys to distinct exact sandbox/live Stripe Product and Price identities (one legacy Price or a map of recurring intervals per mode, with optional exact default and regional currency amounts), explicit reviewed Customer Portal configurations, and a fixed quantity, the Team's accepted-member count, or an exact Capsule resource count keyed by a usage meter with an optional positive integer floor. Usage hooks run with expiring read-only Capsule data under the Team lifecycle lock; resource transactions acquiring that lock stage prorated durable quantity intent before commit and refuse growth above an optional maximum. Omitting the floor preserves the existing one-seat minimum. Optional per-product `trialDays` (1–90) reserves one dispatched trial Checkout per Team across products; verified `trialing` truth grants that product and exposes `trialEndsAt`, converging through ordinary Subscription updates/deletion. Every operation first requires a current linked administrator of the explicit Team, then invokes the Capsule's `authorize` policy with transaction-bound read-only app data; the policy can inspect exact accepted-member and administrator counts from the same Team lifecycle-locked transaction snapshot; its capability expires when the callback settles and no reusable billing capability is issued. Server-only `getCardIdentity` adds an administrator/read-policy-gated or userless Privileged read of durable card capture after completed Checkout, refreshed by currency handover and removed by erasure. Browser projections exclude it. Pending and unavailable capture never permit a trial. Five automatic generations back off exponentially before stopping as unavailable; generation/read budgets and due times survive restart. Verified provider hints may wake one bounded generation after exhaustion without replenishing the automatic budget. Cancelled/replaced billing stops pending capture early; absent evidence never settles as captured non-card. Capsules own their trial deadline. Sporades owns private Customer, Subscription, operation, observation, replay, durable Checkout, Portal, managed Plan-transition, and Team-seat convergence Jobs, retry, idempotency, configuration attestation, and verified billing-state convergence. Compatible switches within one quantity policy use the reviewed Customer Portal by default; `transitions.allowSamePolicy` also admits them through managed in-place transitions, including retained legacy source keys. Trial switches preserve their end by default; server-only `transitions.endTrial` may end them immediately, and Portal attestation requires matching trial behavior. Cancellation, past-due and external-schedule guards fail closed, and Checkout refuses a non-terminal Subscription; an explicit `resume: true` lifts only the cancellation guard, clearing `cancel_at_period_end` / `cancel_at` in the same update. A payment-action-required transition fails safely with an expiring capability carrying a validated `invoice.stripe.com` hosted-invoice URL, settled done by `customer.subscription.pending_update_applied` and refused by `_expired`, with entitlement unchanged until applied. Transition policy receives the verified source product and interval. Checkout durably selects a configured currency; verified Subscription currency and amount remain billing truth, and transitions preserve that currency. The separate `startCurrencyHandover` collects a payment method with setup Checkout, cancels without proration and creates a replacement anchored at the old period end. A durable paid-through latch preserves entitlement during recovery; non-zero old-currency balances refuse safely. The server-only `validateTeamBillingPriceEvidence` checks saved expanded Prices without provider I/O. `teamBilling.requestPlanTransition(...)` handles fixed-to-Team-counted, Team-counted-to-fixed, or differently floored Team-counted switches by updating the exact Subscription item Price and quantity together. Accepted-member changes commit independently, then stage latest-wins seat intent; a durable per-Team provider lane prevents overlapping provider writes across runtimes, and restart repair reconstructs missing work. Supported Checkout, Subscription, and failed-invoice observations enter the same per-Capsule atomic Stripe fence, validate exact association and catalogue facts, and advance through semantic ratchets and terminal latches; malformed, stale, unknown-catalogue, below-floor, or ambiguous evidence cannot grant entitlement and is reduced to provider-free attention state. The client exposes only closed provider-free product and operation state plus validated, expiring Stripe-hosted URL capabilities. Browser return, Checkout completion alone, and provider acknowledgement never apply entitlement. The Capsule owns all rendered UI, product copy, entitlement mapping, downgrade policy, and other local business rules.
_Avoid_: billing page, Stripe state hook, Customer ID API, app-owned provider bridge

**Team Billing test provider**:
The server-only test export `sporades/testing/stripe` and `sporades stripe-fake`
command run a stateful loopback Stripe protocol subset with catalogue-bound
Checkout, Portal, Subscription updates, erasure discovery/cancellation, faults
and signed callbacks. A separate loopback control origin drives test outcomes.
Deterministic card-label fingerprints, non-card and no-method completion controls support private card capture tests; state snapshots expose fake PaymentMethods for assertions only. It accepts only test keys and literal-loopback webhook targets. Passing tests
establish fake-provider acceptance; real Stripe acceptance stays separate.
Payment-action faults retain applied Price/quantity and store the requested item
in `pending_update` with a hosted `latest_invoice` URL; only explicit successful
payment resolution applies it and emits new entitlement evidence. Expired or
canceled pending updates are discarded.

**Provider-safe Team erasure**:
The durable headless Team Billing operation started by `teamBilling.prepareErasure`. Sporades fences provider work, resolves issued Checkout Sessions exactly, immediately cancels every known or newly discovered live Subscription, and persists only provider-free keyed identity tombstones before `ctx.teamBilling.admitLocalErasure(teamId)` may authorize the Capsule's separate local deletion transaction. It never deletes the Stripe Customer, renders confirmation UI, or exposes provider evidence.
_Avoid_: Stripe Customer deletion, cascade delete, provider cleanup callback, deletion webhook

**Verified Stripe event**:
A bounded server-only value produced only after the official Stripe verifier accepts the exact callback bytes and `Stripe-Signature` header within its five-minute tolerance. It preserves the stable provider Event identity, type, creation time, live/test mode, relevant object identity, and frozen verified provider value. Durable delivery recursively removes `fingerprint` keys from `raw` while preserving PaymentMethod IDs, metadata values and `objectId`; direct signature verification retains its server-only raw provider value. Admission stores it only as one idempotent runtime-owned Privileged Job payload within the retained Capsule database; changing the configured Capsule name does not change that Job identity. Successful delivery with a canonical completion time starts a fixed 30-day payload deadline when that exact deadline fits the canonical four-digit timestamp range, after which the runtime leaves only a non-sensitive terminal replay tombstone. Unresolved Jobs, including legacy successes with absent or malformed completion times and canonical near-ceiling settlements whose deadline is unrepresentable, retain the value and expose only safe retention state through operator inspection. It grants no user, Session, Team, Capsule role, or browser authority and does not itself change Capsule billing state.
_Avoid_: webhook request, payment notification, trusted billing state

**Stripe Event payload tombstone**:
The successful reserved Job row retained after its 30-day raw-payload deadline. It contains lifecycle metadata and the pre-existing digest-only idempotency key, but no Verified Stripe event or handler result. It preserves callback replay admission without re-running the settled Capsule consequence. Failed, exhausted, cancelled, queued, delayed, and running Jobs are unresolved and are not tombstones.
_Avoid_: deleted Job, webhook archive, provider event record

**Stripe-event subscription**:
The optional single Capsule policy handler declared with `stripeEvents: stripeEvent(handler)`. The runtime-owned Stripe Event Job invokes it with a Verified Stripe event under the userless Privileged server role and its existing audit, retry, cancellation, and revocation lifecycle. The handler owns idempotent, order-independent Capsule consequences; unknown event types may be ignored and no app-table subscription, entitlement, access, invoice, Customer, Team, order, export, erasure, or retention state is created automatically. A declared headless Team Billing control plane independently converges its private runtime-owned projection before a legacy handler runs.
_Avoid_: Stripe webhook handler, callback endpoint, billing-state synchronizer

**Atomic Stripe consequence**:
The opt-in `stripeEvent({ consequence: "atomic" }, handler)` policy form. One Job attempt enters a runtime-owned, per-Capsule serialization fence before any app read, then runs the handler's database writes and Job enqueues in one transaction through a narrow userless context. That context may read only the exact accepted-membership count for an explicitly identified Team through `teams.countMembers(teamId)`; it receives no Team identities, directory, administration, or mutation authority. Return commits and dispatches enqueued Jobs afterward; throw, cleanup failure, or pre-commit cancellation rolls back and revokes every captured capability. The legacy Stripe-event subscription remains non-transactional for long-lived cooperative handlers.
An atomic attempt is bounded by the runtime's 30-second claim watchdog. Abort or watchdog expiry revokes the context immediately and forces rollback even when handler code does not cooperate; late handler work cannot commit or retain database or Job authority.
_Avoid_: webhook transaction, provider transaction, exactly-once Stripe delivery

**Built-in payment foundation**:
The ordinary payment scaffolding generated into every new blank Capsule. It starts dormant and includes `server/payments.ts`, `client/payments.ts`, shared payment Job state, named Checkout and Customer Portal Jobs, a bounded known-Job query, an empty server-owned Price catalogue, deny-by-default billing policy seams, a Capsule-owned Customer resolver, and disabled `payments.stripe` project configuration. It is the basis for derived work, not a dedicated payment template, and it neither installs payment UI nor changes non-blank demonstration templates.
_Avoid_: payment template, Stripe demo, billing feature

**Price catalogue**:
The Capsule-owned server declaration that maps stable application Price names to an explicit one-time or subscription mode, a provider Price identity, and a maximum quantity after deliberate activation. The generated catalogue is empty, contains no live identities, and never belongs in browser code.
_Avoid_: product list, Stripe Prices API, client price map

**Payment activation snapshot**:
The immutable Capsule-wide browser view of whether Stripe is active and whether it uses live mode. `createHooks().usePayments()` and framework-neutral `payments.get()` / `payments.subscribe()` expose only `{ stripe: { enabled, livemode, tax: { enabled } } }` from the runtime handshake, defaulting to disabled payments and tax with null mode before confirmation or while disconnected. It contains no provider IDs or credentials and grants no billing authority; Capsules use it to hide dormant Checkout and Customer Portal actions.
_Avoid_: billing entitlement, browser Stripe configuration

**capsule()**:
The initialisation function. Called with the app definition. Registers the schema with SQLite, applies supported schema migrations, configures runtime-owned auth, wires the table API, and registers custom endpoints and message handlers. This is where app bootstrap happens - not an identity function.
_Avoid_: app definition (that's the argument, not the function), config function

**Custom endpoint**:
A Capsule-defined HTTP handler declared with `endpoint({ method, path }, handler)`. Used for integration paths such as webhooks that cannot use the WebSocket client transport. Endpoints receive normal Sporades context plus `ctx.request`.
_Avoid_: REST API (too broad), route handler (confuses it with client routing)

**Endpoint error security headers**:
The server-only `endpointError(headers)` failure facility. Throwing preserves
ordinary endpoint rollback and an opaque error response while retaining only a
bounded security-header allowlist. Endpoint and platform CSP are independent
policies enforced together; nonce injection never relaxes a stricter policy.

**File ingress refusal Job**:
A bounded server-resolved observation requested by a denied Capsule-principal
admission decision. The runtime closes admission's read-only scope, commits one
idempotent Privileged Job in a separate transaction, then denies without reading
multipart bytes. It preserves the ordinary queue's at-least-once delivery and
never grants application writes during admission.

**Capsule MCP bridge**:
The opt-in, runtime-owned `/__sporades/mcp` route (ADR-0059) that serves MCP over stateless Streamable HTTP. Every request, and every operator route under `/__sporades/ops/`, needs the bearer key named by `mcp.keyEnv` in Sealed Server env. Each tool call becomes one HTTP request against the Capsule and returns that response unchanged: operator tools reach log and read-only database routes, and Capsule tools reach Custom endpoints declared with `mcp`. Bridged endpoint requests carry no key or caller credential.
_Avoid_: MCP server (it holds no tool logic), agent API, admin API

**Email provider route**:
A runtime-owned HTTP callback route enabled under `mail.webhooks` for one outbound email provider. It verifies and normalizes provider payloads before the Capsule can observe them, and remains distinct from a Capsule-defined Custom endpoint.
_Avoid_: app webhook, Mailjet handler, email endpoint

**Verified email event**:
A provider-neutral email lifecycle value produced only after an Email provider route verifies a callback and validates one provider event. It includes normalized lifecycle fields plus the exact raw per-event provider JSON; Sporades does not persist either representation by default.
_Avoid_: Mailjet event, delivery row, SMTP response

**Email-event subscription**:
The optional single Capsule handler declared with `emailEvents: emailEvent(handler)`. The consolidated runtime dispatcher invokes it under the Privileged server role for each Verified email event, independent of the provider-specific callback shape.
_Avoid_: provider handler, EventEmitter listener, webhook endpoint

**AI client**:
The server-only, runtime-owned `ctx.ai` interface for OpenAI-compatible model
endpoints, configured by the optional `sporades.json` `ai` block. Capsule code
passes provider-neutral messages and receives a closed result object; wire
formats stay inside runtime adapters. It is dormant while its Sealed Server env
key is unset, never throws or retries, and never logs prompt or response content.
_Avoid_: OpenAI client, LLM SDK, AI provider

**Message handler**:
A Capsule-defined app-message handler declared with `message((ctx, data) => ...)`. Client-origin App messages enter server code through these handlers before any response or fan-out.
_Avoid_: socket listener, raw WebSocket handler

**Job**:
A durable unit of background work owned by a Capsule or by Sporades platform code. Ordinary user Jobs persist the complete bounded Auth context and Session-or-Access-key Credential provenance captured when enqueue commits; they never persist the credential secret, grants, or matched scopes. Jobs run under that historical user actor or the Privileged server role, while resource and Team authorization still uses current state.
_Avoid_: task, worker request, background mutation

**Job queue**:
The runtime-owned background-work surface that stores, runs, retries, and exposes Jobs for a Capsule. It is app-facing where Capsule server code needs to enqueue or inspect Jobs, and platform-facing where Sporades uses the same concept for internal work.
_Avoid_: worker pool, message bus, queue table

**Job state**:
The runtime-owned status view for one known Job, including lifecycle status, attempt counts, timestamps, safe failure or result metadata, execution actor, and user-mode enqueue Credential provenance. It is the inspection surface app code sees instead of raw queue internals.
_Avoid_: queue internals, worker details, job row

Job state progresses through `delayed`, `queued`, `running`, `succeeded`, `failed`, or `cancelled`; only `queued` means ready to run.

**Job provenance**:
The runtime-owned identity of the user or Schedule that requested a Job. Provenance explains why the Job exists but grants neither visibility nor execution authority.
_Avoid_: Job owner, Job actor, enqueuing Session

**Job requeue**:
A deliberate non-terminal Job-handler outcome that keeps the same Job identity and makes another attempt eligible later for an application-determined reason. It is distinct from a failure retry and from enqueueing a new Job.
_Avoid_: retry, replacement Job, recursive enqueue

**Schedule**:
A named Capsule declaration that determines when Sporades should enqueue an ordinary Privileged Job. It owns recurrence and occurrence creation, not Job execution or queue management. A dynamic payload factory may opt into a declaration-owned `payloadVersion`; omission preserves the weaker v0.8.5 source-text identity, which cannot identify captured configuration. Every retained or freshly calculated next-occurrence cursor is either absent or one canonical four-digit UTC instant; malformed retained cursors and startup calculations beyond that domain fail before persistence or timers arm. Enabled active state has a cursor, enabled exhausted state has none, and disabled state is non-exhausted with no cursor. After the final representable occurrence commits, an enabled Schedule is durably exhausted and exposes an absent next occurrence without re-arming a timer; a due final cursor recovered at restart follows `latest` or `skip` before that atomic exhaustion.
_Avoid_: cron job, recurring Job, timer

**Scheduled occurrence**:
One UTC instant produced by one fingerprinted definition and per-publication incarnation of a Schedule. Its complete retained identity binds the Capsule, Schedule name, and UTC instant; its claim-owned durable transition atomically associates a deterministic Job identity, terminal occurrence outcome, and latest Schedule summary when enqueue succeeds. The enabled durable Schedule incarnation is authority, so a stale runtime leaves replacement-owned pending work untouched and stops its local generation. A same-definition upgrade may adopt a wholly legacy pending occurrence written late by an overlapping v0.8.5 runtime; changed, disabled, removed, and later-restored generations never do. Payload calculation itself may be repeated during recovery, but a changed, disabled, or removed generation supersedes its own pending occurrences.
_Avoid_: run, tick, retry

**Job inspection action**:
A runtime-owned operator action that returns bounded safe state for all Jobs in one Capsule to an administrator of its Dev session, Container session, or Host server. It is an internal CLI/runtime operation rather than a Capsule API route or actor-scoped app API.
_Avoid_: Job API route, user Job query, queue-table access

**Lifecycle hooks**:
`init()` and `shutdown()` boundaries on the server runtime. Dev rebuilds currently use a full runtime restart around these boundaries; finer-grained hot reload remains future work.
_Avoid_: start/stop (too generic), lifecycle methods (they're hooks, not methods)

## Field types

Sporades field builders use capitalised names to avoid collisions with TypeScript's `string` and `boolean` primitive type keywords.

**String()**:
A text field. Maps to SQLite `TEXT`. JavaScript `string` ↔ SQLite `TEXT`.
_Avoid_: string() (lowercase — collides with TS keyword)

**Boolean()**:
A boolean field. Maps to SQLite `INTEGER`. JavaScript `true`/`false` ↔ SQLite `1`/`0`. Sporades owns the serialisation/deserialisation — the user never sees `0` or `1`.
_Avoid_: boolean() (lowercase — collides with TS keyword)

**Date()**:
A date/timestamp field. Maps to SQLite `TEXT`. JavaScript/API values are ISO 8601 strings, with JavaScript `Date` values accepted by runtime table APIs and normalised to ISO strings before storage.
_Avoid_: date() (lowercase — collides with the field-builder convention)

**Number()**:
A numeric field. Maps to SQLite numeric storage and JavaScript `number` values.
_Avoid_: number() (lowercase - collides with the field-builder convention)

**Json()**:
A JSON-compatible field for structured values. Sporades owns serialisation and deserialisation between JavaScript values and SQLite storage.
_Avoid_: blob, object field

**Reference()**:
A field that stores a reference to a row in another Capsule table. Reference targets must name an existing table.
_Avoid_: foreign key (too SQL-specific for the authoring API)

## Auto fields

Every table has three managed fields added automatically by Sporades. App code cannot set or update them.

**id**: UUID string (`crypto.randomUUID()`). SQLite `TEXT`.
**createdAt**: ISO 8601 timestamp string. SQLite `TEXT`.
**updatedAt**: ISO 8601 timestamp string. SQLite `TEXT`. Auto-updated on every `update` operation.
_Avoid_: primary key, timestamp fields (these are Sporades-managed, not user-defined)

## Auth

Sporades owns auth entirely on the server side. The client never sees provider SDKs or runtime auth internals.

**Anonymous session**:
A real session created automatically for every visitor. Not a fake guest ID - a persistent account with a session token. Data created anonymously is preserved when the user links an authentication method such as email, Google, Microsoft, Apple, or Facebook.
_Avoid_: guest mode (implies fake/transient — these are real sessions), guest user

**Session token**:
A string stored in `localStorage` on the client and sent on the WebSocket connection. Custom endpoints may also receive it through the `x-sporades-session-token` HTTP header. No auth SDK is bundled into the client.
Session records include lifecycle metadata and expire after 30 days by default. Missing, invalid, or expired tokens resolve to a fresh Anonymous session. Email sign-up and sign-in rotate the current token; provider sign-in refreshes the current token during the OAuth callback.
_Avoid_: auth token, JWT

Missing or invalid ordinary endpoint tokens resolve to a fresh Anonymous session rather than crashing or rejecting the request.

**Sessionless endpoint**:
An explicitly opted-in Custom endpoint declared with `session: "none"`. It receives only `app`, `env`, `services`, `log`, `rateLimit`, `signal` and the bounded ordinary `request`. It skips general Capsule context middleware, credential resolution and the identity-bound endpoint transaction, creating or touching no auth state. Auth guards, multipart ingress, File attachment responses, MCP exposure and runtime-owned provider callbacks are incompatible. HTTP security, admission, body bounds and response/error handling still apply. Omitting `session` preserves ordinary Session behavior.
_Avoid_: guest endpoint, anonymous Session mode

**Linked account**:
A real authentication method, such as email or a supported OAuth provider, linked to an existing Anonymous session. The user's data follows them because the auth method is linked to the existing account, not a new one.
Email sign-up is a single guest-to-linked transition. Already-linked identities receive `REGISTRATION_DENIED`; signup cannot attach another email credential or rewrite their profile. The registration transaction locks the identity and rechecks its current Session before any admission or credential writes.
_Avoid_: upgrade, migration (those are schema concerns, not auth)

**Provider identity**:
A runtime-owned association between one Sporades user and one external authentication provider's stable subject. The `(provider, subject)` pair is the identity key; email, display name, and picture are mutable, nullable profile attributes. One Sporades user may own multiple Provider identities.
_Avoid_: provider email, social user, OAuth profile

**Provider subject**:
The stable, provider-issued identifier for one external identity, such as Google's verified `sub` claim. It is meaningful only together with its provider and does not change when profile email or display details change.
_Avoid_: email key, username, profile ID

**Access key**:
A runtime-owned, user-owned, named credential for scoped programmatic access. Its attribution ID, single User owner, human-readable name, grant expressions, and optional expiry are fixed at issuance; moving automation, renaming it, or changing its authority requires a new key. The name is unique among its owner's current Access keys. Active and expired keys remain current and reserve their names; irrevocably revoked keys are historical and release their names for reuse. A linked, non-guest human User may own one through the current-user lifecycle, while a Service User owns keys issued through the separate `ctx.serviceUsers` lifecycle. It authenticates that exact owner with no greater authority than the User, the key's granted scopes, and Capsule policy allow; it does not create a Team member or Capsule role.
_Avoid_: passwordless login, Session token, unscoped API key, Capsule-owned secret

**Human identity termination**:
The terminal, transaction-bound `ctx.serverAuth.terminateHumanIdentity(userId)` transition (ADR-0057) for one linked human with no Team memberships. Inside an authenticated human Session's Mutation it atomically replaces the user with a non-authenticating tombstone, deletes email credentials, Provider identities, Sessions, OAuth attempts, Reset codes and preferences, and retires current Access keys as `owner-deleted`; later authorized calls return `already-terminated`. The email and provider subject are released for a new identity. It is not an email ban, Team cleanup or external erasure.
_Avoid_: account deletion, unlink, security retirement

**Service User**:
A first-class non-human Sporades User for named automation. It has `ctx.auth.userKind === "service"`, an active-or-disabled lifecycle, and one or more runtime-owned Access keys, but no email, password, OAuth Provider identity, browser Session, or implicit human owner. A current human Session may atomically create one with its initial key, issue or rotate a named key, revoke a key, list safe key metadata, or irreversibly disable the User through `ctx.serviceUsers`. Disabling retires every current key; safe User and key metadata remain for historical attribution. The Capsule owns application roles, Team membership, and resource policy, so a Service User and its scopes never create application authority by themselves.
_Avoid_: shared human account, synthetic Session, provider identity, Capsule-specific credential table

**Access key scope**:
A non-empty, unique, case-sensitive authority label declared centrally in the bundled Capsule definition that limits what an Access key may request. A Capsule may declare at most 1,024 scopes, each no more than 256 UTF-8 bytes. Declarations are concrete strings without `*`; they form the Capsule's canonical scope vocabulary and can change only with the bundled definition, never through runtime management. Immutable Access-key grants are unique expressions that may contain `*` anywhere, matched case-sensitively across the whole declaration at runtime; one key may carry at most 128 expressions, each no more than 256 UTF-8 bytes. Omitted grants normalize to `*`, including against an empty current vocabulary; an explicit empty grant set is invalid, and other issuance expressions must match a current declaration. Newly declared matching scopes deliberately enter existing wildcard grants. Removing a declaration makes matching retained grants inactive without rewriting them; restoring the exact declaration reactivates them. A handler requires concrete declared scopes, all of which must match at least one Access-key grant; omitting requirements means no scope requirement. Credential guards admit any credential kind unless narrowed, and a permitted Session satisfies Access-key scope requirements without grants before ordinary user authorization continues. Scopes only narrow authority where Capsule code explicitly checks them: they neither grant nor automatically map onto ACL, Team, File, or other platform authority. Sporades enforces mechanical matching and snapshots successful admission for the work, while the Capsule developer owns the vocabulary and its correspondence to actual behavior.
_Avoid_: Capsule role, Team application role, ACL rule, permission inference

Custom endpoints may use server-only `ctx.hasAccessKeyScopes(requiredScopes)`
against their captured Access-key admission. It requires a nonempty unique list
of concrete declared scopes, returns false for Sessions or invalid input, and
never substitutes for owner filters or ACL. The opt-in React Todo MCP example
owns its tool registry in Capsule source independently of the operator bridge.

**Access key lifecycle**:
An Access key is active, expired, or revoked. Optional expiry is checked whenever the key authenticates; once crossed, the key cannot be extended, rotated, or revived. Revocation is irreversible, makes the key historical, releases its per-user name, and discards its stored credential material; it may be requested directly or caused by account-recovery password reset, loss of the owner's linked status, or owner deletion. Relinking never revives a key. Lifecycle changes prevent subsequent credential checks but do not cancel work that already passed its credential check. There is no reversible disabled state. Rotation is the sole non-terminal mutation: one atomic secret replacement on an active key that preserves its immutable attribution identity, owner, name, grant expressions, and expiry; the old secret fails every credential check begun after the rotation commits. Expired and revoked records are not automatically pruned; only revoked historical records may be explicitly deleted.
_Avoid_: pause, suspension, reactivation, unrevocation, replacement identity

**Access key management**:
The runtime-owned lifecycle interfaces through which a current linked human User manages only their own keys with `ctx.accessKeys`, or manages Service Users and their keys with `ctx.serviceUsers`, using an interactive current Session. An Access key cannot manage Access keys or Service Users. Capsules render their own management experience over the interfaces rather than receiving a framework-owned page. Service-user calls recheck the Session inside the current transaction; plaintext is returned only by a committed issue or rotation. Inside an explicit audited `ctx.privileged.run(...)`, the separate Privileged projection may list one exact owner's metadata, inspect or revoke an exact key, revoke one exact owner's current keys, and delete revoked history; it cannot issue, rotate, or receive bearer tokens, and cannot create or disable Service Users. The `sporades access-keys` operator commands reach that projection only through a running Dev, Container, or Hosted Capsule using immutable owner/key IDs and the shared generated-Bundle action seam. Read operations require no confirmation; destructive operations require an interactive confirmation or `--yes`, with exact owner-ID confirmation for bulk revocation. `--json` never implies consent, and stopped-Capsule database access is not supported.
Operator action envelopes are strict per-action allowlists that bind returned IDs to the request. The running Capsule derives execution-source attribution from its runtime session, while each Privileged Access-key projection call emits a runtime-owned terminal audit with the exact action and resolved owner/key target; caller-supplied Privileged metadata cannot substitute for it.
_Avoid_: key self-escalation, universal API-key page, operator-issued key, Capsule-owned credential table

**Credential provenance**:
The runtime-owned, request-scoped description of how the current Sporades User authenticated: exactly one Session or one named Access key. It is always present on an ordinary user context and remains distinct from the User actor; `ctx.auth.userKind === "service"` identifies a service actor, while an absent kind preserves the legacy human/Anonymous shape, and `ctx.credential` identifies the exact Session or Access key. Presenting both credential kinds is an authentication error rather than precedence or merged authority. An invalid or malformed Access-key attempt fails without downgrading to Session or Anonymous authority. A credential check snapshots the current User profile and credential metadata for the admitted work; later changes appear on subsequent checks rather than mutating work already admitted. Capsule code may use stable User and Access-key IDs plus captured display names for attribution, while authorization continues to use the owning User together with the key's scopes. Private File reads remain Session-only unless the Capsule declares `files.accessKeys.read`; that opt-in may require concrete central scopes or omit them, and successful Bearer admission then applies the same owner and File ACL rules with frozen Access-key provenance.
_Avoid_: actor override, credential ambiguity, user impersonation

**OAuth attempt**:
A short-lived, single-use runtime record binding one provider authorization request to its Session, exact callback URI, same-origin return URL, nonce, and PKCE verifier. The callback spends the attempt before any provider or account work, including cancellation and failure.
_Avoid_: reusable state, client OAuth session

**Reset code**:
A short-lived, single-use runtime record binding one email credential to one password reset attempt. The code is a selector/verifier pair; the runtime stores the selector and only a hash of the verifier. Verification is repeatable and does not spend the code; confirming a new password spends it, deletes the user's other outstanding Reset codes, and atomically revokes that user's Sessions and all current Access keys.
_Avoid_: reset token, oobCode, magic link (it authorizes a password change, not a sign-in)

**Session provenance**:
The authentication provider recorded on one Session. It reports how that Session authenticated independently of other Sessions or Provider identities linked to the same Sporades user.
_Avoid_: user provider, account type, current linked provider

**User provider label**:
The user-level summary of the most recent authentication write. `anonymous` denotes an unauthenticated guest, including after unlink; `unknown` denotes missing or ambiguous historical identity evidence after label repair. Authenticated users cannot carry `anonymous` or the historical `guest` alias. This summary grants no authority and never replaces Session provenance or the `isAuthenticated` / `isGuest` flags.
_Avoid_: session provider, authentication authority

**Auth transaction**:
The Transaction boundary for one user-visible auth action that touches multiple runtime-owned auth records. Sign-up, sign-in, provider linking, OAuth callback handling, and session rotation should leave auth storage in a known outcome; for example, a failed sign-up must not leave a created user behind, failed session rotation keeps the old Session token valid, and a failed OAuth callback spends its OAuth state so the user restarts the local OAuth flow.
_Avoid_: partial sign-up, orphaned auth row, best-effort auth update

**Current-user preferences**:
A runtime-owned JSON object keyed by the current Sporades user identity. Client code reads it with `preferences.get()` and shallow-merges partial JSON objects with `preferences.update(...)` from `sporades/client`. It is for durable per-user UI and behavior settings and does not appear in Capsule app schema or `ctx.db`.
_Avoid_: preferences table, app settings table, localStorage settings

**Preference transaction**:
The Transaction boundary for one current-user preference update. The runtime reads the existing preferences, applies and validates the accepted patch, saves the next value, and only reports or broadcasts committed preference state.
_Avoid_: optimistic preference broadcast, partial preference update, localStorage preference write

**Capsule role**:
A non-Team Capsule-scoped authorization label is reserved for a distinct demonstrated use case and separate PRD. It must not compete with membership-scoped Team application roles, which belong to the built-in Teams work in Tickets 09–10. It is not the Privileged server role and does not grant platform/runtime authority outside the Capsule.
_Avoid_: global admin, platform admin, root role, Privileged server role, duplicate Team application role

**Team application role**:
A Capsule-declared, membership-scoped domain label. Each identifier must match
`^[a-z][a-z0-9-]{0,31}$` (maximum 32 characters); `admin`, `member`, and the
`sporades-*` prefix are runtime-reserved. It is neither a Team management role
nor Privileged server authority.
_Avoid_: global user role, Team admin, Privileged server role

## Client transport

Sporades is client-framework-agnostic at its internal transport seam, which owns the WebSocket connection, query subscriptions, mutation sending, auth state, and current-user preferences. The public `sporades/client` surface currently exposes that query and mutation behavior through `createHooks`, a React/Preact adapter that takes compatible primitives (`useState`, `useEffect`) and returns ready-to-use hooks (`useQuery`, `useMutation`, `useAuth`). Direct framework-neutral query subscriptions are not yet public. Frameworks with different reactivity models require native adapters over the internal transport seam rather than emulating React hooks.

**Page connection token**:
An opaque, expiring, runtime-minted value injected into each no-store HTML document solely to gate its WebSocket upgrade. It is not a Session credential and grants no Capsule authority. After a socket closes, the same-origin no-store runtime route checks its token: a valid token is retained without extending its TTL, and an invalid token is replaced before reconnecting. The page keeps retrying with capped exponential backoff and jitter. Four attempts without a sustained connection surface a warning, and five continuous healthy minutes reset the backoff. A stalled upgrade times out after ten seconds. The runtime pings each socket every 30 seconds so proxy idle timeouts (such as Cloudflare's 100 seconds) do not close quiet pages, and evicts a peer whose ping is still unanswered at the next heartbeat. The warning notifies live-query consumers and offers an immediate retry while automatic recovery continues.
_Avoid_: Session token, auth token, permanent socket credential

**createHooks**:
A React/Preact adapter factory exported by `sporades/client`. Accepts React/Preact-compatible `{ useState, useEffect }` primitives and returns Sporades hooks bound to that lifecycle model. It is not the framework-neutral transport interface and does not model SolidJS signals, Vue composables, Svelte stores, or other native reactivity systems.
_Avoid_: useQuery (that's what it produces, not what it is), hooks provider

**App message**:
An application-defined message sent over the Sporades client transport. App and server code provide an unprefixed type name; Sporades owns adding and reserving the internal `app.` prefix. Client-origin app messages are always mediated by server code. App messages default to the current user's connected clients; app-wide broadcast is a server-code-only capability. App code uses SDK send/subscribe APIs such as `onMessage().filter(...)`, not raw WebSocket objects.
_Avoid_: raw WebSocket message, custom socket packet, transport frame

**User journey tracker**:
An opt-in Capsule-wide view of what enabled Sporades users, including Anonymous users, are doing across their live client connections. It converts safe navigation and focus signals, explicitly annotated semantic interactions, and manual updates into short-lived Journey state; all connected Capsule clients receive live updates until future Team-based delivery filtering exists.
_Avoid_: presence tracker, user analytics, activity log

**Journey consent**:
The page-runtime decision established by `journey.enable()` that permits manual and automatic Journey publication under a narrowed capture policy. Consent survives an ordinary transport reconnect in the same page runtime, but disablement, auth transition, page reload, or client-runtime replacement clears it. Consent is not a Journey session and creates no session ID by itself.
_Avoid_: Journey session, resume credential, durable consent record

**Journey session**:
One server-owned segment of accepted Journey publication activity, identified by a Journey session ID and attached to its Sporades user ID. It is created lazily on first publication; every new transport connection or configured inactivity gap produces a new session. A user may have multiple simultaneous Journey sessions.
_Avoid_: auth session, browser identity, page consent, durable activity record

**Journey state**:
The latest bounded status and metadata published by one Journey session, buffered until its server-calculated expiry. Expiry removes the state; a later accepted publication reuses the session ID only when it remains on the same connection and inside the configured inactivity interval.
_Avoid_: journey event, durable presence, session record

**Journey signal**:
A privacy-bounded client event that replaces the current Journey state, produced from navigation, focus/visibility changes, an explicitly annotated semantic interaction, or a manual update. Navigation exposes only a normalized pathname or explicit semantic page name; signals never contain URL origin/query/raw hash, form values, raw DOM text, CSS selectors, pointer coordinates, or raw browser payloads.
_Avoid_: clickstream event, DOM event dump, analytics event

**Inactive journey state**:
The derived state of a Sporades user with no unexpired Journey state across their Journey sessions in a Capsule. It is absence of live activity, not a stored Journey state or status event.
_Avoid_: inactive presence record, offline event, persisted inactivity

**Upload call**:
A high-level `sporades/client` operation that accepts a browser file/blob and returns Sporades-owned file metadata. It hides upload URL negotiation and byte transfer details from app code. Uploads are addressed by absolute File path; when no File path is provided, Sporades uses the uploaded file name in the Default File bucket. Passing an array is a convenience that runs single-file uploads sequentially.
_Avoid_: upload URL API, presigned URL flow, storage client

**Upload event**:
An app-facing SDK callback or event for upload progress, completion, or failure. The server may deliver underlying messages over WebSocket, but app code does not subscribe to raw upload WebSocket plumbing.
_Avoid_: upload WebSocket message, raw upload notification, transport event

**File metadata**:
The app-scoped record returned by an Upload call, including the file's absolute File path, stable File ID, and descriptive properties such as size, MIME type, original name, and version. App code stores references to this metadata in its own tables through normal mutations.
_Avoid_: file field, attachment row, upload result

**File metadata transaction**:
The Transaction boundary for file metadata changes during Upload calls, replacement, deletion, and public file URL changes. Browser `files.delete(fileReference)` and server `ctx.files.delete(fileReference)` use this boundary; a server deletion inside a mutation, App message, or Custom endpoint rolls back with that handler transaction. Uploaded file bytes live in Capsule storage, so byte removal is deferred until a surrounding handler transaction commits and other byte side effects that cannot share the database transaction use explicit compensating cleanup when metadata changes fail. Upload completion claims its URL under the metadata transaction before writing a version; losing PUTs never publish or compensate that version. Failed writer compensation finishes before the transaction releases ownership.
_Avoid_: file-byte transaction, storage transaction, best-effort upload metadata

**File version**:
The cache-busting identity of a file's current bytes. Replacing a file preserves the file ID but creates a new version so previously generated URLs cannot keep serving stale content.
_Avoid_: revision, cache token, object generation

**File ID**:
The stable identifier of a file metadata record. File content can change without changing the File ID; content changes create a new File version.
_Avoid_: content ID, object ID, storage key

**File reference**:
Any app/API value that resolves to one live file metadata record, such as a File ID or absolute File path. File operations such as browser `files.delete(fileReference)` and server `ctx.files.delete(fileReference)` accept File references when they only need to identify an existing file.
_Avoid_: storage locator, URL, object key

**File bucket**:
A backend-agnostic storage namespace for uploaded files inside one Capsule. File buckets are conceptual prefixes on absolute File paths and are also the unit that object-storage backends such as MinIO or S3 may map onto concrete storage namespaces. Two Capsules using the same File bucket name do not share files.
_Avoid_: folder, directory, container

**Default File bucket**:
The fallback File bucket name used when a File path does not resolve to an existing or explicitly created File bucket. It is only a storage namespace name, not a special ownership, visibility, or policy boundary.
_Avoid_: user bucket, system bucket, default folder

**File path**:
A unique, absolute, Capsule-scoped logical path for file metadata, with arbitrary depth such as `/users/images/avatars/file-1`. It behaves like a file-system path at the Sporades API and ACL boundary, but it is not a filesystem path or object-storage key; the storage backend decides how File paths map to stored bytes. Writes may opt into creating any missing namespace pieces needed for the path; otherwise unresolved bucket prefixes fall back to the Default File bucket.
_Avoid_: filesystem path, storage path, object key, file location

**Capsule storage**:
The isolated storage boundary for one Capsule's uploaded file bytes and file metadata. Two Capsules do not share files even when they use the same File bucket names; the storage backend decides how that isolation is implemented.
_Avoid_: shared storage, global bucket, app storage

**Object bucket**:
The concrete object-storage bucket/container used by MinIO, S3-compatible storage, or AWS S3 to hold uploaded file bytes. It is backend infrastructure, not the app-facing File bucket shown in File metadata.
_Avoid_: File bucket, folder, directory

**Public file URL**:
A server-managed read URL record for a private uploaded file. It is explicit, has either a TTL or an explicit no-expiry setting, can be revoked before expiry, and does not change the file's private ownership.
_Avoid_: public upload, permanent link, static file path

**File read hook**:
The Capsule's `files.afterRead` function, told about each File read response after it ends. It receives metadata without credentials and an actor-free context, never delays or changes the response, and is best effort: events may be dropped and are not stored.
_Avoid_: download webhook, access log, visitor tracking

## Routing

Sporades does not provide a router. The scaffold template includes a framework-appropriate router (e.g. React Router for React apps) as a template choice. Routing is not a Sporades concern.

## Data

**System table**:
A `sporades` table auto-created in every app's SQLite database. Stores schema version, migration state, and app metadata. Sporades owns it; app code cannot write to it.
_Avoid_: migration table, metadata table

**Schema migration**:
The runtime-owned startup path that compares stored schema metadata with the next Capsule schema. Adding tables and fields is supported as an additive migration; schema changes that rewrite or backfill user data require a Transaction boundary, while removing tables, removing fields, or changing existing field definitions is rejected with a structured error and hint.
_Avoid_: migration version, database version

**Row cache**:
A `Map<rowId, row>` in-memory cache. Rows are cached on read (lazy, per-row) and invalidated on write. SQLite is the source of truth for the running Capsule process.
_Avoid_: table cache (it's row-level, not table-level), data cache

**Database adapter**:
A runtime-owned boundary that maps the Sporades table API, schema migration model, auth storage, file metadata storage, log index, system metadata, and inspection queries onto one database engine's connection behavior and SQL dialect. Code above the Database adapter must remain agnostic to the selected engine. Its method set is engine-agnostic and defined once; a Database engine supplies statement primitives, a Database dialect, and row and value normalization, and no behavioural method body of its own.
_Avoid_: driver (too low-level), ORM, database plugin

**Database dialect**:
The closed set of places where database engines genuinely cannot agree on the text of a statement — identifier quoting, column type mapping, the upsert form, the catalog queries behind listing tables and describing columns, and the strategy for declaring a column an older database may not have. A Database engine answers every entry or fails when its adapter is constructed. A difference that is not one of these entries is not a dialect difference and does not license a per-engine method body.
_Avoid_: SQL flavor, engine quirks, database-specific overrides

**Sporades DB API**:
The engine-agnostic database operation model used by Sporades runtime code. Capsule handlers interact with a runtime instance of this API through `ctx.db`; design discussions may refer to the underlying API as `sporades.db`.
_Avoid_: raw SQL API, database client, ORM

**Transaction boundary**:
The explicit runtime-owned atomicity boundary for related database writes in a Sporades workflow. Multi-write workflows use the Database adapter transaction primitive; single-statement writes may be intentionally outside an explicit boundary when their database-layer atomicity is sufficient.
_Avoid_: wrapping every write, implicit transaction, best-effort write grouping

**Mutation transaction**:
The Transaction boundary owned by mutation execution for one Capsule mutation call. App-table writes from the mutation handler, generated mutation path, mutation hooks, ACL checks, and pending ACL writes share this boundary so the mutation commits or rolls back as one retryable unit.
_Avoid_: nested app transaction, hook transaction, partial mutation commit

**Implicit mutation surface**:
The 0.9.x compatibility dispatch behind undeclared mutation names that describe a table: an `add<Noun>` name inserts into the matching table (`ownerId` becomes the caller, a `text` field takes the first argument, remaining fields take positional arguments or defaults) and an `update<Table><Field>` name updates one such field, each still passing the table's ACL rules before committing and answering `{ ok: true, error: null }` without row data. Declared mutation names always win; a Capsule's `implicitMutations: false` retires the surface so every undeclared name answers the ordinary unknown-mutation refusal before middleware, fallback writes, mutation hooks, or success effects. Omission or `true` keeps the surface; a present non-boolean value fails Capsule validation. It never touches queries, implicit table queries, or server `ctx.db`.
_Avoid_: implicit write (over-broad), auto mutation, table shortcut

**ACL rule**:
An authorization policy declared in Capsule definition code and applied invisibly around the Sporades DB API to accept or reject app-table and file-storage operations. Capsule code continues to use normal `ctx.db` and file APIs rather than calling permission checks directly. ACLs answer whether the current actor may see or change a row or file metadata record; file-specific validation and client-facing upload choices are not ACL concerns. ACLs are allow-by-default when no matching rule is specified; a `write` ACL rule may apply to insert, update, and delete operations unless an operation-specific rule overrides it. Write ACL rules evaluate against previous and next row state where relevant.
_Avoid_: permission helper, manual auth check, database filter

Server-owned app tables may opt into `.acl(acl.privilegedOnly())` (alias
`acl.denyAll()`) from `sporades/server`: ordinary reads are filtered and writes
denied, while explicit audited Privileged execution retains access. Missing
rules keep their existing allow-by-default behavior. Doctor names tables with
missing rules and lists tables without any ACL rules as allow-all without
executing policy functions.

**ACL context**:
A constrained read-only policy context exposed to ACL rules as `ctx.acl`. It provides scoped helpers such as `ctx.acl.db.get()`, `ctx.acl.db.exists()`, `ctx.acl.storage.get()`, `ctx.acl.storage.exists()`, and explicit-Team `ctx.acl.teams` membership, admin, and declared application-role decisions so database and storage ACL rules can check stable resources without exposing normal runtime APIs or allowing writes. Team helpers never choose a current Team, enumerate memberships, or manage membership state.
_Avoid_: ctx.db in ACL, admin client, bypass API

**Trusted read capability**:
An internal, transaction-bound, read-only authority used only by a Sporades-owned transition policy that must decide from Capsule app state hidden by the transition subject's ordinary row ACL. It bypasses app-table ACL evaluation through an unforgeable runtime capability, exposes no runtime-owned tables or mutations, and is revoked when the policy callback settles. Public surfaces remain purpose-specific; Capsule and browser code cannot request a generic ACL bypass.
_Avoid_: Privileged server role, bypassACL API, pending-member role

**Team Join admission policy**:
The optional Capsule `teams.admitJoin` callback that decides whether one already validated, email-matched Join link may create a membership. Sporades invokes it under the Team lifecycle lock with the joining user as subject, the exact accepted-member count, and a Team-Join-purpose trusted read capability. Its decision, Join-link consumption, and membership insertion commit or roll back atomically; it grants no provisional membership or broader authority.
_Avoid_: subscription hook, pending member, billing ACL exception

**Team creation admission policy**:
The opt-in Capsule `teams.admitCreate` callback for additional-Team creation through SDK and server routes. Under the actor's durable lock and transaction it receives the normalized requested name and live creator-Team count, including personal and departed Teams but excluding the candidate. Initial personal-Team bootstrap bypasses it. Its five-second, expiring read-only Capsule database view grants no writes, credentials or broader actor authority; only explicit valid allow permits creation, and failure poisons outer rollback even when caught.
_Avoid_: membership admission, pricing rule, mutation wrapper

**Destructive Team policy**:
The opt-in `teams.authorizeDestructive` Capsule policy. Direct SDK and server Team demotion, removal, leave and deletion consult it after current authorization and final-admin checks under the exact Team lifecycle lock, in the operation transaction. A five-second, expiring read-only Capsule database view can inspect cross-owner responsibility without disclosing it to the caller. Only explicit valid allow commits; refusal poisons the enclosing transaction and stays opaque. All protected responsibility writers take server-only `ctx.teams.lockLifecycle` before app reads/writes, including explicit accepted transfers and atomic Stripe consequences. It retains the lock through outer settlement without granting userless code administrative authority. Provider work runs after commit.
_Avoid_: mutation hook, billing-holder transfer API, provider callback transaction

**Privileged server role**:
A server-only authority for trusted system-owned execution that intentionally runs without a Sporades user identity, such as scheduled Jobs or platform-owned maintenance. It is separate from Capsule roles, app admin users, browser credentials, users, team members, sessions, and accounts.
Its `privilegedCtx.files.delete(fileReference)` operation can delete any exact live Capsule File without current-user ownership or `files.acl.delete` authorization and is therefore distinct from user-scoped `ctx.files.delete(fileReference)`; it remains callback-bound and covered by the Privileged audit lifecycle.
Inside an active audited callback it may inspect one explicit existing Team's accepted-member count, safe member projection, and active Join-link metadata (never the target email), or safely inspect a Join link. It cannot list a current user's Teams, validate an email-bound Join link, or mutate Team state; no Team inspection grants or invents user identity or membership authority. In-flight inspection fails closed if the callback ends or its AbortSignal aborts before a result returns. Unknown or deleted explicit Teams fail as `TEAM_NOT_FOUND`; safe Join-link inspection preserves its invalid-capability result.
_Avoid_: root server role, admin user, superuser account, service account, Capsule role

**Privileged audit event**:
A platform-owned structured JSONL log event for privileged-boundary and comparable security-sensitive runtime activity, including current SSH configuration, lifecycle, and inspection events. It records actor kind, operation, Capsule identity, call site or API surface, correlation identity, target resource kind, outcome, safe error code, and bounded redacted metadata. Capsule app `ctx.log` cannot emit Privileged audit events, and browser/client credentials do not carry privileged authority.
_Avoid_: audit log, security log, admin log

## Configuration

**Telemetry profile**:
A named, operator-owned OTLP/HTTP monitoring connection separate from a Host profile. It contains a destination, TLS trust reference and optional ingestion credential environment reference, never a secret value. Dev selects an explicit session profile before an explicit project binding; absent both, no telemetry is exported.
Native global fetch calls within an active HTTP request have bounded CLIENT spans through response headers. The optional operator-owned `tracePropagationOrigins` list approves at most 32 exact HTTP/HTTPS origins; validated traceparent injection additionally requires caller-selected manual/error redirect mode. The default list is empty. This policy travels with local Container and Host-owned Hosted launch descriptors; it is separate from the export destination and is not a Capsule public API. URLs, headers, bodies, exception text and private identifiers are not exported. Imported fetch clients, node:http/https, response-body streaming and background operations are outside this slice.
Local Container sessions resolve their selection at deploy and carry the non-secret resolved descriptor (or explicit disabled value) in Docker's saved launch environment. CLI Dev builds embed no telemetry selection in their server Bundle, so a Dev rebuild cannot alter a current Container's destination, trust path or enablement on restart. Credential values remain in the Container environment, separate from the descriptor; the Container launch values take precedence over Capsule Server env. For a Container bound by an older CLI without a descriptor version, Dev and Host push preserve the existing mounted `.sporades/build/server.mjs` as found. Dev actions use a private Bundle owned by the Dev session, and Host push archives its fresh candidate Bundle. The binding cannot reveal an older implicit telemetry selection, so these commands do not infer or change it; they cannot restore settings if an earlier build already overwrote the mounted file. Redeploying that Container with the current CLI installs a launch-owned descriptor. A direct programmatic `createBundle` call with a selected `telemetryProfile` can embed telemetry config for a directly run Bundle without a Container launch descriptor; CLI-generated Bundles contain no telemetry selection.
Private Dev action Bundles are created only after the session starts listening. Each records process identity before containing Server env bytes; a later Dev start removes only Bundles whose recorded owner is known to have exited. Ownership-ambiguous directories from older CLI runs are retained and require manual inspection after confirming no Dev session still owns them.
_Avoid_: Host profile, Capsule secret, app telemetry endpoint

**Database request span**:
An internal Database adapter statement or transaction timing interval within a sampled HTTP request or WebSocket operation. SQLite, PostgreSQL and libSQL share the instrumentation boundary. Bounded engine, operation and declared table labels explain database time without SQL text, parameters, rows, connection credentials or exception details. Transaction spans include acquisition wait and callback work; their child statement intervals overlap rather than add to that duration. Telemetry changes no Database adapter authoring, ACL, retry, rollback or transaction ownership contract.
_Avoid_: public adapter hook, SQL profiler, application instrumentation API

**Telemetry pipeline**:
The bounded best-effort path from Capsule SDK through the Host relay and authenticated Monitoring gateway to metric/trace storage. Queue capacity, failed sends, saturation loss and source freshness are operator signals; downstream acceptance is not a delivery guarantee. Missing diagnostics are unknown. Telemetry queues are volatile by default; optional persistent Collector queues require a separate quota-limited filesystem. Inventory's durable outbox is independent of telemetry queues. Business work never waits for Monitoring, and SDK shutdown flush has a 1500 ms bound. See `monitoring/trace/OUTAGES.md`.
_Avoid_: guaranteed delivery, unbounded spool, healthy missing data

**WebSocket operation span**:
An internal SERVER span for one query or mutation execution, including live-query refreshes, with independent operation counts, duration histograms and an accepted-connection gauge. Each execution owns isolated context and completes on success, denial, error or cancellation; refreshes use new roots. A socket and its subscription never own a lifetime trace. Names are runtime-declared and bounded; payloads, credentials, user identities and baggage are excluded. Telemetry changes no authorization, subscription, transaction or reconnection semantics.
_Avoid_: socket-lifetime trace, browser tracing SDK, subscription span

**Hosted Telemetry coverage**:
Connecting a Host to the shared relay selects telemetry for all current and future Hosted Capsules by default. The Host registry stores each Capsule's explicit opt-out. Every start, restart, push and rollback resolves the Host connection and opt-out into a Host-owned launch descriptor. The protected runtime health probe confirms the running configuration; a saved setting alone does not prove instrumentation. Dev and local Container sessions keep their separate opt-in selection. Host `telemetry exports-disable` persists an operator-owned pause for current and future Hosted Capsules without changing individual opt-outs, connection credentials or inventory authority. Deliberate opt-out snapshots reconcile centrally before `remove-agents` removes owned relay/resource agents and the inventory worker. Existing Capsules use ordinary restarts to retire their SDK instrumentation; monitoring maintenance never deletes Capsule data or backend history.
_Avoid_: project-owned Hosted telemetry policy, per-Capsule relay

### Lifecycle inventory

The Host registry supplies versioned expected Capsule identities, lifecycle states
and bare application probe origins to a Host-scoped authenticated Monitoring
interface. A protected Host outbox and independent systemd timer reconcile after
outages/reboots without workstation involvement or monitoring HTTP on Capsule
operation paths. Central acknowledgements persist independently of sender contact;
stopped/deleted/opted-out states change expectations, while disappearance does not.
Manual import/export is recovery only. Probe scheduling and alert delivery remain
separate work. See `docs/reference/lifecycle-inventory.md`.

**sporades.json**:
The project configuration file at the project root. Read by the CLI at startup; relevant pieces passed to the server runtime as a startup argument. The server runtime does not read files. Contains: app name, client framework, enabled auth providers (or legacy auth mode), security and scheduling policy, optional payment configuration, deploy port, optional dev port override.
_Avoid_: config file (too generic — it's the specific project config)

**Stripe payment configuration**:
Optional `cardIdentityKeyEnv` names a dedicated random Sealed Server secret of at least 32 bytes of entropy, distinct from Stripe credentials; names-only diagnostics and optional activation preserve existing Capsules.
The optional `payments.stripe` project configuration. `{ "enabled": false }` is credential-free and dormant. Activation is all-or-nothing and names Sealed Server env keys, the trusted public Capsule origin and callback path outside reserved runtime HTTP namespaces, the pinned Stripe compatibility version, account mode, a bounded provider timeout, and an explicit required `tax: { enabled: boolean }` decision. It never contains secret values or Price identities, and the runtime fails closed before publication when its complete configuration and matching credentials are unavailable. Activation registers one POST callback route after collision checks against Capsule and other provider routes.
_Avoid_: Stripe credentials, payment settings, provider payload

**Scheduling policy**:
The `sporades.json` configuration for Capsule-wide Job Scheduling runtime limits, such as payload-factory timeout. It controls scheduler operation rather than defining individual Schedules.
_Avoid_: Schedule definition, cron config, Job retry policy

**Schedule legacy-adoption lineage**:
Runtime-owned durable upgrade state that records whether a genuine v0.8.5 Schedule may still adopt wholly identity-less pending occurrences from an overlapping old process. Only an uninterrupted same-definition enabled upgrade remains open. Definition change, disablement, removal, or later restoration closes the lineage irreversibly, independently of whether an old writer recreates the Schedule row.
_Avoid_: Schedule generation, occurrence claim, reusable compatibility flag

**Security policy**:
The `sporades.json` configuration that defines Capsule HTTP security posture, including CORS and Content Security Policy defaults and overrides. It is runtime policy, not app business logic.
_Avoid_: security middleware, helmet config

**Config cascade**:
`sporades.json` → CLI flag → default. CLI flags override config values; config values override defaults. Applied to: ports, framework, auth providers, and legacy auth mode.

**Server env**:
A legacy/import-friendly `.env.sporades.server` file at the project root containing server-only environment variables. Sporades still reads it when no Sealed Server env exists and `sporades env import` can migrate it into encrypted Runtime state. Max 64 keys, 64KB total. No `SPORADES_` prefix (reserved).
_Avoid_: environment file, dot-env (implementation detail)

**Required Server env**:
The optional `env` declaration in `sporades.json` opts doctor and Host push into
presence checks for declared keys plus configured SMTP auth, mail webhook and
enabled Stripe env references. Missing/blank values produce one names-only boot
error; `env.failClosed: true` refuses startup. Omitting `env` preserves existing
doctor/push behavior in 0.9.x. Shell env never satisfies Capsule requirements.

**Sealed Server env**:
Encrypted server-only configuration values managed by Sporades, decryptable by configured local or Host keys, delivered to Dev sessions, Container sessions, and Hosted Capsules at runtime, and exposed to Capsule code through `ctx.env`. It is the hardened successor to plaintext Server env files.
_Avoid_: secrets API, vault, encrypted dot-env

## CLI output

**JSON output**:
All CLI commands support `--json`. Output is `{ ok, data, error }` where `error` includes a `hint` field with an actionable suggestion. Errors exit with code 1.
_Avoid_: structured output (too generic)

**JSONL streaming**:
`sporades dev --json` streams JSON Lines to stdout — one JSON object per event (started, rebuild success, rebuild failed). Enables agents to watch for build errors and react in real time.
_Avoid_: streaming output, log lines

**JSONL log stream**:
An append-friendly sequence of JSON log events emitted by the runtime for app and platform behavior. It is distinct from `sporades dev --json`, which streams command lifecycle events.
_Avoid_: text logs, dev JSONL events

**Log payload cap**:
The maximum serialized log envelope budget configured by `logs.payloadMaxBytes`
(or `logging.payloadMaxBytes`). Validation computes its minimum from the actual
Capsule identity and release plus bounded event fields and 256 bytes of redacted
structured data. The configuration guide owns the exact protected shape.
_Avoid_: data-only limit, fixed global minimum

**Log index**:
A bounded SQLite-backed index of recent JSON log events used for structured inspection queries. The JSONL log stream remains the durable append stream, so Log index write failures should degrade inspection rather than roll back app, auth, or file workflows.
_Avoid_: log database, audit log

## Scaffold

**Scaffold**:
The output of `sporades create`. A project directory with server entry, client entry, shared types, index.html, config, and agent instructions. Includes a todo app template that demonstrates the full stack.
_Avoid_: boilerplate, starter (it's a complete project, not a placeholder)

**Scaffold install**:
`sporades create` runs `npm install` for the chosen framework after scaffolding. The user (or agent) does not run `npm install` separately. The project's `package.json` includes the framework dependency and the Sporades CLI as dev dependencies.
_Avoid_: dependency install, setup step


## Additional deployment files

**Deployment file**:
An exact project-relative server resource declared in `sporades.json` under `deploy.files`. The shared `deploy-files.ts` boundary resolves paths, rejects managed-path collisions and symlinks, and snapshots source bytes during the local build. Each file is mounted at the same relative path under `/app`. Dev sessions read the project files directly and never snapshot them. Apps own reading and reloading.
_Avoid_: config mount, extra asset (these are server-side, not public)

**Replacement file**:
A Deployment file with the default `update: "replace"` policy. Its bytes belong to the release, are mounted read-only, and roll back with the release.
_Avoid_: static file, release asset

**Preserved file**:
A Deployment file with `update: "preserve"`. It is seeded once into persistent storage keyed by the SHA-256 of its NFC-normalized logical path, mounted writable, and retains server edits across deployments, restarts, and rollbacks. Removing the declaration or switching policy keeps the inactive copy; declaring it again reuses it. Hosted release history owns each release's manifest, so restart and rollback select the matching mounts.
_Avoid_: persistent config, writable mount

**Attempt journal**:
`deploy-file-attempt.jsonl`, written beside `preserved-files/` before a deployment publishes any seed. It records the attempted release, both Containers, temporary seed paths, and each seed's inode and hash. A surviving journal blocks deploy, stop, restart, remove, and Hosted start, restart, and rollback until `sporades deploy reconcile` or `sporades host reconcile` settles it from the journal alone.
_Avoid_: lock file, deploy log

### SQLite and PostgreSQL resource transactions

An opt-in, server-only `ctx.resources.run/status` boundary for ordinary SQLite and PostgreSQL Jobs, Custom mutations, and Custom endpoints. PostgreSQL verifies the exact ordered resource lock and receipt columns, text types, nullability, absence of extras, primary keys, and absence of every index except the primary-key backing index first; if initialization is needed it publishes both tables or a folded-legacy upgrade in a short separate transaction whose advisory guard remains held through commit. Normal scopes then lock one runtime resource row with `FOR UPDATE NOWAIT`; Jobs lock the exact Job claim, and every scope locks its authorization anchor before the current ACL decision and protected reads. Bootstrap therefore never becomes scope-wide admission or releases a guard before its DDL is visible. Each binds current anchor ACL/Team authorization, application writes, child enqueues, durable notification intents, and an indefinitely retained canonical replay receipt through commit. A lost PostgreSQL COMMIT acknowledgement closes its dedicated connection and callers reconcile after fresh acquisition through the receipt. No resource lease or SMTP fence is introduced. A separate worker reserves and submits one SMTP envelope per recipient after commit; uncertain retries can duplicate receiver acceptance and this is not an exactly-once guarantee. See [the reference](docs/reference/jobs-and-schedules.md#sqlite-resource-transactions-ticket-02).

Resource adapter support is explicit: SQLite is supported, PostgreSQL is supported, and libSQL is unsupported. libSQL `run` and `status` reject with `RESOURCE_ADAPTER_UNSUPPORTED` before callback or receipt work.

Host resource monitoring (#119) uses pinned node_exporter and Caddy Prometheus
scrapes through the private Host relay, with Host pressure and Caddy dashboards.
`host telemetry resources-enable|resources-disable|resources-remove` controls
these sources independently of Capsule runtime exports. New connection and
existing-Host reconciliation share the same installation contract; bootstrap
preserves it. No Docker socket, external container-resource collector, Caddy
OTLP metric exporter or Caddy tracing is required.

Host bootstrap installs a per-domain systemd boot recovery service. It resumes
previously running Hosted Capsules through the existing readiness/route-lock
path after Docker/Caddy startup, while Docker retains bounded `on-failure:3`
crash recovery. Explicitly stopped/failed Capsules remain stopped. The service
is installed by the common manual/automatic Host installation contract. A separate,
inert shutdown observer records healthy container-instance and release evidence
before Docker stops. Recovery uses matching evidence for forced shutdown signals,
never lifetime restart counts alone; OOM and stale evidence cannot authorize it.
A separate five-second systemd timer reconciles eligible already-running instances
after out-of-band Docker restarts. Start and backup resume settle readiness, actual
loopback publication, Caddy and a protected routed probe together. Backup resume
journals survive failed settlement; automatic route repair never starts stopped
containers or overrides deployment/restore journals.

**Request-admission policy generation**:
A deployer-owned v1 JSON policy declared by one `admissionPolicy.path`, seeded and
retained through the deployment journal in isolated `preserved-files/admission/`
storage, mounted read-only at `/run/sporades-admission`. Authorized CLI/Host
publication replaces it atomically; explicit removal uses a durable marker.
The runtime loads a bounded deeply frozen generation before app startup, polls
every two seconds, and keeps the last-known-good generation on hot failure.
Reload health and digest expose no match values. HTTP requests enforce enabled method, exact/segment-prefix pathname, canonical header, query-key and trusted Hosted address/CIDR
conditions with AND semantics before Capsule request code,
with ordered first-match semantics and constant opaque 403 responses. Genuine authenticated
Host controls bypass admission; reserved targets fail generation validation. Address identity
requires one canonical validated IP and the Host-owned boundary capability; public forwarding
headers never independently grant authority. Missing identity fails closed for potentially
applicable address rules. Dev and local Container have no trusted identity, while other rules
continue to operate. IPv4-mapped IPv6 normalizes to IPv4. WebSocket upgrades use
the same complete generation before protocol switching, including `/__sporades/ws`
Capsule traffic; denial stays an opaque HTTP response. HTTP and upgrades share
per-process quota buckets. Reserved GET controls have no WebSocket transport and
never consult policy or count quotas. Generic writable `deploy.files` authority
never applies. See ADR-0054.

### Sender credentials

Operator-local Monitoring stack credentials give a named Host or workstation
unique ingestion authority and, for a Host, a separate exact lifecycle inventory
capability. Protected generations support staged rotation, explicit verified
commit, cancellation and revocation without changing Capsule Sealed Server env.
They grant no dashboard/query or remote administration authority. The gateway
reloads atomic registry snapshots; operator `.env` and legacy connections remain
intact until explicitly migrated. See `docs/reference/sender-credentials.md`.

Host-origin diagnostics separate saved configuration, relay process readiness,
DNS/TLS/authentication, direct OTLP acceptance, relay receiver acceptance and exact
recent relay trace visibility. Operator query authority is ephemeral and independent
of ingestion/inventory; fixed diagnostic lookup returns booleans only. Verified
migration reuses profile resolution and inventory generations, fences stale
preflight, journals activation with rollback/recovery, and reports fresh inventory
and pending Capsule coverage. Old history and old-server expectations remain
operator-owned; no VM or historical database migration is automatic. See
[diagnostics and migration](docs/reference/telemetry-diagnostics.md).

### Error collection and analytics

Opt-in `observability.errors` and `analytics` project config activate runtime-owned
Sentry-envelope diagnostics and Umami/Plausible pageviews. A first-party loader
and same-origin collection tunnel keep provider identities in Server env and
remove query strings/fragments before delivery. Collection is bounded, best
effort and independent of transaction/Job outcomes and OTLP Telemetry profiles.
See [Errors and analytics](docs/reference/errors-and-analytics.md).

**Host-managed observability**:
An opt-in, release-pinned GlitchTip and Umami stack owned by a Host server.
It owns private provisioning credentials, per-Capsule API identities, automatic
TLS routes, health checks and database backups. Registration/connect seals only
declared integrations into local Server env for the normal push flow. Services
may live on a dedicated ops Host; ordinary Capsules remain unchanged.
Protected per-Host `public.json` routing intent can select an exact analytics
hostname independently of the Host/data identity. The generated direct route,
service URLs and Capsule provisioning share that hostname, preserving browser
Host/Origin checks; the hostname remains reserved while the service is disabled.
Protected helper-owned GlitchTip mail configuration supports authenticated implicit
TLS SMTP; publication and web/worker-only apply preserve database and routing
identities. Console-only mail remains the default.
See [Host-managed observability](docs/reference/host-observability.md).
