import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function withTempDir(fn) {
  const dir = await mkdtemp(path.join(tmpdir(), "sporades-types-"));
  try {
    return await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function run(command, args, options = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: { ...process.env, ...options.env },
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("close", (code) => {
      resolve({ code, stdout, stderr });
    });
  });
}

test("sporades api bindings compile representative strict TypeScript app code", async () => {
  await withTempDir(async (dir) => {
    await mkdir(path.join(dir, "node_modules"), { recursive: true });
    await symlink(repoRoot, path.join(dir, "node_modules", "sporades"), "dir");
    await writeFile(
      path.join(dir, "package.json"),
      JSON.stringify({ type: "module", dependencies: { sporades: "file:." } }, null, 2),
    );
    await writeFile(
      path.join(dir, "tsconfig.json"),
      JSON.stringify(
        {
          compilerOptions: {
            strict: true,
            noEmit: true,
            target: "ES2022",
            module: "NodeNext",
            moduleResolution: "NodeNext",
            lib: ["ES2022", "DOM"],
            // Source parity imports need Node globals even when the fixture lives outside the repo.
            types: ["node"],
            typeRoots: [path.join(repoRoot, "node_modules", "@types")],
          },
          include: ["app.ts"],
        },
        null,
        2,
      ),
    );
    await writeFile(
      path.join(dir, "app.ts"),
      `import { Boolean, Date, Json, Number, Reference, String, capsule, emailEvent, endpoint, job, message, mutation, query, requireAuth, requireUserAuth, schedule, stripeEvent, table, type TableApi, type TableDefinition, type ServerEnvConfig } from "sporades/server";
const scopedEndpoint = endpoint({ method: "POST", path: "/scope-check" }, ctx => {
  const scopes = ["todos:read"] as const;
  const allowed: boolean = ctx.hasAccessKeyScopes(scopes);
  const canonical: publicServerApi.EndpointContext = ctx;
  const parity: boolean = canonical.hasAccessKeyScopes(scopes);
  return { body: { allowed, parity } };
});
const publicHealth = endpoint({ method: "GET", path: "/health", session: "none" }, ctx => {
  const restricted: publicServerApi.SessionlessEndpointContext = ctx;
  // @ts-expect-error Sessionless endpoints have no admitted Access key.
  ctx.hasAccessKeyScopes(["todos:read"]);
  const service = ctx.services.embeddings;
  if (service) {
    const url: string = service.url;
    const apiKey: string = service.secrets.apiKey;
    // @ts-expect-error Service URLs are immutable.
    service.url = url;
    // @ts-expect-error Service secrets are immutable.
    service.secrets.apiKey = apiKey;
  }
  // @ts-expect-error The runtime owns the services binding.
  ctx.services = {};

  const keys: Record<keyof typeof restricted, true> = { app: true, env: true, services: true, log: true, rateLimit: true, signal: true, request: true };
  ctx.log.info(ctx.app.publicOrigin);
  ctx.rateLimit("health", { limit: 10, windowMs: 1000 });
  const bytes: Uint8Array = ctx.request.bodyBytes.toUint8Array();
  // @ts-expect-error Sessionless endpoints have no auth capability.
  ctx.auth;
  // @ts-expect-error Sessionless endpoints have no credential capability.
  ctx.credential;
  // @ts-expect-error Sessionless endpoints have no db capability.
  ctx.db;
  // @ts-expect-error Sessionless endpoints have no resources capability.
  ctx.resources;
  // @ts-expect-error Sessionless endpoints have no files capability.
  ctx.files;
  // @ts-expect-error Sessionless endpoints have no teams capability.
  ctx.teams;
  // @ts-expect-error Sessionless endpoints have no teamBilling capability.
  ctx.teamBilling;
  // @ts-expect-error Sessionless endpoints have no payments capability.
  ctx.payments;
  // @ts-expect-error Sessionless endpoints have no jobs capability.
  ctx.jobs;
  // @ts-expect-error Sessionless endpoints have no mail capability.
  ctx.mail;
  // @ts-expect-error Sessionless endpoints have no ai capability.
  ctx.ai;
  // @ts-expect-error Sessionless endpoints have no messages capability.
  ctx.messages;
  // @ts-expect-error Sessionless endpoints have no accessKeys capability.
  ctx.accessKeys;
  // @ts-expect-error Sessionless endpoints have no serviceUsers capability.
  ctx.serviceUsers;
  // @ts-expect-error Sessionless endpoints have no serverAuth capability.
  ctx.serverAuth;
  // @ts-expect-error Sessionless endpoints have no privileged capability.
  ctx.privileged;
  // @ts-expect-error Sessionless endpoints have no lifecycle capability.
  ctx.lifecycle;
  // @ts-expect-error Sessionless endpoints do not have multipart ingress.
  ctx.request.multipart;
  return { status: 200, body: { ok: true, size: bytes.length, keys } };
});
const schemaHealth = publicServerApi.endpointFor({ health: table({ ok: Boolean() }) });
schemaHealth({ method: "GET", path: "/health", session: "none" }, ctx => {
  // @ts-expect-error Schema binding does not add a Database capability to a sessionless endpoint.
  ctx.db.health.all();
  return ctx.request.path;
});
// @ts-expect-error Auth guards are incompatible, even without reading ctx.
endpoint({ method: "GET", path: "/invalid", session: "none" }, requireAuth(() => null));
// @ts-expect-error Schema-bound builders also reject Auth guards.
schemaHealth({ method: "GET", path: "/invalid", session: "none" }, requireAuth(() => null));
// @ts-expect-error Multipart is incompatible with sessionless endpoints.
endpoint({ method: "GET", path: "/invalid", session: "none", body: { multipart: {} } }, () => null);
// @ts-expect-error File attachments are incompatible with sessionless endpoints.
endpoint({ method: "GET", path: "/invalid", session: "none", response: { fileAttachment: true } }, () => null);
// @ts-expect-error MCP exposure is incompatible with sessionless endpoints.
endpoint({ method: "GET", path: "/invalid", session: "none", mcp: true }, () => null);
// @ts-expect-error No other explicit Session mode exists.
endpoint({ method: "GET", path: "/invalid", session: "auto" }, () => null);
capsule({ name: "stateless", schema: { checks: table({ ok: Boolean() }) }, endpoints: { publicHealth } });
const sourceServices: SourceCapsuleServices = {};
const publicServices: publicServerApi.CapsuleServices = sourceServices;
const serverEnvConfig: ServerEnvConfig = { required: ["INTAKE_URL"], failClosed: true };
import * as publicServerApi from "sporades/server";
import { endpointError as sourceEndpointError, type FileIngressAdmissionDecision as SourceIngressDecision, endpoint as sourceEndpoint, endpointFor as sourceEndpointFor, requireAuth as sourceRequireAuth, type CapsuleServices as SourceCapsuleServices } from "${path.relative(dir, path.join(repoRoot, 'src/server.js')).split(path.sep).join('/')}";
const secureError: Error = publicServerApi.endpointError({ "Cache-Control": "no-store", "Content-Security-Policy": "default-src 'none'" });
const sourceSecureError: Error = sourceEndpointError({ Pragma: "no-cache", "Referrer-Policy": "no-referrer" });
// @ts-expect-error Arbitrary error headers are unavailable.
publicServerApi.endpointError({ "Set-Cookie": "secret=yes" });
// @ts-expect-error The source helper has the same allowlist.
sourceEndpointError({ "Content-Length": "0" });
const refusalDecision: publicServerApi.FileIngressAdmissionDecision = { allow: false, refusalJob: { name: "record", payload: { applicationId: "resolved" }, idempotencyKey: "resolved:v1" } };
const sourceRefusal: SourceIngressDecision = refusalDecision;
const publicRefusal: publicServerApi.FileIngressAdmissionDecision = sourceRefusal;
// @ts-expect-error A refusal cannot supply upload authority.
const refusalAuthority: publicServerApi.FileIngressAdmissionDecision = { allow: false, principal: { namespace: "application", key: "key" }, refusalJob: { name: "record", payload: null, idempotencyKey: "resolved" } };
// @ts-expect-error A refusal payload must be JSON.
const refusalPayload: SourceIngressDecision = { allow: false, refusalJob: { name: "record", payload: () => null, idempotencyKey: "resolved" } };
sourceEndpoint({ method: "GET", path: "/source-health", session: "none" }, ctx => {
  // @ts-expect-error Source and shipped bindings both exclude Auth.
  ctx.auth;
  // @ts-expect-error Source and shipped bindings both exclude the Database.
  ctx.db;
  return { body: ctx.app.publicOrigin };
});
// @ts-expect-error The source helper also excludes guarded sessionless handlers.
sourceEndpoint({ method: "GET", path: "/bad", session: "none" }, sourceRequireAuth(() => null));
sourceEndpointFor({})({ method: "GET", path: "/source-health", session: "none" }, ctx => {
  // @ts-expect-error The source builder cannot restore Database authority.
  ctx.db;
  return ctx.request.path;
});
const securityConfig: publicServerApi.SecurityConfig = { csp: { nonce: true, mode: 'enforce', reportTo: '/csp-reports', directives: { 'script-src': ["'self'"] } }, hsts: { maxAgeSeconds: 31536000, includeSubDomains: true, preload: false } };
// @ts-expect-error nonce opt-in is a boolean.
const invalidNonceConfig: publicServerApi.SecurityConfig = { csp: { nonce: 'true' } };
// @ts-expect-error reportTo is a URI string, not a boolean.
const invalidReportConfig: publicServerApi.SecurityConfig = { csp: { reportTo: true } };
const forwardedReports: publicServerApi.SecurityConfig = { csp: { reportTo: 'observability' } };
void securityConfig; void invalidNonceConfig; void invalidReportConfig; void forwardedReports;
const errorCollection: publicServerApi.ObservabilityConfig = { errors: { protocol: "sentry", dsnEnv: "ERROR_DSN", client: true, sampleRate: 0.25 } };
const pageviews: publicServerApi.AnalyticsConfig = { provider: "umami", endpointEnv: "ANALYTICS_ENDPOINT", websiteIdEnv: "WEBSITE_ID", redactQuery: true };
// @ts-expect-error capability URL redaction cannot be disabled.
const unsafePageviews: publicServerApi.AnalyticsConfig = { provider: "plausible", endpointEnv: "URL", websiteIdEnv: "ID", redactQuery: false };
void errorCollection; void pageviews; void unsafePageviews;
const privateSchema = {
  secrets: table({ value: String() }).acl(publicServerApi.acl.privilegedOnly()),
  internal: table({ value: String() }).acl(publicServerApi.acl.denyAll()).unique("value"),
};
capsule({ name: "private-data", schema: privateSchema, queries: {
  secrets: query((ctx) => ctx.db.secrets.all()),
} });
const safeHtml: publicServerApi.Html = publicServerApi.html\`<p title="\${'"<&'}">\${[publicServerApi.html\`<b>nested</b>\`, null, undefined, publicServerApi.html.raw('<br>')]}</p>\`;
const safeMail: publicServerApi.MailSendInput = { to: 'recipient@example.com', subject: 'Welcome', htmlBody: safeHtml };
const resetCopy: publicServerApi.PasswordResetMailOptions = { textBody: 'Reset: {{link}} before {{expiresAt}}', htmlBody: safeHtml };
const escapedText: string = publicServerApi.escapeHtml({ name: 'unknown' });
const renderedHtml: string = globalThis.String(safeHtml);
// @ts-expect-error arbitrary objects are not trusted fragments.
const forgedHtml: publicServerApi.Html = { toString: () => '<b>unsafe</b>' };
void safeMail; void resetCopy; void escapedText; void renderedHtml; void forgedHtml;
const admissionConfig: publicServerApi.AdmissionPolicyConfig = { path: "config/admission.json" };
declare const publicAppContext: publicServerApi.AppContext;
const appPublicOrigin: string = publicAppContext.publicOrigin;
// @ts-expect-error AppContext public origin cannot be reassigned.
publicAppContext.publicOrigin = "https://changed.example.test";
const admissionPolicy: publicServerApi.AdmissionPolicy = { version: 1, rules: [{ id: "blocked-path", enabled: true, conditions: [{ kind: "pathname", exact: "/blocked" }, { kind: "method", value: "GET" }], action: { kind: "deny" } }] };
const quotaPolicy: publicServerApi.AdmissionAction = { kind: "rate-limit", limit: 5, windowMs: 60000 };
// @ts-expect-error future schema versions are not the v1 policy contract.
const futureAdmission: publicServerApi.AdmissionPolicy = { version: 2, rules: [] };
// @ts-expect-error bypass is outside the agreed action vocabulary.
const bypassAdmission: publicServerApi.AdmissionAction = { kind: "allow" };
void admissionConfig; void admissionPolicy; void quotaPolicy; void futureAdmission; void bypassAdmission;

async function aiContract(ctx: publicServerApi.CapsuleContext, privilegedCtx: publicServerApi.PrivilegedContext) {
  const dormant: boolean = ctx.ai.enabled;
  const result: publicServerApi.AiChatResult = await ctx.ai.chat({
    system: "Answer yes or no.",
    messages: [{ role: "user", content: "Is GB123456789 a VAT number?" }],
    maxTokens: 16, timeoutMs: 2000, temperature: 0,
    jsonSchema: { type: "object", properties: { plausible: { type: "boolean" } }, required: ["plausible"], additionalProperties: false },
    provider: { api: "responses", baseUrl: "http://ollama:11434/v1", model: "llama3", apiKey: "local" },
  });
  if (result.ok) {
    const text: string = result.text;
    const total: number | null = result.usage.totalTokens;
    void text; void total; void result.json;
  } else {
    const code: publicServerApi.AiErrorCode = result.code;
    const status: number | undefined = result.status;
    void code; void status;
  }
  // @ts-expect-error system instructions use the separate system field.
  await ctx.ai.chat({ messages: [{ role: "system", content: "x" }] });
  // @ts-expect-error only the two OpenAI-compatible wire APIs are supported.
  await ctx.ai.chat({ messages: [], provider: { api: "completions" } });
  // @ts-expect-error enabled is read-only.
  ctx.ai.enabled = true;
  const privileged: Promise<publicServerApi.AiChatResult> = privilegedCtx.ai.chat({ messages: [{ role: "assistant", content: "x" }] });
  void dormant; void privileged;
}
void aiContract;

async function resourceContract(ctx: publicServerApi.CapsuleContext) {
  const publicOrigin: string = ctx.app.publicOrigin;
  // @ts-expect-error AppContext and its public origin are immutable.
  ctx.app.publicOrigin = "https://changed.example.test";
  const support: publicServerApi.ResourceAdapterSupport = { sqlite: "supported", postgres: "supported", libsql: "unsupported" };
  // @ts-expect-error libSQL resource scopes are explicitly unsupported in v1.
  const inventedLibsqlSupport: publicServerApi.ResourceAdapterSupport = { sqlite: "supported", postgres: "supported", libsql: "supported" };
  void support; void inventedLibsqlSupport;
  const answer = await ctx.resources.run({ resource: { table: "anchors", id: "existing" }, operationId: "stable", input: null }, async scope => {
    const resourceOrigin: string = scope.app.publicOrigin;
    // @ts-expect-error Resource scopes expose the same immutable AppContext.
    scope.app.publicOrigin = "https://changed.example.test";
    await scope.jobs.enqueue("child", null);
    const staged = await scope.notifications.accept({ id: "notice", to: ["recipient@example.com"], subject: "Notice", text: "Body" });
    const stagedState: "staged" = staged.state;
    // @ts-expect-error no provider authority in a resource scope.
    scope.mail.send({});
    // @ts-expect-error no nested privileged authority.
    scope.privileged.run({}, () => null);
    // @ts-expect-error Current-user resource scopes have no userless Team lock.
    scope.teams.lockLifecycle("team-id");
    return { committed: true };
  });
  const checked: boolean = answer.committed;
  const status = await ctx.resources.status({ resource: { table: "anchors", id: "existing" }, operationId: "stable" });
  if (status.state === "committed") status.intents?.[0]?.recipients[0]?.attemptCount.toFixed();
  // @ts-expect-error resource callbacks must return JSON.
  ctx.resources.run({ resource: { table: "anchors", id: "existing" }, operationId: "stable", input: null }, () => new Date());
  return checked;
}

const scheduledTeamLock = job(async (ctx, payload: { teamId: string; day: string }) => {
  return ctx.resources.run({ resource: { table: "teamWorkAnchors", id: payload.teamId }, operationId: payload.day, input: payload }, async scope => {
    const source: import("${path.relative(dir, path.join(repoRoot, 'src/server.js')).split(path.sep).join('/')}").ResourceScope = scope;
    if (!source.teams) throw new Error("Privileged Job required");
    const snapshot = await source.teams.lockLifecycle(payload.teamId);
    // @ts-expect-error The Job-safe Team projection still has no admin methods.
    source.teams.demote(payload.teamId, "member-id");
    return { teamId: snapshot.teamId };
  });
});

function principalAdmission(ctx: publicServerApi.FileIngressAdmissionContext<typeof privateSchema>) {
  const result: publicServerApi.RateLimitResult = ctx.rateLimit("upload:resource", { limit: 2, windowMs: 60000 });
  const alias: (key: string, options: publicServerApi.RateLimitOptions) => publicServerApi.RateLimitResult = ctx.rateLimit;
  // @ts-expect-error admission has no database write authority.
  ctx.db.secrets.insert({ value: "forbidden" });
  // @ts-expect-error admission has no raw adapter authority.
  ctx.db.adapter;
  // @ts-expect-error admission does not acquire actor identity authority.
  ctx.auth;
  // @ts-expect-error limiter parameters remain numeric.
  ctx.rateLimit("upload:resource", { limit: "2", windowMs: 60000 });
  return result.ok && alias("other", { limit: 1, windowMs: 1000 }).ok;
}
const principalFieldsOnly: publicServerApi.FileIngressAdmissionDecision = { allow: true, principal: { namespace: "application", key: "integration" }, allowFiles: false };
const principalUndefinedFiles: publicServerApi.FileIngressAdmissionDecision = { allow: true, principal: { namespace: "application", key: "integration" }, allowFiles: undefined };
// @ts-expect-error principal admission file permission must be a boolean.
const principalInvalidFiles: publicServerApi.FileIngressAdmissionDecision = { allow: true, principal: { namespace: "application", key: "integration" }, allowFiles: "false" };
const fieldsOnlyAdmission: publicServerApi.EndpointMultipartAdmissionDecision = { allow: true, allowFiles: false };
const uploadAdmission: publicServerApi.EndpointMultipartAdmissionDecision = { allow: true, allowFiles: true };
const legacyAdmission: publicServerApi.EndpointMultipartAdmissionDecision = { allow: true };
const undefinedAdmission: publicServerApi.EndpointMultipartAdmissionDecision = { allow: true, allowFiles: undefined };
// @ts-expect-error admission file permission must be a boolean.
const malformedAdmission: publicServerApi.EndpointMultipartAdmissionDecision = { allow: true, allowFiles: "false" };
// @ts-expect-error denial cannot grant file permission.
const deniedAdmission: publicServerApi.EndpointMultipartAdmissionDecision = { allow: false, allowFiles: true };
import { validateTeamBillingPriceEvidence, createStripePaymentIntegration, type StripeCheckoutSessionResult, type StripeCustomerPortalSessionResult, type StripePaymentsDisabledResult, type VerifiedStripeEvent } from "sporades/server/stripe";
import { importLegacyTeamBillingEvidence, type LegacyTeamBillingEvidence, type TeamBillingImportAdapter } from "sporades/server/team-billing-import";
import { accessKeys, auth, createHooks, createInfernoAdapters, createLitControllers, createSolidPrimitives, createSvelteStores, createVueComposables, files, isAuthenticated, journey, mutations, onMessage, payments, preferences, queries, sendMessage, teamBilling, teams, type AccessKeyErrorCode, type JourneyRecord, type PaymentsState } from "sporades/client";

import { auth as emittedAuth } from "${repoRoot}/dist/client.js";
import { type FileUploadError, type FileUploadErrorCode } from "sporades/client";
import { type FileUploadErrorCode as EmittedFileUploadErrorCode } from "${repoRoot}/dist/client.js";
const uploadErrorCode: FileUploadErrorCode = "FILE_MIME_TYPE_MISMATCH";
const emittedUploadErrorCode: EmittedFileUploadErrorCode = uploadErrorCode;
const uploadPolicyError = (error: FileUploadError): FileUploadErrorCode => error.code;
// @ts-expect-error Only the declared upload policy rejection codes belong to this type.
const invalidUploadPolicyError: FileUploadErrorCode = "ANY_ERROR";
import { prerender, type PrerenderBoundary } from "sporades/client";
import { prerender as emittedPrerender } from "${repoRoot}/dist/client.js";
const boundaries: readonly PrerenderBoundary[] = prerender.discover();
for (const boundary of boundaries) { const name: string = boundary.name; boundary.dismiss(); }
prerender.dismiss(); prerender.dismiss("landing"); emittedPrerender.dismiss();
// @ts-expect-error discovery is a readonly snapshot.
boundaries.push(boundaries[0]);
// @ts-expect-error the boundary name is readonly.
boundaries[0].name = "changed";
// @ts-expect-error private DOM nodes are not public handles.
boundaries[0].start;
const ownSessionToken: string | null = auth.sessionToken();
const emittedSessionToken: string | null = emittedAuth.sessionToken();

const importAdapter: TeamBillingImportAdapter = {
  dialect: { name: "sqlite", sql: (statement) => statement },
  exec: async () => {},
  prepare: () => ({ all: async () => [], get: async () => null, run: async () => ({}) }),
  withTransaction: async (run) => await run(importAdapter),
};
const legacyImportEvidence: LegacyTeamBillingEvidence = {
  sourceKey: "type-contract", teamId: "11111111-1111-4111-8111-111111111111", mode: "sandbox",
  providerCustomerId: "cus_typeContract", providerSubscriptionId: "sub_typeContract",
  providerSubscriptionItemId: "si_typeContract", providerPriceId: "price_typeContract",
  productKey: "agency", quantity: 3, state: "active", cancelAtPeriodEnd: false,
  currentPeriodStart: null, currentPeriodEnd: null, providerEventId: "evt_typeContract",
  providerEventType: "customer.subscription.updated", providerEventDigest: "sha256:v1:type-contract",
  providerObservedAt: "2026-08-24T10:00:00.000Z", retainedUntil: "2027-09-28T10:00:00.000Z",
};
importLegacyTeamBillingEvidence(importAdapter, legacyImportEvidence);
const incompleteImportAdapter = {
  dialect: { sql: (statement: string) => statement },
  prepare: importAdapter.prepare,
  withTransaction: importAdapter.withTransaction,
};
// @ts-expect-error import adapters require executable DDL and an explicit engine name.
importLegacyTeamBillingEvidence(incompleteImportAdapter, legacyImportEvidence);

const dormantStripe = createStripePaymentIntegration({ enabled: false });
// @ts-expect-error Lease recovery is an internal runtime/test seam, not Capsule API.
publicServerApi.recoverExpiredJobLeases;
const disabledCheckout: Promise<StripePaymentsDisabledResult> = dormantStripe.createCheckoutSession({});
void disabledCheckout;
// @ts-expect-error Enabled integration requires normalized configuration and named Server env.
createStripePaymentIntegration({ enabled: true });
validateTeamBillingPriceEvidence({ catalogue: {}, mode: "sandbox", evidence: [] }).ok satisfies true;
// @ts-expect-error Evidence validation requires an exact environment.
validateTeamBillingPriceEvidence({ catalogue: {}, mode: "production", evidence: [] });
const enabledStripe = createStripePaymentIntegration({ enabled: true, config: { enabled: true, secretKeyEnv: "STRIPE_SECRET_KEY", webhookSecretEnv: "STRIPE_WEBHOOK_SECRET", publicOrigin: "https://payments.example.test", callbackPath: "/stripe/webhook", tax: { enabled: false }, apiVersion: "2026-08-26.dahlia", livemode: false, requestTimeoutMs: 10000 }, env: { STRIPE_SECRET_KEY: "fixture", STRIPE_WEBHOOK_SECRET: "fixture" } });
const checkout: Promise<StripeCheckoutSessionResult> = enabledStripe.createCheckoutSession({ mode: "payment", priceId: "price_server_owned", quantity: 1, successPath: "/success", cancelPath: "/cancel", idempotencyKey: "capsule:checkout:user:intent", businessReference: "intent-123" });
const subscriptionCheckout: Promise<StripeCheckoutSessionResult> = enabledStripe.createCheckoutSession({ mode: "subscription", priceId: "price_recurring_server_owned", quantity: 1, successPath: "/success", cancelPath: "/cancel", idempotencyKey: "capsule:checkout:user:subscription", businessReference: "subscription-123" });
const trialCheckout: Promise<StripeCheckoutSessionResult> = enabledStripe.createCheckoutSession({ mode: "subscription", priceId: "price_recurring_server_owned", quantity: 1, trialDays: 14, successPath: "/success", cancelPath: "/cancel", idempotencyKey: "capsule:checkout:user:trial", businessReference: "trial-123" });
void trialCheckout;
// @ts-expect-error Trial days belong only to subscription Checkout.
enabledStripe.createCheckoutSession({ mode: "payment", priceId: "price_server_owned", quantity: 1, trialDays: 14, successPath: "/success", cancelPath: "/cancel", idempotencyKey: "capsule:checkout:user:trial", businessReference: "trial-123" });
// @ts-expect-error Trial duration is numeric; runtime also bounds it to integer 1–90.
enabledStripe.createCheckoutSession({ mode: "subscription", priceId: "price_recurring_server_owned", quantity: 1, trialDays: "14", successPath: "/success", cancelPath: "/cancel", idempotencyKey: "capsule:checkout:user:trial", businessReference: "trial-123" });
// @ts-expect-error Callers cannot disable trial card collection.
enabledStripe.createCheckoutSession({ mode: "subscription", priceId: "price_recurring_server_owned", quantity: 1, trialDays: 14, payment_method_collection: "if_required", successPath: "/success", cancelPath: "/cancel", idempotencyKey: "capsule:checkout:user:trial", businessReference: "trial-123" });
const customerPortal: Promise<StripeCustomerPortalSessionResult> = enabledStripe.createCustomerPortalSession({ customerId: "cus_server_owned", returnPath: "/account/billing", idempotencyKey: "capsule:portal:user:intent" });
const verifiedEvent: Promise<VerifiedStripeEvent> = enabledStripe.verifyWebhookEvent({ bodyBytes: new Uint8Array(), signature: "t=1,v1=fixture" });
void checkout;
void subscriptionCheckout;
void customerPortal;
void verifiedEvent;
// @ts-expect-error Checkout mode must be explicit; recurring Prices cannot silently use the one-time default.
enabledStripe.createCheckoutSession({ priceId: "price_server_owned", quantity: 1, successPath: "/success", cancelPath: "/cancel", idempotencyKey: "capsule:checkout:user:intent", businessReference: "intent-123" });
// @ts-expect-error Only Stripe Checkout payment and subscription modes are admitted.
enabledStripe.createCheckoutSession({ mode: "setup", priceId: "price_server_owned", quantity: 1, successPath: "/success", cancelPath: "/cancel", idempotencyKey: "capsule:checkout:user:intent", businessReference: "intent-123" });
// @ts-expect-error Portal callers may not select Stripe configuration or flow authority.
enabledStripe.createCustomerPortalSession({ customerId: "cus_server_owned", returnPath: "/account/billing", idempotencyKey: "capsule:portal:user:intent", configuration: "bpc_browser_owned" });
// @ts-expect-error Webhook callers cannot control the verification clock or tolerance.
enabledStripe.verifyWebhookEvent({ bodyBytes: new Uint8Array(), signature: "t=1,v1=fixture", tolerance: 0 });
// @ts-expect-error The narrow payment boundary does not expose Stripe's generic request surface.
dormantStripe.request("GET", "/v1/customers");
// @ts-expect-error The narrow payment boundary does not expose the underlying Stripe client.
dormantStripe.client;

const uniqueUsers = table({ email: String(), teamId: String() }).unique("email").unique("teamId", "email");
uniqueUsers.fields.email.kind.toUpperCase();
// @ts-expect-error Unique declarations may name only declared table fields.
table({ email: String() }).unique("missing");
// @ts-expect-error A unique declaration needs at least one field.
table({ email: String() }).unique();
const annotatedUniqueUsers: TableDefinition<{ email: ReturnType<typeof String> }> = table({ email: String() });
annotatedUniqueUsers.unique("email");
// @ts-expect-error An exported TableDefinition keeps the non-empty unique declaration contract.
annotatedUniqueUsers.unique();
// @ts-expect-error An exported TableDefinition keeps keys scoped to its declared fields.
annotatedUniqueUsers.unique("missing");

declare const typedUsers: TableApi<{ id: string; createdAt: string; updatedAt: string; email: string; teamId: string }>;
// Even SQLite can queue terminal operations behind another transaction.
// @ts-expect-error A possibly deferred collection must be awaited before mapping.
typedUsers.all().map(user => user.email);
// @ts-expect-error A possibly deferred row must be awaited before reading fields.
typedUsers.get()?.email;
// @ts-expect-error A possibly deferred insert must be awaited before reading fields.
typedUsers.insert({ email: "person@example.test", teamId: "team-a" }).id;
// @ts-expect-error A possibly deferred update must be awaited before reading fields.
typedUsers.update("user-1", { email: "person@example.test" })?.email;
// @ts-expect-error A possibly deferred delete is not a synchronous boolean.
const deletedUser: boolean = typedUsers.delete("user-1");
async function awaitTableOperations() {
  const rows = await typedUsers.all();
  const row = await typedUsers.get();
  const inserted = await typedUsers.insert({ email: "person@example.test", teamId: "team-a" });
  const updated = await typedUsers.update(inserted.id, { email: "new@example.test" });
  const deleted: boolean = await typedUsers.delete(inserted.id);
  return { emails: rows.map(user => user.email), email: row?.email, updated: updated?.email, deleted };
}
void awaitTableOperations;
typedUsers.insertOrIgnore({ email: "person@example.test", teamId: "team-a" }, "email");
const serviceInsertOrIgnoreResult: ReturnType<typeof typedUsers.insertOrIgnore> = Promise.resolve({
  id: "user-1",
  createdAt: "2026-08-16T00:00:00.000Z",
  updatedAt: "2026-08-16T00:00:00.000Z",
  email: "person@example.test",
  teamId: "team-a",
});
async function awaitInsertOrIgnore() {
  const inserted = await typedUsers.insertOrIgnore({ email: "person@example.test", teamId: "team-a" }, "email");
  return inserted?.email ?? null;
}
void serviceInsertOrIgnoreResult;
void awaitInsertOrIgnore;
// v0.8.5 dynamic Schedule payloads retain their legacy source-text identity.
schedule({ expression: "* * * * *", job: "summarise", payload: () => ({ text: "dynamic" }) });
// @ts-expect-error Static Schedule payloads are fingerprinted directly and cannot declare payloadVersion.
schedule({ expression: "* * * * *", job: "summarise", payload: { text: "static" }, payloadVersion: "unused" });
// @ts-expect-error An idempotent insert names at least one conflict field.
typedUsers.insertOrIgnore({ email: "person@example.test" });
// @ts-expect-error Conflict fields are limited to the table row shape.
typedUsers.insertOrIgnore({ email: "person@example.test" }, "missing");
// @ts-expect-error Managed IDs cannot be declared unique or named as insert conflict fields.
typedUsers.insertOrIgnore({ email: "person@example.test" }, "id");
// @ts-expect-error Managed creation timestamps are not insert conflict fields.
typedUsers.insertOrIgnore({ email: "person@example.test" }, "createdAt");
// @ts-expect-error Managed update timestamps are not insert conflict fields.
typedUsers.insertOrIgnore({ email: "person@example.test" }, "updatedAt");

async function lifecycleContract(ctx: publicServerApi.CapsuleContext) {
  const snapshot = await ctx.teams.lockLifecycle("team-id", "recipient-id");
  snapshot.member?.role satisfies "admin" | "member" | undefined;
  // @ts-expect-error snapshots cannot be edited into authority.
  snapshot.teamId = "other-team";
  // @ts-expect-error browsers cannot lock server transactions.
  teams.lockLifecycle("team-id");
}
const atomicLifecycle = stripeEvent({ consequence: "atomic" }, async (ctx) => {
  const snapshot = await ctx.teams.lockLifecycle("team-id", "recipient-id");
  snapshot.member?.role satisfies "admin" | "member" | undefined;
  // @ts-expect-error atomic consequences do not gain membership mutation authority.
  ctx.teams.demote("team-id", "recipient-id");
});
void lifecycleContract; void atomicLifecycle;

const legacyStripeSubscription = stripeEvent(async (ctx, event) => {
  ctx.log.info("legacy Stripe event", event.providerEventId);
  await ctx.db.todos.all();
});
void legacyStripeSubscription;

const app = capsule({
  name: "typed island",
  auth: { reauthentication: { purposes: { sensitive: { maxAgeSeconds: 60 } }, authorize: (ctx) => {
    const publicOrigin: string = ctx.app.publicOrigin;
    // @ts-expect-error Admission app identity is readonly.
    ctx.app.publicOrigin = "https://changed.example.test";
    return Promise.resolve(publicOrigin.startsWith("http"));
  } } },
  accessKeys: { scopes: ["todos:read", "todos:write"] },
  teams: {
    appRoles: ["author", "reviewer"],
    admitCreate: async (ctx, input) => {
      const count: number = input.currentCreatedTeamCount;
      const name: string = input.name;
      const signal: AbortSignal = ctx.signal;
      const origin: string = ctx.app.publicOrigin;
      await ctx.db.todos.where("ownerId", input.actorUserId).all();
      // @ts-expect-error creation policy has no write authority.
      ctx.db.todos.insert({ title: name, ownerId: input.actorUserId });
      // @ts-expect-error creation policy has no Server credentials.
      ctx.env.SECRET;
      // @ts-expect-error creation policy has no Privileged authority.
      ctx.privileged.run({}, () => true);
      // @ts-expect-error creation input is immutable.
      input.currentCreatedTeamCount = 0;
      // @ts-expect-error creation context identity is immutable.
      ctx.app = { publicOrigin: origin };
      void signal;
      return { allow: count < 2 };
    },
    authorizeDestructive: async (ctx, input) => {
      const origin: string = ctx.app.publicOrigin;
      // @ts-expect-error runtime-owned app identity is readonly
      ctx.app = { publicOrigin: origin };
      input.operation satisfies "demote" | "removeMember" | "leave" | "delete";
      input.scope satisfies "team" | "member";
      input.member.role satisfies "admin" | "member";
      const signal: AbortSignal = ctx.signal;
      const rows = await ctx.db.todos.where("ownerId", input.teamId).all();
      // @ts-expect-error the destructive policy is read-only.
      ctx.db.todos.insert({ title: "forbidden", ownerId: input.actorUserId });
      // @ts-expect-error no nested Privileged authority.
      ctx.privileged.run({}, () => true);
      // @ts-expect-error the runtime input is immutable.
      input.member.userId = "another-user";
      void signal;
      return { allow: rows.length === 1 };
    },
    admitJoin: async (ctx, input) => {
      const publicOrigin: string = ctx.app.publicOrigin;
      // @ts-expect-error Admission app identity is readonly.
      ctx.app.publicOrigin = "https://changed.example.test";
      const rowsPromise: Promise<unknown[]> = ctx.db.todos.where("ownerId", input.teamId).all();
      const rowPromise: Promise<unknown> = ctx.db.todos.where("ownerId", input.teamId).get();
      const rows = await rowsPromise;
      await rowPromise;
      const billing = await ctx.teamBilling.get(input.teamId);
      void billing.state;
      if (billing.state === "trialing") { billing.interval?.toUpperCase(); billing.trialEndsAt.toUpperCase(); }
      // @ts-expect-error admission policy data access is transaction-bound and read-only.
      ctx.db.todos.insert({ title: "not allowed", ownerId: input.teamId });
      ctx.log.info("team admission", input.currentMemberCount, input.userId);
      // @ts-expect-error admission receives only transaction-bound data access, auth, env, and logging.
      ctx.teams.list();
      return { allow: rows.length === 0 };
    },
  },
  teamBilling: {
    catalogue: {
      kitchen: {
        trialDays: 14,
        quantity: { kind: "fixed", value: 1 },
        stripe: {
          sandbox: { productId: "prod_kitchen", portalConfigurationId: "bpc_kitchen", prices: { "month:1": { priceId: "price_month", currency: "gbp", unitAmount: 1900, currencyOptions: { usd: { unitAmount: 2900 } } }, "year:1": { priceId: "price_year" } } },
          live: { productId: "prod_live_kitchen", portalConfigurationId: "bpc_live_kitchen", prices: { "month:1": { priceId: "price_live_month" }, "year:1": { priceId: "price_live_year" } } },
        },
      },
      studio: {
        quantity: { kind: "fixed", value: 1 },
        stripe: { sandbox: { productId: "prod_test_studio", priceId: "price_test_studio", portalConfigurationId: "bpc_test_studio" }, live: { productId: "prod_live_studio", priceId: "price_live_studio", portalConfigurationId: "bpc_live_studio" } },
      },
      venues: {
        quantity: { kind: "usage", meter: "maxVenues", minimum: 6, maximum: 50 },
        stripe: { sandbox: { priceId: "price_test_venues" }, live: { priceId: "price_live_venues" } },
      },
      agency: {
        quantity: { kind: "team-members", minimum: 5 },
        stripe: { sandbox: { productId: "prod_test_agency", priceId: "price_test_agency", portalConfigurationId: "bpc_test_agency" }, live: { productId: "prod_live_agency", priceId: "price_live_agency", portalConfigurationId: "bpc_live_agency" } },
      },
    },
    checkout: {
      successPath: "/settings/billing/success",
      cancelPath: "/settings/billing/cancelled",
      continuationTtlSeconds: 600,
    },
    portal: { returnPath: "/settings/billing", continuationTtlSeconds: 600 },
    transitions: { allowSamePolicy: true, endTrial: true },
    usage: async (ctx, input) => {
      const rows = await ctx.db.todos.where("ownerId", input.teamId).all();
      const signal: AbortSignal = ctx.signal;
      // @ts-expect-error Usage reads have no write capability.
      ctx.db.todos.insert({ title: "forbidden" });
      // @ts-expect-error Usage has no current-user or provider authority.
      ctx.auth.userId;
      // @ts-expect-error Usage input is immutable.
      input.teamId = "another-team";
      void signal;
      return { maxVenues: rows.length };
    },
    authorize: async (ctx, input) => {
      const publicOrigin: string = ctx.app.publicOrigin;
      // @ts-expect-error Team Billing app identity is readonly.
      ctx.app.publicOrigin = "https://changed.example.test";
      const rows = await ctx.db.todos.where("ownerId", input.teamId).all();
      input.teamRole satisfies "admin" | "member";
      input.operation satisfies "read" | "checkout" | "portal" | "plan-transition" | "currency-handover" | "erasure";
      input.productKey?.toUpperCase();
      input.interval?.toUpperCase();
      input.currency?.toUpperCase();
      input.fromProductKey?.toUpperCase();
      input.fromInterval?.toUpperCase();
      const counts = await ctx.teams.countMembers(input.teamId);
      const totalCount: number = counts.totalCount;
      const adminCount: number = counts.adminCount;
      const existingConsumer: { totalCount: number } = counts;
      // @ts-expect-error Authority counts are immutable snapshots.
      counts.adminCount = 0;
      // @ts-expect-error Team Billing authority reads are transaction-bound and read-only.
      ctx.db.todos.insert({ title: "not allowed", ownerId: input.teamId });
      // @ts-expect-error Team Billing authority receives no Team management surface.
      ctx.teams.list();
      return { allow: rows.length > 0 };
    },
  },
  files: {
    accessKeys: { read: { scopes: ["todos:read"] } },
    afterRead: async (event, ctx) => {
      const observed: publicServerApi.FileReadEvent = event;
      const seconds: number = observed.response.range ? observed.response.range.end : observed.response.bytesSent;
      ctx.log.info(event.file.path, event.access, event.request.headers["user-agent"], event.request.clientAddress, seconds);
      // @ts-expect-error File read events are immutable.
      event.response.bytesSent = 0;
      // @ts-expect-error File read hooks have no database access.
      ctx.db.todos.all();
      // @ts-expect-error File read hooks have no Privileged access.
      ctx.privileged.run({ reason: "no" }, async () => {});
    },
    acl: {
      upload: async (ctx, meta) => {
        meta.name.toUpperCase();
        meta.mimeType.toUpperCase();
        // @ts-expect-error Upload ACL has no mutable database or privileged capabilities.
        ctx.db.todos.all();
        // @ts-expect-error Upload metadata cannot be mutated by policy code.
        meta.sizeBytes = 1;
        return ctx.auth.isAuthenticated && meta.sizeBytes < 1024;
      },
      read: async ({ file, ctx }) => {
        file.path.toUpperCase();
        const permitted = await ctx.acl.teams.isMember("00000000-0000-4000-8000-000000000000");
        // @ts-expect-error File ACL contexts expose constrained decisions, not mutable Team management.
        ctx.teams.list();
        return permitted;
      },
      publicUrl: ({ file, ctx }) => ctx.acl.teams.isAdmin(file.path.split("/")[2] ?? ""),
      delete: ({ file, ctx }) => ctx.acl.teams.hasRole(file.path.split("/")[2] ?? "", "author"),
    },
  },
  journey: { enabled: true, ttlSeconds: 30, capture: { navigation: true, focus: false } },
  emailEvents: emailEvent(async (ctx, event) => {
    ctx.log.info("email event", event.provider, event.kind, event.providerEventId, event.occurredAt);
    event.correlationId?.toUpperCase();
    event.recipient?.toUpperCase();
    JSON.stringify(event.raw);
    // @ts-expect-error Provider-specific payload fields stay under raw.
    event.Message_GUID;
  }),
  stripeEvents: stripeEvent({ consequence: "atomic" }, async (ctx, event) => {
    const verified: VerifiedStripeEvent = event;
    verified.provider satisfies "stripe";
    verified.providerEventId.toUpperCase();
    verified.type.toUpperCase();
    verified.occurredAt.toUpperCase();
    verified.livemode.valueOf();
    verified.objectId?.toUpperCase();
    JSON.stringify(verified.raw);
    ctx.auth.userId satisfies "__privileged__";
    ctx.signal.throwIfAborted();
    await ctx.db.todos.insert({ title: "atomic observation", ownerId: "system" });
    await ctx.jobs.enqueue("summarise", { text: verified.providerEventId });
    const memberCount: { totalCount: number } = await ctx.teams.countMembers("123e4567-e89b-42d3-a456-426614174000");
    memberCount.totalCount.toFixed();
    // @ts-expect-error Atomic Stripe event handlers receive no HTTP request.
    ctx.request.body;
    // @ts-expect-error Atomic Stripe consequences expose no broader Team authority.
    ctx.teams.list();
    // @ts-expect-error Provider payment operations cannot run inside the app transaction.
    ctx.payments.stripe.enabled;
    // @ts-expect-error SMTP delivery cannot run inside the app transaction.
    ctx.mail.send({ to: "recipient@example.com", subject: "denied", textBody: "denied" });
    // @ts-expect-error Atomic callbacks cannot nest Privileged runs.
    ctx.privileged.run({}, () => undefined);
    // @ts-expect-error Atomic callbacks may enqueue but cannot inspect the queue.
    ctx.jobs.list();
  }),
  jobs: {
    summarise: job(async (ctx, payload) => {
      const fileApi = ctx.files;
      if ("list" in fileApi) {
        const page = await fileApi.list({ createdBefore: new globalThis.Date() });
        if (page.ok) page.data.files[0]?.createdAt.toUpperCase();
      }
      // @ts-expect-error A Job may run as the Privileged server role, which has no ordinary Credential provenance.
      ctx.credential.kind;
      if ("credential" in ctx) ctx.credential.kind satisfies "session" | "access-key";
      const text = typeof payload === "object" && payload !== null && "text" in payload && typeof payload.text === "string" ? payload.text : "";
      await ctx.mail.send({ to: "recipient@example.com", subject: "Job report", textBody: text || "empty" });
      const queued = await ctx.jobs.enqueue("summarise", { text }, { idempotencyKey: text });
      const visible = await ctx.jobs.get(queued.id);
      return { id: visible?.id ?? queued.id };
    }),
  },
  schedules: {
    dynamicSummary: schedule({
      expression: "* * * * *",
      job: "summarise",
      missedRun: "latest",
      payloadVersion: "dynamic-summary-v1",
      payload: async (occurrence, ctx) => {
        occurrence.scheduleName.toUpperCase();
        occurrence.scheduledFor.toUpperCase();
        ctx.signal.throwIfAborted();
        // @ts-expect-error Schedule payload factories do not have direct mail authority.
        await ctx.mail.send({ to: "recipient@example.com", subject: "denied", textBody: "denied" });
        return ctx.privileged.run({ operation: "schedules.payload.read", targetResourceKind: "capsule-db" }, () => ({ text: occurrence.scheduledFor }));
      },
    }),
  },
  schema: {
    users: table({
      name: String(),
    }),
    fileLinks: table({
      fileRef: String(),
    }).acl({
      read: ({ row, ctx }) => ctx.acl.storage.exists("files", row?.fileRef ?? "missing"),
    }),
    todos: table({
      text: String(),
      done: Boolean().default(false),
      effort: Number().default(1),
      dueAt: Date(),
      meta: Json<{ tags: string[] }>().default({ tags: [] }),
      authorId: Reference("users").default(null),
      ownerId: String(),
    }).acl({
      read: async ({ row, ctx }) => {
        const file = await ctx.acl.storage.get("files", "/avatars/profile.png");
        const hasFile = await ctx.acl.storage.exists("files", file?.id ?? "/avatars/profile.png");
        const userExists = await ctx.acl.db.exists("users", row?.authorId ?? "missing");
        const teamMember = await ctx.acl.teams.isMember("00000000-0000-4000-8000-000000000000");
        const teamAdmin = await ctx.acl.teams.isAdmin("00000000-0000-4000-8000-000000000000");
        const teamAuthor = await ctx.acl.teams.hasRole("00000000-0000-4000-8000-000000000000", "author");
        const teamReviewer = await ctx.acl.teams.hasAnyRole("00000000-0000-4000-8000-000000000000", ["author", "reviewer"]);
        // @ts-expect-error Team ACL helpers are decisions, not the mutable Team management API.
        ctx.acl.teams.create("not available in ACL");
        // @ts-expect-error Team ACL role sets must be arrays.
        ctx.acl.teams.hasAnyRole("00000000-0000-4000-8000-000000000000", "author");
        // @ts-expect-error ACL contexts never expose service credentials or URLs.
        ctx.services;
        // @ts-expect-error ACL contexts do not expose the mutable current-user Teams API.
        ctx.teams.list();
        // @ts-expect-error ACL policy contexts cannot start privileged server-role work.
        ctx.privileged.run({ operation: "acl.bad", targetResourceKind: "capsule-db" }, () => true);
        // @ts-expect-error ACL policy contexts cannot send mail.
        ctx.mail.send({ to: "recipient@example.com", subject: "denied", textBody: "denied" });
        if (file) {
          file.bucket.toUpperCase();
          // @ts-expect-error ACL file metadata exposes logical bucket names, not internal bucket row IDs.
          file.bucketId;
        }
        return row?.ownerId === ctx.auth.userId && userExists && hasFile === (file !== null) && file !== null && file.path.startsWith("/") && !teamMember && !teamAdmin && !teamAuthor && !teamReviewer;
      },
      write: async ({ next, previous, ctx }) => {
        await Promise.resolve();
        const ownerId = next?.ownerId ?? previous?.ownerId;
        return ownerId === ctx.auth.userId;
      },
    }),
  },
  middleware: [
    async (ctx) => {
      await Promise.resolve();
      if (ctx.payments?.stripe.enabled) { const taxEnabled: boolean = ctx.payments.stripe.tax.enabled; }
      await ctx.mail.send({ to: "recipient@example.com", subject: "Middleware", textBody: ctx.kind });
      return { ...ctx, requestKind: ctx.kind };
    },
  ],
  queries: {
    sessionGuarded: query(requireAuth({ credentials: ["session"], scopes: ["todos:read"] }, (ctx) => {
      const publicOrigin: string = ctx.app.publicOrigin;
      ctx.credential.kind satisfies "session";
      // @ts-expect-error Session provenance has no Access-key attribution ID.
      ctx.credential.id;
      return ctx.auth.userId;
    })),
    accessKeyGuarded: query(requireAuth({ credentials: ["access-key"] }, (ctx) => {
      ctx.credential.kind satisfies "access-key";
      ctx.credential.id.toUpperCase();
      ctx.credential.name.toUpperCase();
      return ctx.auth.userId;
    })),
    anyCredentialGuarded: query(requireAuth((ctx) => {
      ctx.credential.kind satisfies "session" | "access-key";
      return ctx.auth.userId;
    })),
    todos: query(async (ctx) => {
      // @ts-expect-error Handler app identity is readonly.
      ctx.app.publicOrigin = "https://changed.example.test";
      await ctx.mail.send({ to: "recipient@example.com", subject: "Query", textBody: "Query" });
      return ctx.db.todos
        .where("ownerId", ctx.auth.userId)
        .orderBy("createdAt", "desc")
        .limit(50)
        .all();
    }),
    noOrdinaryScheduleInspection: query((ctx) => {
      // @ts-expect-error Schedule inspection is available only in an active Privileged callback.
      return ctx.schedules.list();
    }),
    asyncTodos: query(async (ctx) => {
      await Promise.resolve();
      return ctx.db.todos.where("ownerId", ctx.auth.userId).all();
    }),
    greetingFor: query((_ctx, name: string, options: { uppercase: boolean }) => {
      return options.uppercase ? name.toUpperCase() : name;
    }),
    ownTeams: query(async (ctx) => {
      const result = await ctx.teams.list();
      const created = await ctx.teams.create("Typed Team");
      const renamed = await ctx.teams.rename(created.team.id, "Renamed Typed Team");
      const members = await ctx.teams.listMembers(renamed.team.id);
      const memberPage = await ctx.teams.listMembers(renamed.team.id, { cursor: members.nextCursor, limit: 25 });
      memberPage.totalCount.valueOf();
      const memberCount = await ctx.teams.countMembers(renamed.team.id);
      memberCount.totalCount.valueOf();
      const roleUpdate = await ctx.teams.updateApplicationRoles(renamed.team.id, members.members[0]?.userId ?? "", { add: ["author"], remove: [] });
      const joinLink = await ctx.teams.validateJoinLink("opaque-join-code");
      const joined = await ctx.teams.join("opaque-join-code");
      const promoted = await ctx.teams.promote(renamed.team.id, members.members[0]?.userId ?? "");
      const demoted = await ctx.teams.demote(renamed.team.id, members.members[0]?.userId ?? "");
      const removed = await ctx.teams.removeMember(renamed.team.id, members.members[0]?.userId ?? "");
      const left = await ctx.teams.leave(renamed.team.id);
      const deleted = await ctx.teams.delete(renamed.team.id);
      return result.teams.map((team) => team.id).concat(renamed.team.id, members.members[0]?.userId ?? "", joinLink.valid ? "valid" : "invalid", joined.team.role, roleUpdate.updated ? "roles" : "", promoted.updated ? "promoted" : "", demoted.updated ? "demoted" : "", removed.removed ? "removed" : "", left.left ? "left" : "", deleted.deleted ? "deleted" : "");
    }),
    ownAccessKeys: query(async (ctx) => {
      const issued = await ctx.accessKeys.issue({
        name: "typed-key",
        grants: ["todos:read"],
        expiresAt: "2099-01-01T00:00:00.000Z",
      });
      issued.token.toUpperCase();
      issued.accessKey.effectiveScopes.map((scope) => scope.toUpperCase());
      const listed = await ctx.accessKeys.list({ status: "active", limit: 25 });
      listed.declaredScopes.map((scope) => scope.toUpperCase());
      listed.nextCursor?.toUpperCase();
      const revoked = await ctx.accessKeys.revoke(issued.accessKey.id);
      const rotated = await ctx.accessKeys.rotate(issued.accessKey.id, { lifecycleRevision: issued.accessKey.lifecycleRevision });
      rotated.token.toUpperCase();
      const deleted = await ctx.accessKeys.delete(revoked.accessKey.id);
      deleted.deleted satisfies true;
      revoked.accessKey.lifecycleRevision.valueOf();
      revoked.accessKey.revocationCause satisfies "owner" | "operator" | "password-reset" | "password-change" | "owner-unlinked" | "owner-deleted" | "service-user-administrator" | "service-user-disabled" | null;
      // @ts-expect-error Access-key grants are immutable after issuance.
      ctx.accessKeys.update(issued.accessKey.id, { grants: ["todos:write"] });
      // @ts-expect-error Access-key status filters are a closed vocabulary.
      await ctx.accessKeys.list({ status: "disabled" });
      return listed.totalCount;
    }),
    privilegedTodos: query(async (ctx) => {
      const rows = await ctx.privileged.run({
        operation: "todos.maintenance.read",
        targetResourceKind: "capsule-db",
        metadata: { reason: "type-test" },
        signal: new AbortController().signal,
      }, async (privilegedCtx) => {
        // @ts-expect-error Privileged callbacks cannot mutate Service-User lifecycle state.
        privilegedCtx.serviceUsers.disable("service-user-id");
        // @ts-expect-error Privileged callbacks cannot revoke human security state.
        privilegedCtx.serverAuth.revokeHumanSecurity("human-user-id");
        // @ts-expect-error Privileged callbacks cannot terminate human identities.
        privilegedCtx.serverAuth.terminateHumanIdentity("human-user-id");
        const privilegedMemberCount = await privilegedCtx.teams.countMembers("00000000-0000-4000-8000-000000000000");
        privilegedMemberCount.totalCount.valueOf();
        const privilegedMembers = await privilegedCtx.teams.listMembers("00000000-0000-4000-8000-000000000000", { limit: 25 });
        privilegedMembers.members[0]?.displayName.toUpperCase();
        const privilegedLinks = await privilegedCtx.teams.listJoinLinks("00000000-0000-4000-8000-000000000000");
        privilegedLinks.links[0]?.expiresAt.toUpperCase();
        // @ts-expect-error Privileged Join-link inspection never exposes the target email.
        privilegedLinks.links[0]?.email.toUpperCase();
        const privilegedLink = await privilegedCtx.teams.inspectJoinLink("opaque-join-code");
        privilegedLink.usable.valueOf();
        const quarantines = await privilegedCtx.teamBilling.listQuarantines({ limit: 25 });
        quarantines.quarantines[0]?.reason.toUpperCase();
        quarantines.quarantines[0]?.teamId?.toUpperCase();
        // @ts-expect-error Quarantine inspection never exposes provider Event IDs.
        quarantines.quarantines[0]?.providerEventId.toUpperCase();
        // @ts-expect-error Privileged work cannot infer a current user's Team list.
        privilegedCtx.teams.list();
        // @ts-expect-error Privileged work cannot validate an email-bound Join link.
        privilegedCtx.teams.validateJoinLink("opaque-join-code");
        // @ts-expect-error Privileged work cannot mutate Team state.
        privilegedCtx.teams.create("Forbidden Team");
        privilegedCtx.auth.userId satisfies "__privileged__";
        const allJobs = await privilegedCtx.jobs.list();
        await privilegedCtx.mail.send({
          to: "recipient@example.com",
          subject: "Privileged report",
          textBody: "Ready",
        });
        allJobs.nextCursor?.toUpperCase();
        const schedules = await privilegedCtx.schedules.list();
        schedules[0]?.name.toUpperCase();
        const oneSchedule = await privilegedCtx.schedules.get("dynamicSummary");
        oneSchedule?.latestOccurrence?.scheduledFor.toUpperCase();
        const page = await privilegedCtx.files.list({ createdBefore: new globalThis.Date(), cursor: null });
        if (page.ok) {
          page.data.cursor?.toUpperCase();
          page.data.files[0]?.createdAt.toUpperCase();
          page.data.files[0]?.ownerId.toUpperCase();
        }
        const fileUrl = await privilegedCtx.files.url("/reports/private.txt");
        if (fileUrl.ok) {
          fileUrl.data.url.toUpperCase();
          fileUrl.data.file.ownerId.toUpperCase();
        }
        const publicFileUrl = await privilegedCtx.files.createPublicUrl("/reports/private.txt", { ttlSeconds: 600 });
        if (publicFileUrl.ok) {
          publicFileUrl.data.publicUrl.fileId.toUpperCase();
        }
        const privilegedDeletedFile = await privilegedCtx.files.delete("/reports/obsolete.txt");
        if (privilegedDeletedFile.ok) {
          privilegedDeletedFile.data.file.id.toUpperCase();
          // @ts-expect-error Privileged deletion returns its File inside the structured data envelope.
          privilegedDeletedFile.data.id.toUpperCase();
        }
        return privilegedCtx.db.todos.all();
      });
      return rows.length;
    }),
  },
  mutations: {
    manageServiceUsers: mutation(async (ctx) => {
      const created = await ctx.serviceUsers.create({
        displayName: "Typed service User",
        accessKey: { name: "production", grants: ["todos:read"] },
      });
      created.serviceUser.status satisfies "active" | "disabled";
      created.token.toUpperCase();
      const issued = await ctx.serviceUsers.issueAccessKey(created.serviceUser.id, { name: "staging", grants: ["todos:read"] });
      const listed = await ctx.serviceUsers.listAccessKeys(created.serviceUser.id, { status: "active" });
      const rotated = await ctx.serviceUsers.rotateAccessKey(created.serviceUser.id, issued.accessKey.id, { lifecycleRevision: issued.accessKey.lifecycleRevision });
      rotated.token.toUpperCase();
      await ctx.serviceUsers.revokeAccessKey(created.serviceUser.id, issued.accessKey.id);
      const disabled = await ctx.serviceUsers.disable(created.serviceUser.id);
      disabled.revokedCount.valueOf();
      // @ts-expect-error service Users always require an initial Access key.
      await ctx.serviceUsers.create({ displayName: "Incomplete" });
      // @ts-expect-error service-User identity fields cannot be supplied by Capsule code.
      await ctx.serviceUsers.create({ displayName: "Forged", email: "bot@example.test", accessKey: { name: "bad" } });
      return listed.totalCount;
    }),
    changePassword: mutation(requireAuth({ linked: true, credentials: ["session"], reauthentication: "change-password" }, (ctx: publicServerApi.CapsuleContext) => {
      const operation = ctx.serverAuth.reserveChangeEmailPassword("human@example.test", "current-password", "replacement-password");
      // @ts-expect-error a password change requires the current password and replacement.
      ctx.serverAuth.reserveChangeEmailPassword("human@example.test", "replacement-password");
      return ctx.lifecycle.continue(operation, (result) => {
        result.ok satisfies true;
        // @ts-expect-error the result exposes no credential or Session material.
        result.sessionToken.toUpperCase();
        return result;
      });
    })),
    closeAccount: mutation(async (ctx) => {
      const direct = await ctx.serverAuth.terminateHumanIdentity("human-user-id");
      direct.status satisfies "terminated" | "already-terminated";
      // @ts-expect-error termination results carry no revocation counts or profile data.
      direct.revokedSessionCount.valueOf();
      const reservation = ctx.serverAuth.reserveTerminateHumanIdentity(ctx.auth.userId);
      return ctx.lifecycle.continue(reservation, (result) => {
        result.userId.toUpperCase();
        return result.status;
      });
    }),
    addTodo: mutation(async (ctx, text) => {
      await Promise.resolve();
      const me = requireAuth(ctx);
      me.userId.toUpperCase();
      requireUserAuth(ctx).userId.toUpperCase();
      (await ctx.teamBilling.admitLocalErasure("00000000-0000-4000-8000-000000000000")).allowed.valueOf();
      (await ctx.teamBilling.get("00000000-0000-4000-8000-000000000000")).state.toUpperCase();
      const linkedUser = requireAuth(ctx, { linked: true });
      linkedUser.isGuest.valueOf();
      // @ts-expect-error requireAuth options accept a boolean linked flag only.
      requireAuth(ctx, { linked: "yes" });
      ctx.log.info("adding", text.trim());
      await ctx.mail.send({
        to: [{ email: "recipient@example.com", name: "Recipient" }],
        cc: "copy@example.com",
        subject: "Todo added",
        textBody: text,
        provider: { trace: "types" },
      });
      // @ts-expect-error Listing is available only within an active Privileged callback.
      ctx.files.list();
      const deletedFile = await ctx.files.delete("/reports/obsolete.txt");
      deletedFile.id.toUpperCase();
      deletedFile.bucket.toUpperCase();
      return ctx.db.todos.insert({
        text: text.trim(),
        ownerId: ctx.auth.userId,
        dueAt: new globalThis.Date(),
        meta: { tags: ["typed"] },
        authorId: null,
      });
    }),
  },
  endpoints: {
    ping: endpoint({ method: "GET", path: "/ping" }, async (ctx) => {
      await Promise.resolve();
      await ctx.mail.send({ to: "recipient@example.com", subject: "Ping", htmlBody: "<p>Ping</p>" });
      (await ctx.files.delete("/reports/obsolete.txt")).version.toUpperCase();
      const bodyBytes = ctx.request.bodyBytes;
      const bodyCopy: Uint8Array = bodyBytes.toUint8Array();
      bodyBytes.byteLength satisfies number;
      bodyBytes.length satisfies number;
      bodyBytes.at(0)?.toFixed();
      for (const byte of bodyBytes) byte.toFixed();
      bodyCopy.fill(0);
      // @ts-expect-error endpoint body bytes expose no mutable indexed storage.
      bodyBytes[0] = 0;
      // @ts-expect-error endpoint body bytes expose no mutating typed-array methods.
      bodyBytes.set([0]);
      return {
        path: ctx.request.path,
        userId: requireAuth(ctx).userId,
        count: (await ctx.db.todos.all()).length,
      };
    }),
    guarded: endpoint({ method: "GET", path: "/guarded" }, requireAuth({ credentials: ["session"] }, (ctx) => ({
      status: 200,
      body: ctx.request.method + ":" + ctx.credential.kind,
    }))),
    attachment: endpoint({ method: "GET", path: "/attachment", response: { fileAttachment: true } }, async (ctx) => {
      await ctx.files.delete("/reports/obsolete.txt");
      return ctx.files.attachment({ id: "file-id", version: "exact-version" }, { filename: "report.pdf" });
    }),
    undeclaredAttachment: endpoint({ method: "GET", path: "/undeclared-attachment" }, (ctx) => {
      // @ts-expect-error attachment responses require the explicit endpoint response declaration.
      return ctx.files.attachment({ id: "file-id", version: "exact-version" }, { filename: "report.pdf" });
    }),
  },
  messages: {
    typing: message(async (ctx, data) => {
      await ctx.mail.send({ to: "recipient@example.com", subject: "Message", textBody: "Typing" });
      await ctx.privileged.run({
        operation: "messages.auditTyping",
        targetResourceKind: "capsule-db",
      }, async (privilegedCtx) => (await privilegedCtx.db.todos.all()).length);
      const sentToClients: number = ctx.messages.send({ type: "typing", data, scope: "currentUser" });
      return { ok: true, sentToClients };
    }),
  },
  hooks: {
    beforeMutation: [
      async ({ ctx, name, args }) => {
        await Promise.resolve();
        await ctx.mail.send({ to: "recipient@example.com", subject: "Before hook", textBody: name });
        await ctx.privileged.run({ operation: "hooks.beforeMutation", targetResourceKind: "capsule-db" }, () => undefined);
        ctx.log.info("before", name, args.length);
      },
    ],
    afterMutation: [
      async ({ ctx, result }) => {
        await Promise.resolve();
        await ctx.mail.send({ to: "recipient@example.com", subject: "After hook", textBody: globalThis.String(result?.ok) });
        ctx.log.info("after", result?.ok);
      },
    ],
    init: async (ctx) => {
      await ctx.mail.send({ to: "recipient@example.com", subject: "Init", textBody: "Init" });
      // @ts-expect-error userless lifecycle hooks have no user-scoped File authority.
      ctx.files.delete("file-id");
    },
    shutdown: async (ctx) => {
      await ctx.mail.send({ to: "recipient@example.com", subject: "Shutdown", textBody: "Shutdown" });
      // @ts-expect-error userless lifecycle hooks have no user-scoped File authority.
      ctx.files.delete("file-id");
    },
  },
});

const guarded = requireAuth((ctx) => ctx.credential.kind);
// @ts-expect-error Auth guard branding is type-only and not a public runtime property.
guarded.__sporadesAuthGuardedHandler;
// @ts-expect-error Unguarded handlers cannot use an incompatible query context.
query((ctx: { nope: number }) => ctx.nope);
// @ts-expect-error Unguarded handlers cannot use an incompatible Custom-endpoint context.
endpoint({ method: "GET", path: "/invalid-context" }, (ctx: { nope: number }) => ctx.nope);

const hooks = createHooks({
  useState<State>(initial: State | (() => State)): [State, (nextState: State) => void] {
    return [initial as State, () => {}];
  },
  useEffect() {},
});

const todos = hooks.useQuery<Array<{ id: string; text: string }>>("todos");
todos.data?.map((todo) => todo.text.toUpperCase());
hooks.useMutation("addTodo").run("Ship the types");
hooks.useAuth().signIn("google");
const paymentState: PaymentsState = hooks.usePayments();
paymentState.stripe.enabled satisfies boolean;
paymentState.stripe.livemode satisfies boolean | null;
// @ts-expect-error Payment snapshots are read-only.
paymentState.stripe.enabled = true;
// @ts-expect-error Provider identities never belong to the browser activation contract.
paymentState.stripe.customerId;
payments.get().then(result => result.data?.stripe.livemode);
payments.get().then(result => { const taxEnabled: boolean | undefined = result.data?.stripe.tax.enabled; });
payments.subscribe(state => state.stripe.enabled).unsubscribe();
const vue = createVueComposables({
  reactive<State extends object>(state: State): State { return state; },
  onScopeDispose(cleanup) { void cleanup; },
});
vue.useQuery<Array<{ id: string; text: string }>>("todos").data?.map((todo) => todo.text.toUpperCase());
const vueMutation = vue.useMutation<{ id: string }>("addTodo");
vueMutation.run("Ship Vue types");
vueMutation.data?.id.toUpperCase();
vue.useAuth().signOut();
const solid = createSolidPrimitives({
  createSignal<State>(initial: State): [() => State, (next: State | ((current: State) => State)) => State] {
    let value = initial;
    return [() => value, (next) => value = typeof next === "function" ? (next as (current: State) => State)(value) : next];
  },
  onCleanup(cleanup) { void cleanup; },
});
solid.createQuery<Array<{ id: string }>>("todos")().data?.map((todo) => todo.id);
const solidMutation = solid.createMutation<{ id: string }>("addTodo");
solidMutation.run("Ship Solid types");
solidMutation.state().data?.id.toUpperCase();
solid.createAuth().state().auth?.userId.toUpperCase();
const litHost = { addController() {}, requestUpdate() {} };
const lit = createLitControllers();
lit.queryController<Array<{ id: string }>>(litHost, "todos").state.data?.map((todo) => todo.id);
lit.mutationController<{ id: string }>(litHost, "addTodo").run("Ship Lit types");
lit.authController(litHost).state.auth?.userId.toUpperCase();
const infernoHost = { forceUpdate() {} };
const inferno = createInfernoAdapters();
const infernoQuery = inferno.queryAdapter<Array<{ id: string }>>(infernoHost, "todos");
infernoQuery.componentDidMount(); infernoQuery.state.data?.map((todo) => todo.id); infernoQuery.componentWillUnmount();
inferno.mutationAdapter<{ id: string }>(infernoHost, "addTodo").run("Ship Inferno types");
inferno.authAdapter(infernoHost).state.auth?.userId.toUpperCase();
const svelte = createSvelteStores();
const stopSvelteQuery = svelte.queryStore<Array<{ id: string }>>("todos").subscribe((state) => state.data?.map((todo) => todo.id));
svelte.mutationStore<{ id: string }>("addTodo").run("Ship Svelte types");
svelte.authStore().subscribe((state) => state.isAuthenticated());
stopSvelteQuery();
const querySubscription = queries.subscribe<Array<{ id: string; text: string }>>("todos", (state) => {
  state.data?.map((todo) => todo.text.toUpperCase());
  state.error?.message.toUpperCase();
  state.loading.valueOf();
});
querySubscription.unsubscribe();
mutations.run("addTodo", "Ship the framework-neutral types").then((result) => result.error?.message);
auth.get().then((result) => result.data?.auth?.userId);
const authSubscription = auth.subscribe((state) => {
  state.auth?.userId.toUpperCase();
  Object.values(state.providers).forEach((provider) => provider?.enabled.valueOf());
});
authSubscription.unsubscribe();
auth.signUp("email", { email: "a@example.com", password: "secret", name: "Ada" });
accessKeys.issue({ name: "bot", grants: ["requests:*"] }).then((result) => result.data?.token.toUpperCase());
accessKeys.list({ status: "active", limit: 20 }).then((result) => result.data?.accessKeys.map((key) => key.effectiveScopes));
accessKeys.rotate("key-id", { lifecycleRevision: 1 });
accessKeys.revoke("key-id");
accessKeys.delete("key-id");
const accessKeyErrorCode: AccessKeyErrorCode = "ACCESS_KEY_REVISION_CONFLICT";
const accessKeyTransportErrorCode: AccessKeyErrorCode = "TRANSPORT_CLOSED";
accessKeyErrorCode.toLowerCase();
// @ts-expect-error browser auth API does not expose privileged server-role authority.
auth.privileged;
// @ts-expect-error browser file API cannot run privileged file operations.
files.privileged;
// @ts-expect-error browser auth API has no direct Job Queue authority.
auth.jobs;
// @ts-expect-error browser APIs have no direct SMTP authority.
auth.mail;
files.upload(new Blob(["hello"], { type: "text/plain" }));
files.publicUrl("/docs/hello.txt", { expires: new globalThis.Date() });
// @ts-expect-error public URL expiry option is named expires, not expiresAt.
files.publicUrl("/docs/hello.txt", { expiresAt: new globalThis.Date() });
preferences.get().then((result) => result.data?.preferences.theme);
preferences.update({ theme: "dark", sidebar: { collapsed: true } }).then((result) => result.data?.preferences.sidebar);
// @ts-expect-error preferences.update accepts a JSON object patch.
preferences.update(null);
teams.list().then((result) => result.data?.teams.map((team) => team.memberCount));
teams.create("Browser Team").then((result) => result.data?.team.id);
teams.rename("00000000-0000-4000-8000-000000000000", "Renamed Browser Team").then((result) => result.data?.team.name);
teams.listMembers("00000000-0000-4000-8000-000000000000").then((result) => result.data?.members.map((member) => member.displayName));
teams.listMembers("00000000-0000-4000-8000-000000000000", { cursor: "opaque", limit: 25 }).then((result) => result.data?.totalCount.valueOf());
teams.countMembers("00000000-0000-4000-8000-000000000000").then((result) => result.data?.totalCount.valueOf());
teams.updateApplicationRoles("00000000-0000-4000-8000-000000000000", "00000000-0000-4000-8000-000000000000", { add: ["author"], remove: ["reviewer"] }).then((result) => result.data?.updated.valueOf());
teams.validateJoinLink("opaque-join-code").then((result) => result.data?.valid.valueOf());
teams.join("opaque-join-code").then((result) => result.data?.team.applicationRoles);
teams.promote("00000000-0000-4000-8000-000000000000", "00000000-0000-4000-8000-000000000000").then((result) => result.data?.updated.valueOf());
teams.demote("00000000-0000-4000-8000-000000000000", "00000000-0000-4000-8000-000000000000").then((result) => result.data?.updated.valueOf());
teams.removeMember("00000000-0000-4000-8000-000000000000", "00000000-0000-4000-8000-000000000000").then((result) => result.data?.removed.valueOf());
teams.leave("00000000-0000-4000-8000-000000000000").then((result) => result.data?.left.valueOf());
teams.delete("00000000-0000-4000-8000-000000000000").then((result) => result.data?.deleted.valueOf());
teamBilling.get("00000000-0000-4000-8000-000000000000").then((result) => {
  if (result.data?.state === "trialing") { result.data.interval?.toUpperCase(); result.data.trialEndsAt.toUpperCase(); result.data.currency?.toUpperCase(); }
  if (result.data?.state === "active") { result.data.productKey.toUpperCase(); result.data.interval?.toUpperCase(); result.data.currency?.toUpperCase(); }
  if (result.data?.state === "attention-required") result.data.reason.toUpperCase();
});
teamBilling.startCheckout({
  interval: "year:1",
  currency: "usd",
  teamId: "00000000-0000-4000-8000-000000000000",
  requestId: "11111111-1111-4111-8111-111111111111",
  productKey: "agency",
}).then((result) => {
  if (result.data?.state === "ready") result.data.url.toUpperCase();
  if (result.data?.state === "failed") result.data.reason.toUpperCase();
});
teamBilling.openPortal({
  teamId: "00000000-0000-4000-8000-000000000000",
  requestId: "22222222-2222-4222-8222-222222222222",
}).then((result) => {
  if (result.data?.state === "ready") result.data.url.toUpperCase();
  if (result.data?.state === "failed") result.data.reason.toUpperCase();
});
teamBilling.startCurrencyHandover({ teamId: "00000000-0000-4000-8000-000000000000", requestId: "33333333-3333-4333-8333-333333333333", productKey: "agency", interval: "month:1", currency: "eur" }).then(result => {
  if (result.data?.state === "failed") result.data.reason.toUpperCase();
});
// @ts-expect-error A currency handover requires an explicit target currency.
teamBilling.startCurrencyHandover({ teamId: "team", requestId: "request", productKey: "agency" });
teamBilling.requestPlanTransition({
  quoteId: "opaque-quote-id",
  interval: "month:1",
  currency: "usd",
  teamId: "00000000-0000-4000-8000-000000000000",
  requestId: "33333333-3333-4333-8333-333333333333",
  productKey: "agency",
}).then((result) => {
  if (result.data?.state === "pending") result.data.requestedAt.toUpperCase();
  if (result.data?.state === "failed") result.data.reason.toUpperCase();
});
teamBilling.previewPlanTransition({ teamId: "team", requestId: "request", productKey: "agency", interval: "year:1" }).then(result => {
  if (result.data?.state === "ready") {
    result.data.quoteId.toUpperCase();
    result.data.amountDueNow.toFixed();
    result.data.nextInvoiceAmount.toFixed();
    result.data.creditCarriedForward.toFixed();
    result.data.currency.toUpperCase();
    result.data.nextInvoiceAt.toUpperCase();
    result.data.expiresAt.toUpperCase();
    result.data.timing satisfies "now";
    // @ts-expect-error Provider identities never appear in a browser quote.
    result.data.subscriptionId;
  }
});
// @ts-expect-error Browser preview inputs cannot select proration timing.
teamBilling.previewPlanTransition({ teamId: "team", requestId: "request", productKey: "agency", prorationDate: 1 });
// @ts-expect-error Browser preview inputs cannot select a charge policy.
teamBilling.previewPlanTransition({ teamId: "team", requestId: "request", productKey: "agency", timing: "now" });
teamBilling.cancelScheduledPlanTransition({ teamId: "team", requestId: "request" }).then(result => {
  if (result.data?.state === "pending") result.data.requestedAt.toUpperCase();
  if (result.data?.state === "completed") result.data.productKey.toUpperCase();
  if (result.data?.state === "failed") result.data.reason.toUpperCase();
});
// @ts-expect-error Schedule cancellation requires an explicit Team.
teamBilling.cancelScheduledPlanTransition({ requestId: "request" });
// @ts-expect-error Schedule cancellation never accepts a provider Schedule identifier.
teamBilling.cancelScheduledPlanTransition({ teamId: "team", requestId: "request", scheduleId: "sub_sched_private" });
teamBilling.prepareErasure({
  teamId: "00000000-0000-4000-8000-000000000000",
  requestId: "44444444-4444-4444-8444-444444444444",
}).then((result) => {
  if (result.data?.state === "pending") result.data.requestedAt.toUpperCase();
});
// @ts-expect-error erasure preparation never accepts provider identifiers.
teamBilling.prepareErasure({ teamId: "00000000-0000-4000-8000-000000000000", requestId: "44444444-4444-4444-8444-444444444444", customerId: "cus_browser_owned" });
// @ts-expect-error managed Plan inputs never accept provider Price identifiers.
teamBilling.requestPlanTransition({ teamId: "00000000-0000-4000-8000-000000000000", requestId: "33333333-3333-4333-8333-333333333333", productKey: "agency", priceId: "price_browser_owned" });
// @ts-expect-error Ending a trial is server policy, never browser authority.
teamBilling.requestPlanTransition({ teamId: "00000000-0000-4000-8000-000000000000", requestId: "22222222-2222-4222-8222-222222222222", productKey: "studio", endTrial: true });
// @ts-expect-error Portal inputs never accept Customer or configuration identifiers.
teamBilling.openPortal({ teamId: "00000000-0000-4000-8000-000000000000", requestId: "22222222-2222-4222-8222-222222222222", customerId: "cus_browser_owned" });
// @ts-expect-error Checkout inputs never accept a browser-selected Stripe Price.
teamBilling.startCheckout({ teamId: "00000000-0000-4000-8000-000000000000", requestId: "11111111-1111-4111-8111-111111111111", productKey: "agency", priceId: "price_browser_owned" });
// @ts-expect-error Team Billing reads require an explicit Team id.
teamBilling.get();
// @ts-expect-error Team Billing never accepts provider identifiers from the browser.
teamBilling.get("00000000-0000-4000-8000-000000000000", "price_private");
// @ts-expect-error the initial Teams interface does not accept a current-Team selection or inputs.
teams.list("current-team");
// @ts-expect-error Team names must be strings.
teams.create({ name: "not a string" });
// @ts-expect-error Team renames always require an explicit Team ID.
teams.rename("Renamed Browser Team");
// @ts-expect-error membership directories always require an explicit Team ID.
teams.listMembers();
// @ts-expect-error application-role changes require both bounded add and remove arrays.
teams.updateApplicationRoles("00000000-0000-4000-8000-000000000000", "00000000-0000-4000-8000-000000000000", { add: ["author"] });
// @ts-expect-error application-role changes are not an arbitrary browser payload.
teams.updateApplicationRoles("00000000-0000-4000-8000-000000000000", "00000000-0000-4000-8000-000000000000", { add: "author", remove: [] });
// @ts-expect-error application-role updates require explicit string Team and user IDs.
teams.updateApplicationRoles({ teamId: "not-a-string" }, "00000000-0000-4000-8000-000000000000", { add: [], remove: [] });
// @ts-expect-error Team IDs must be strings.
teams.listMembers({ teamId: "not-a-string" });
// @ts-expect-error member counts require an explicit string Team ID.
teams.countMembers({ teamId: "not-a-string" });
// @ts-expect-error member page limits must be numbers.
teams.listMembers("00000000-0000-4000-8000-000000000000", { limit: "25" });
// @ts-expect-error Join codes must be strings.
teams.validateJoinLink({ code: "not-a-string" });
// @ts-expect-error Join codes must be strings.
teams.join({ code: "not-a-string" });
// @ts-expect-error Team lifecycle IDs must be strings.
teams.promote("00000000-0000-4000-8000-000000000000", { userId: "not-a-string" });
// @ts-expect-error removeMember requires an explicit target user ID.
teams.removeMember("00000000-0000-4000-8000-000000000000");
// @ts-expect-error leave requires an explicit Team ID.
teams.leave();
journey.enable({ capture: { focus: false } }).then((result) => result.data?.enabled);
journey.set({ status: "editing", metadata: { document: "roadmap" }, ttlSeconds: 20 });
journey.list().then((result) => result.data?.journeys.map((entry) => entry.userId));
const journeyRecord: JourneyRecord = { sessionId: "session", userId: "user", status: "online", metadata: null, updatedAt: "now", expiresAt: "later" };
journeyRecord.metadata;
// @ts-expect-error public Journey records require an explicit metadata field.
const incompleteJourneyRecord: JourneyRecord = { sessionId: "session", userId: "user", status: "online", updatedAt: "now", expiresAt: "later" };
const journeySubscription = journey.subscribe((event) => event.type === "snapshot" ? event.states : event.state);
journeySubscription.unsubscribe();
journey.disable();
queries.subscribe("greetingFor", () => {}, "Ada", { uppercase: true });
// @ts-expect-error Query arguments must be JSON-compatible.
queries.subscribe("greetingFor", () => {}, new Date());
createHooks({ useState: <State,>(value: State | (() => State)): [State, (next: State) => void] => [typeof value === "function" ? (value as () => State)() : value, () => {}], useEffect: () => {} }).useQuery("greetingFor", "Ada", { uppercase: true });
createVueComposables({ reactive: (value) => value, onScopeDispose: () => {} }).useQuery("greetingFor", "Ada");
createSolidPrimitives({ createSignal: (value) => [() => value, () => value], onCleanup: () => {} }).createQuery("greetingFor", "Ada");
const queryHost = { addController() {}, requestUpdate() {} };
createLitControllers().queryController(queryHost, "greetingFor", "Ada");
createInfernoAdapters().queryAdapter({ forceUpdate() {} }, "greetingFor", "Ada");
createSvelteStores().queryStore("greetingFor", "Ada");
// @ts-expect-error journey.set requires an object with a status.
journey.set(null);
// @ts-expect-error Journey metadata is a top-level JSON object, not an array.
journey.set({ status: "editing", metadata: [] });
isAuthenticated().then((ok) => ok.valueOf());
sendMessage("typing", { active: true });
onMessage<{ active: boolean }>()
  .filter((event) => event.type === "typing" && event.data?.active === true)
  .subscribe(() => {});

app.kind satisfies "capsule";
`,
    );

    const result = await run(path.join(repoRoot, "node_modules", ".bin", "tsc"), ["--project", dir], { cwd: dir });

    assert.equal(result.code, 0, result.stdout + result.stderr);
  });
});
