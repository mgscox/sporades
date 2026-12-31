import { TEAM_BILLING_CARD_IDENTITY_JOB, performTeamBillingCardIdentity, repairTeamBillingCardIdentities, settleExhaustedTeamBillingCardIdentityJob } from "./team-billing-card-identity.js";
import { TEAM_BILLING_CURRENCY_HANDOVER_JOB, startTeamBillingCurrencyHandover, performTeamBillingCurrencyHandover, repairTeamBillingCurrencyHandovers } from "./team-billing-currency-handover.js";
import { snapshotIngressDecision, ingressRefusalJob } from "./file-ingress-refusal.js";
import { createTrustedServices, bindServicesContext, serviceRedactionValues } from "./services-context.js";
import { validateEndpointSessionDeclaration } from "./endpoint-session.js";
import { createRuntimeObservability } from "./observability-runtime.js";
import { redactDiagnosticText } from "./runtime-log-policy.js";
import { bindAppContext, isLocalPublicOrigin, resolvePublicOrigin } from "./public-origin.js";
import { dirname as pathDirname } from "node:path";
import { missingServerEnvKeys, missingServerEnvError, validateServerEnvConfig } from "./server-env-requirements.js";
import { validatePaymentsConfig } from "./stripe-payment-config.js";
import { validateEndpointMcpDeclarations, validateMcpConfig } from "./mcp-config.js";
import { resolveMcpRuntime } from "./mcp-runtime.js";
import { resolveFileAllowedMimeTypes } from "./file-policy.js";
import { captureJobTraceContext, traceRuntimeOperation } from "./runtime-request-context.js";
import { createCapsuleRateLimiter, resolveRegistrationThrottle } from "./capsule-rate-limit.js";
import { CLIENT_ADDRESS_TOKEN_HEADER, trustedClientAddress } from "./client-address.js";
import { htmlString } from "./html.js";
import { bindJobResources, bindOuterResources, isResourceAbortError, resourceError, unsupportedResources } from "./resource-runtime.js";
import { withoutRuntimeRequestIdentity } from "./runtime-request-context.js";
// `createHmac` left this line with the S3 signing path in batch 6: `s3Hmac` was its only remaining
// consumer, and it reaches the builtin through `process.getBuiltinModule` in `file-storage-runtime.ts`
// now (ADR-0042). The rest of this list has been wider than what this file binds since batch 3 —
// tsc elides an unused import, so the generated `dist/` has carried only what is actually called.
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { uncappedLogEnvelope, logPayloadMaxBytes, validateLogConfig } from "./log-envelope.js";
import { validateMailConfig } from "./mail-config.js";
import { validateStripePaymentsRuntimeConfig } from "./stripe-payment-config.js";
import { createMailRuntime } from "./mail-runtime.js";
import { validateAiConfig } from "./ai-config.js";
import { createAiRuntime, createContextAiApi } from "./ai-runtime.js";
import { ensureNotificationIntentStorage, notificationIntentStorageExists, startNotificationIntentWorker, stopNotificationIntentWorker } from "./notification-intent-runtime.js";
import { createEmailEventEndpoints } from "./email-events-runtime.js";
import { LIVE_QUERY_ANY_TABLE, liveQueryNeedsRefresh, liveQueryTablesTracked, liveQueryWriteGeneration, recordLiveQueryTableRead, takeLiveQueryDirtyTables, trackLiveQueryReads } from "./live-query-invalidation.js";
import { assertJsonCompatible, commandError, invalidReferenceError } from "./runtime-errors.js";
import { PASSWORD_RESET_REQUEST_JOB, PASSWORD_RESET_THROTTLE_FIELD, EMAIL_SIGN_IN_FAILURE_LIMIT, EMAIL_SIGN_IN_THROTTLE_MAX_ENTRIES, EMAIL_SIGN_IN_THROTTLE_WINDOW_MS, PRIVILEGED_AUTH_USER_ID, authProvidersForClient, authStatus, capsuleIngressAuthUserId, confirmPasswordReset, createAuthDenialLogData, createEmailPasswordResetLink, currentEmailSignInThrottleState, emailAuthDisabledError, emitAuthDeniedLog, hashEmailPassword, isReservedAuthUserId, mailNotConfiguredError, normalizeEmailCredentials, oauthProviderAdapter, prepareEmailPasswordResetDelivery, privilegedAuthUserId, readEndpointSessionToken, recordFailedEmailSignInAttempt, requireAuth, resolveAnonymousSession, serverAuthError, setEmailPassword, setOwnEmailPassword, verifyEmailPassword, verifyPasswordResetCode, } from "./auth-runtime.js";
// Batch 5. `createWebSocketHub` calls the two email entry points and `routeSporadesAuth` calls
// the identity link; all three left this file for `auth-runtime.ts` in that batch, once user
// preferences stopped holding them.
import { signInWithEmail, signUpWithEmail } from "./auth-runtime.js";
// Batch 8. `createWebSocketHub` starts an OAuth sign-in, and `openDevDatabase` and
// `sendEmailPasswordResetLink` read the reset-link configuration. Both left this file for
// `auth-runtime.ts` in that batch, once the HTTP layer stopped holding them.
import { beginOAuthSignIn, reconcileOAuthRegistrationKeys, resolvePasswordResetConfig, retireOAuthRegistrationKeys } from "./auth-runtime.js";
import { readCurrentUserPreferences, updateCurrentUserPreferences, } from "./user-preferences-runtime.js";
import { countAcceptedTeamMembers, countTeamAdmins, countTeamMembers, createAdditionalTeam, createCurrentUserTeamsApi, createPrivilegedTeamsApi, createTeamJoinLink, deleteCurrentUserTeam, demoteTeamMember, flushTeamSecurityEvents, inspectTeamJoinLink, joinCurrentUserTeam, leaveCurrentUserTeam, listCurrentUserTeams, listTeamJoinLinks, listTeamMembers, normalizeTeamApplicationRoles, promoteTeamMember, removeTeamMember, renameCurrentUserTeam, resolveTeamJoinLinkConfig, revokeTeamJoinLink, updateTeamMemberApplicationRoles, validateTeamJoinLink } from "./teams-runtime.js";
import { TEAM_BILLING_CHECKOUT_JOB, TEAM_BILLING_CHECKOUT_EXPIRY_JOB, TEAM_BILLING_CHECKOUT_MAX_ATTEMPTS, TEAM_BILLING_PORTAL_EXPIRY_JOB, TEAM_BILLING_PORTAL_JOB, TEAM_BILLING_PORTAL_MAX_ATTEMPTS, createPrivilegedTeamBillingApi, expireTeamBillingCheckout, expireTeamBillingPortal, normalizeTeamBillingDefinition, performTeamBillingCheckout, performTeamBillingPortal, readCurrentUserTeamBilling, safeTeamBillingProjection, settleExhaustedTeamBillingCheckoutJob, startTeamBillingCheckout, startTeamBillingPortal, teamBillingErasureObjectKey, } from "./team-billing-runtime.js";
import { applyVerifiedTeamBillingObservation } from "./team-billing-convergence.js";
import { TEAM_BILLING_PLAN_PREVIEW_JOB, TEAM_BILLING_PLAN_PREVIEW_EXPIRY_JOB, previewTeamBillingPlanTransition, performTeamBillingPlanPreview, expireTeamBillingPlanPreview, TEAM_BILLING_PLAN_TRANSITION_JOB, TEAM_BILLING_SEAT_CONVERGENCE_JOB, cancelScheduledTeamBillingPlanTransition, performTeamBillingPlanTransition, performTeamBillingSeatConvergence, repairTeamBillingDesiredStateAtStartup, repairTeamBillingPlanPreviewExpiries, requestTeamBillingPlanTransition, settleExhaustedTeamBillingManagementJob, stageTeamBillingMembershipChange, prepareTeamBillingUsageChange, } from "./team-billing-management.js";
import { TEAM_BILLING_ERASURE_JOB, createCurrentUserTeamBillingErasureApi, performTeamBillingErasure, prepareTeamBillingErasure, repairTeamBillingErasureStateAtStartup, settleExhaustedTeamBillingErasureJob, } from "./team-billing-erasure.js";
// Batch 8. Nine names, which is what the one function of that domain still in this file
// (`routeEndpoint`), plus `readEndpointBody`, `openDevDatabase` and `createWebSocketHub`, resolve.
// `routeEndpoint` takes `requestTarget`, the three writers and the failure log; `readEndpointBody`
// the body reader; `openDevDatabase` the body limit and the security policy; and
// `createWebSocketHub` takes `requestTarget`, the security policy, the WebSocket origin check and
// the request-origin resolver.
import { emitHttpFailureLog, readLimitedRequestBody, requestTarget, resolveHttpMaxBodyBytes, resolveOAuthRequestOrigin, resolveRuntimeSecurityPolicy, websocketOriginAllowed, writeEndpointError, writeEndpointResult, } from "./http-runtime.js";
import { isPromiseLike, thenIfPromise } from "./maybe-promise.js";
import { isSensitiveLogKey, logIndexLimit } from "./runtime-log-policy.js";
import { accessKeyGrantsSatisfyScopes, normalizeCapsuleAuthDefinition, readAuthRequirements, validateCapsuleAuthRequirements, } from "./auth-admission.js";
import { accessKeyCredentialLogAttribution, bindAccessKeyOwnerSession, createCurrentUserAccessKeysApi, createPrivilegedAccessKeysApi, emitAccessKeyAdmittedAudit, accessKeySecretWasDisclosed, dropAccessKeyLifecycleAuditEvents, flushAccessKeyLifecycleAuditEvents, emitAccessKeyOwnerTransitionAudits, grantPrivilegedAccessKeyAccess, publicAccessKeyManagementError, recordAccessKeyUsage, resolveAccessKeyCredential, transferAccessKeyRuntimeState, revokePrivilegedAccessKeyAccess, } from "./access-keys-runtime.js";
import { createServiceUsersApi } from "./service-users-runtime.js";
import { validateAccessKeyOperatorActionInput } from "./cli/access-key-operator-envelope.js";
// Batch 9 left one engine-construction name here: `openDevDatabase` builds the Capsule's adapter
// with it. Trusted policy reads now also ask that module whether the supplied adapter is an active
// transaction scope. The runtime reaches engine behavior through those two names rather than
// owning another adapter path here.
import { createRuntimeDatabaseAdapter, isActiveTransactionScopedAdapter } from "./database-runtime.js";
import { deserializeFieldValue, deserializeRow, normalizeDateValue, serializeFieldValue } from "./stored-value-coding.js";
// Twenty-one names, which is what the three functions of that domain still in this file plus
// `openDevDatabase`, the endpoint table API, the schema extractor and the four mutation and message
// runners resolve. `ACL_HELPER_STATE` and `createTableAclContext` are deliberately not among them:
// both are exported from `acl-runtime.js` for consumers outside this file — the constant probe and
// `test/mail.test.js` — and reach them through the `export *` below rather than through a binding
// here, so importing them would declare a name nothing in this file reads.
import { applyReadAcl, assertActivePrivilegedJobAccess, bindPendingAclWrites, bindPostgresAclDependencyLocking, createPrivilegedAuditEmitter, createPrivilegedAuditEmissionPublicError, createPrivilegedFileApi, createPrivilegedRunAbortError, createPrivilegedRunAuditDetails, createPrivilegedRunPublicError, createPrivilegedScheduleApi, drainPendingAclWrites, emitAclDeniedLog, emitPrivilegedRunAudit, filterRowsByReadAcl, grantPrivilegedDbAccess, isPrivilegedAuditEmissionPublicError, normalizeFileAcl, normalizePrivilegedRunSignal, normalizeTableAcl, reindexPrivilegedAuditEventsAfterRollback, revokePrivilegedDbAccess, runTableWriteWithAcl, safePrivilegedAuditErrorCode, trackPendingAclWrite, } from "./acl-runtime.js";
import { createFileReadHook } from "./file-read-hook.js";
import { bindCurrentUserFileDeleteState, commitPendingCurrentUserFileByteDeletes, createPendingFileUpload, createPublicFileUrl, createRuntimeFileStorageAdapter, createCurrentUserFileApi, deletePrivateFile, drainCurrentUserFileOperations, dropPendingCurrentUserFileByteDeletes, revokeCurrentUserFileApi, getPrivateFileUrl, revokePublicFileUrl, } from "./file-storage-runtime.js";
import { createEndpointIngressApi, drainIngressClaimAuditOutbox, finalizeEndpointIngressClaims, initializeClamavRuntime, recoverIngressClaimAuditOutbox, shutdownClamavRuntime, stageMultipartIngress, sweepExpiredFileIngress, validateMultipartIngressPolicy } from "./file-ingress-runtime.js";
import { createEndpointFileResponseApi, isEndpointFileAttachmentResponse } from "./endpoint-file-response.js";
import { abortSchedulePayloadFactories, assertJobScheduleProvenance, boundedJobJson, cancelJob, canonicalJobCredentialProvenance, captureJobAuthSnapshot, commitPendingJobCancellationAborts, createRuntimeClock, decodeJobCursor, dropPendingJobCancellationAborts, encodeJobCursor, ensureJobStorage, ensureScheduleStorage, finishFailedScheduledOccurrence, invalidJobRetryPolicyFailure, isCanonicalJobTimestamp, jobActorProvider, jobError, jobHandlersFromCapsuleDefinition, jobState, jobSummary, jobTimestampAfter, MAX_JOB_TIMESTAMP_MS, nextScheduleCursor, nextScheduleOccurrence, normalizeJobAvailableAt, normalizeJobRetry, parsePersistedJobRetry, readJobAuthSnapshot, readJobCredentialProvenance, resolveSchedulePayload, RESERVED_JOB_NAME_PREFIX, resolveSchedulePayloadFactoryTimeoutMs, runtimeOwnedJobHandlers, safeJobFailure, scheduleStripeEventPayloadCleanup, startStripeEventPayloadCleanup, stopStripeEventPayloadCleanup, STRIPE_EVENT_JOB, stripeEventPayloadRetentionStorageValue, scheduleCursorStateIsConsistent, scheduleDefinitionsFromCapsule, scheduledOccurrenceIdentity, } from "./jobs-runtime.js";
import { dispatchVerifiedStripeEvent } from "./stripe-events-runtime.js";
const mutationResultsWithWrites = new WeakSet();
// ADR-0057: user IDs whose human identity a committed Mutation terminated, so the WebSocket hub can
// move their live connections off the old actor before any subscription refreshes.
const revokedHumanSessionsByMutationResult = new WeakMap();
const trustedReadPurposes = new Set(["teams.create-admission", "teams.destructive-policy", "teams.join-admission", "team-billing.authority", "team-billing.usage", "files.ingress-admission", "endpoint.multipart-admission"]);
const trustedReadTransactionAdapter = Symbol("sporades.trustedReadTransactionAdapter");
const runtimeOwnedJobEnqueueHandler = Symbol("sporades.runtimeOwnedJobEnqueueHandler");
const atomicStripeEventDefinitionBrand = Symbol.for("sporades.stripeEvent.atomicDefinition");
const atomicStripeFenceContention = Symbol("sporades.atomicStripeFenceContention");
// The read-only inspection gate is a module now, and these are the two names the rest of this file
// reaches into it for: the Database adapters' `runReadOnlyInspectionQuery` opens with the validator
// and hands the engine `sqlWithoutTrailingTerminator(sql)`, and the Postgres `columns()` primitive
// wraps the same stripped text. That is the gate's whole interface to this file.
//
// It used to be four. `skipSqlTrivia` and `readSqlQuotedIdentifier` were the other two, imported
// here because the internal log-index table guard lexes a table reference with the gate's
// tokenizer — a coupling the single file was hiding, which ADR-0041 recorded and left in place. The
// guard is `./log-index-guard.js` now, so those two names have one consumer and it is a module
// whose job is lexing SQL on this path, rather than being reachable from 13,700 lines of unrelated
// domains.
//
// Both modules are re-exported whole, rather than only the names above, because this module is
// still the address the rest of the repository knows: the constant probe in
// `test/server-bundle-module-graph.test.js` derives what it compares from this module's own
// SCREAMING_CASE exports, the walker census and the terminator-spelling guards in
// `test/database-adapter-engine-seam.test.js` resolve the gate's functions through here, and
// `scripts/inspection-lexing-differential.mjs` compares a build against the pre-work base through
// here too — including `targetsInternalLogIndexTable` and `readSqlTableReference`, which would
// otherwise have gone quietly "not comparable" there when the guard moved. A narrower re-export
// would move those guards' subjects out of reach and buy nothing: this is a name-resolution
// convenience, not a second definition.
export * from "./inspection-sql.js";
export * from "./log-index-guard.js";
// The mail domain left this file the same way, as batch 2 (ADR-0041). `createMailRuntime` is the one
// name the rest of this file reaches into it for — `openDevDatabase` builds the Capsule's mail
// runtime with it — where before there were twenty-six, because every helper of the domain had to be
// registered in the emitted function list to survive into a deployed Capsule. Twenty-one of them are
// private to that module now.
//
// Re-exported whole for the same reason as the two above: this module is still the address the rest
// of the repository knows, and `test/mail.test.js` resolves `buildSmtpMessage`, `createMailTransport`
// and `connectSmtpSocket` through here. Those three used to be found by searching the emitted
// function list by name, which answered `undefined` the moment a domain stopped being entries in it
// — the silent shape this re-export exists to prevent.
//
// `mail-config.js` is re-exported here too, and it is the same domain arriving from the other side.
// `validateMailConfig` has always lived outside this file and was carried into the bundle by being
// listed in the emitted list anyway — the "cheapest thing that works" ADR-0041 opens by describing.
// It travels as carried module text now, with the rest of mail, so the domain has one carrier rather
// than two. The file stays separate from `mail-runtime.ts` because `cli/project-config.ts` validates
// a `sporades.json` with it at build time and must not import an SMTP transport to do so.
export * from "./mail-config.js";
export * from "./mail-runtime.js";
// The auth domain left this file as batch 3 — sessions, the four OAuth providers, password reset,
// the email sign-in throttles and the credential hashing. Forty-seven of its names are imported
// above, which is what the fourteen auth functions still standing in this file need from it; see
// `auth-runtime.ts` for why those fourteen did not travel and which domain blocks each.
//
// Re-exported whole for the reason the four above are, and this batch is the one where that stops
// being a convenience. **Twelve of the domain's names are SCREAMING_CASE constants**, and the
// constant probe in `test/server-bundle-module-graph.test.js` derives what it compares from *this*
// module's SCREAMING_CASE exports — so a narrower re-export would not fail, it would quietly stop
// comparing the email sign-in failure limit, the throttle window, the password-reset TTL bounds and
// the outstanding-code cap between the two bundles. `scripts/inspection-lexing-differential.mjs`
// resolves through here the same way, falling back from the emitted list to this module's exports,
// and goes silently "not comparable" rather than red when a name it wants is missing.
//
// `runtime-errors.js` is not a domain and is re-exported for the same name-resolution reason. It
// holds `commandError`, which every domain calls and none owns; auth is simply the first batch that
// could not move without it.
export * from "./auth-runtime.js";
export * from "./runtime-errors.js";
// The jobs and schedules domain left this file as batch 4 — the Job Queue's storage, cursors, retry
// normalization and inspection, and the Schedule machinery: cron parsing, timezone resolution,
// occurrence calculation and the payload-factory lanes. One module and not two, because they share
// the queue and the occurrence machinery.
//
// **Fifteen of the domain's fifty-one declarations are still in this file.** It was seventeen until
// batch 7, and the reference graph says why for both numbers: `runCurrentUserJobWorker` and
// `enqueueScheduledOccurrence` build a handler context with `createMutationContext`, which is the
// composition point this file retains, and `assertActivePrivilegedJobAccess` reached
// `hasPrivilegedDbAccess`, which is the ACL domain — batch *7*, which this note called batch 6
// before that batch ran. Batch 7 cleared it and `createPrivilegedScheduleApi` with it;
// `createPrivilegedJobApi` did not follow them, because it reaches `createCurrentUserJobApi`, which
// is one of the fifteen. The names imported below are what those fifteen call. See
// `jobs-runtime.ts` for the per-function account.
//
// **`enqueueRuntimeJob` is one of the seventeen, so batch 3's `sendEmailPasswordResetLink` is still
// blocked.** Auth's blocker moved one link down the chain rather than away: `enqueueRuntimeJob`
// reaches `scheduleCurrentUserJobWorker`, which reaches `runCurrentUserJobWorker`, which needs
// `createMutationContext`. Both leave together or neither does.
//
// Re-exported whole for the reason the six above are. `RESERVED_JOB_NAME_PREFIX` makes that
// load-bearing rather than convenient: it is a SCREAMING_CASE export and the constant probe in
// `test/server-bundle-module-graph.test.js` derives what it compares from *this* module's
// SCREAMING_CASE exports, so a narrower re-export would not fail — it would quietly stop comparing
// the reserved job-name prefix between the two bundles. Four more names
// (`createControllableRuntimeClock`, `ensureJobStorage`, `ensureScheduleStorage`,
// `parseScheduleExpression`) are resolved through here by the job, schedule, clock, password-reset
// and Postgres suites.
export * from "./jobs-runtime.js";
// The user-preferences domain left this file as batch 5 — the preference table's schema, the read
// and update path, and the anonymous-to-account merge. Six declarations: three imported above, one
// by `auth-runtime.js`, and two private — one of which was exported for the two-bundle skew probe
// until ticket 05 deleted it. See `user-preferences-runtime.ts` for why the domain is exactly six
// and not the fifteen identifiers a name sweep for `preference` turns up.
//
// **This is the batch that let auth finish.** `migrateAnonymousPreferences` was the only thing
// keeping `rotateSessionOnAdapter` and `moveSessionToUserOnAdapter` — and through them
// `signInWithEmail`, `signUpWithEmail`, `linkProviderIdentity`, `rotateSession` and
// `moveSessionToUser` — in this file after batch 3. All seven moved to `auth-runtime.js`, so the
// three names imported from it above are the only part of that region this file still resolves.
// (`rotateSession` and `moveSessionToUser` no longer exist anywhere: batch 3 found nothing in the
// repository named them, and ticket 05 deleted the declarations.)
//
// Re-exported whole for the reason the seven above are, and one consumer makes it load-bearing
// rather than convenient: `test/database-adapter.test.js` imports `updateCurrentUserPreferences`
// through this module by name. This domain declares no SCREAMING_CASE constant, so unlike auth and
// jobs it adds nothing to the constant probe — `INVALID_PREFERENCES_PATCH` and
// `PREFERENCES_UPDATE_FAILED` read like constants and are string literals inside two function
// bodies, so no preamble entry left with this batch.
export * from "./user-preferences-runtime.js";
// The file and object storage domain left this file as batch 6 — the local and S3-compatible
// engines, the AWS SigV4 signature that reaches the second of them, the upload lifecycle, the
// private and public File URLs, and the File metadata table's bootstrap and migrations. Fifty-one
// declarations and one type alias; sixteen of the names are imported above, which is what the two
// storage functions still in this file plus the WebSocket hub, the privileged File API, the ACL
// storage helper, the runtime health route and the shared adapter method set need from it.
//
// **Two of the domain's fifty-three declarations are still here**, and the reference graph says
// why: `handleFileHttpRoute` and `sendFileHttpResponse` reach `writeNotFound` and
// `writeJsonHttpResponse`, whose other consumer is `routeRuntimeHealth`. Those are generic HTTP
// response writers owned by the HTTP layer, which is batch 8 — a domain that has not run yet
// rather than the composition core, so batch 8 lifts those two along with the writers. See
// `file-storage-runtime.ts` for the per-function account, including the three functions a name
// sweep collects that turned out to belong to the dialect and the log index instead.
//
// **`maybe-promise.js` is not a domain**, and it is here for the reason `runtime-errors.js` is. It
// holds `isPromiseLike`, `thenIfPromise` and `chainMaybePromise` — the sync/async bridge the
// adapters, the ACL paths, the log index, schema migration, the auth tables and storage all use and
// none owns. Batch 6 is the batch that could not move without them: they were the only thing
// keeping `singleLiveFileRowByPath` and `createFileStorageTables` in this file, and through the
// first, the whole upload lifecycle and both URL paths.
//
// Both are re-exported whole for the reason the eight above are. Neither declares a SCREAMING_CASE
// constant, so unlike auth and jobs this batch adds nothing to the constant probe and removed
// nothing from the bundle preamble — the four that remained there were the privileged-audit trio
// and `ACL_HELPER_STATE`, which batch 7 took with the ACL domain, leaving that preamble empty. What
// makes the re-export load-bearing here is
// `test/database-adapter.test.js`, which imports ten of this domain's names through this module,
// and `test/dev.test.js`, which asserts the generated bundle still declares `localFileStoragePath`
// and `localFileVersionPath` — both of which are private to `file-storage-runtime.js` now and reach
// the bundle as carried module text rather than as emitted-list entries.
export * from "./file-storage-runtime.js";
export * from "./maybe-promise.js";
// Two more modules that are not domains, extracted by batch 7 for the reason `runtime-errors.js`
// and `maybe-promise.js` were extracted: they hold what the ACL and privileged-audit domain's
// reference graph left outside it and no batch on ticket 04's list owns.
//
// `runtime-log-policy.js` holds `isSensitiveLogKey` and `logIndexLimit` — which field names the
// platform log must never write down, and how many events the log index keeps. Both are read by the
// log sink still in this file *and* by the ACL and audit paths that left it: the first held the
// entire ACL denial record and through it all three enforcement entry points, the second held the
// privileged-audit reindex after a rollback.
//
// `stored-value-coding.js` — `stored-row-decoding.js` until batch 9 — holds the Boolean, Json,
// Number and Date columns converted in both directions. It arrived in batch 7 holding only the
// reading half, `deserializeRow` and `deserializeFieldValue`, because `ctx.acl.db.get()` answers
// with the first. Batch 9 brought the writing half to sit beside it: `toSqlLiteral` in
// `database-runtime.ts` renders a Date default through `normalizeDateValue`, so that function had to
// leave this file or the whole adapter domain stayed in it — and taking it without
// `serializeFieldValue`, whose Date branch it *is*, would have split one rule across a module
// boundary. The file was renamed rather than left describing half of what it holds.
//
// Four of its six names are resolved here: the endpoint table API and both mutation paths call the
// two decoders, `createEndpointTableApi` and `fieldValueForWrite` call `serializeFieldValue`, and
// the schema extractor's two date defaults call `normalizeDateValue`.
//
// Both are re-exported whole for the reason the ten above are. Neither declares a SCREAMING_CASE
// constant, so neither adds anything to the constant probe.
export * from "./runtime-log-policy.js";
export * from "./stored-value-coding.js";
// The Log index's storage left this file as part of batch 9 — the `sporades_log_events` table, its
// additive migration, ADR-0036's runtime ordering sequence, and the three statements that write,
// prune and read it. Nine declarations, of which five are private now.
//
// **It is a domain ticket 04's nine batches never named**, and it is worth saying so here rather
// than only in the module. Batch 1 was the log-index *guard* — the four functions that conceal this
// table from `sporades db query` — and nothing in the sequence was ever scoped to the index itself.
// It surfaced as batch 9's blocker instead, because the only thing in the repository that calls it
// is the shared Database adapter method set, which is what batch 9 moves. Extracted rather than
// shrugged at, on the rule batch 6 established for `maybe-promise.ts`: a blocker owned by no batch
// on the list is not a later batch's and never will be. Left here it would have held
// `createSharedDatabaseAdapterMethods`, and through it every engine and every dialect.
//
// The platform log did not go with it, and the seam is the adapter. `createRuntimeLogSink` and
// `createRuntimeLogger` are still in this file and reach the index through
// `database.insertLogIndexEvent(…)`, `database.pruneLogIndex(…)` and `database.readRecentLogEvents(…)`
// — adapter methods resolved at run time, not module bindings — so that half of the logging domain
// cost this batch nothing and remains for ticket 05 to place.
//
// Re-exported whole for the reason the twelve above are. It declares no SCREAMING_CASE constant, so
// it adds nothing to the constant probe.
export * from "./log-index-storage.js";
// The Database adapters and dialect left this file as batch 9, the last domain of ticket 04's nine
// and the one deliberately sequenced last: every other domain reaches an engine through it, so
// moving it earlier would have put a module boundary under every batch before it. Fifty-nine
// declarations — the three engines, ADR-0037's dialect and normalization seam, the one shared method
// set every behavioural call goes through, and the app-schema DDL that method set emits — of which
// thirty-eight are private now.
//
// **All fifty-nine moved.** Closing this domain's reference graph left nine names outside it and not
// one of them reaches the composition core, which is the first time that has been true since batch 4.
// One name is imported above, which is the whole of what this file still resolves in it.
//
// Re-exported whole for the reason the thirteen above are, and this batch has the widest set of
// consumers that makes it load-bearing rather than convenient: `src/cli/sporades.ts` resolves
// `createSqliteDatabaseAdapter`, `createPostgresConnection` and the three `sporades db` delegates
// through here; the generated bundle's boot program resolves `createRuntimeInspectionAdapter`; and
// `test/database-adapter-engine-seam.test.js` — the file that verifies ADR-0037's seam holds —
// resolves the two dialects, the three normalizations, both factories, the shared method set and two
// SQL walkers through here. This domain declares no SCREAMING_CASE constant, so it adds nothing to
// the constant probe.
export * from "./database-runtime.js";
// The ACL and privileged-audit domain left this file as batch 7 — table ACL declaration and
// resolution, the read and write enforcement paths, the frozen `ctx.acl` helpers and their bounded
// read state, the ACL denial record, the privileged server role's `ctx.privileged` File and
// Schedule surfaces, and the whole privileged audit event contract. Fifty-nine declarations, of
// which thirty-one are private to that module now; twenty-one of its names are imported above,
// which is what the three functions of the domain still in this file, plus `openDevDatabase`, the
// endpoint table API, the schema extractor and the four mutation and message runners, need from it.
//
// **Three of the domain's sixty-two declarations are still here**, and the reference graph says
// why: `createPrivilegedHandlerContext` reaches `createContextHolder` and `createEndpointDatabaseApi`,
// `createContextPrivilegedApi` is mutually recursive with it, and `createPrivilegedJobApi` reaches
// `createCurrentUserJobApi`. That is the composition core this file retains until ticket 05 — a
// privileged handler context *is* the point where every domain's API is assembled onto one object —
// so these three are batch 4's case rather than batch 5's: no later batch on ticket 04's list
// clears them. See `acl-runtime.ts` for the per-function account, including the one function a name
// sweep collects that turned out to belong to the mutation layer instead.
//
// **All four remaining preamble constants left with this batch.** `PRIVILEGED_AUDIT_SCHEMA`,
// `PRIVILEGED_AUDIT_ACTOR_KINDS`, `PRIVILEGED_AUDIT_OUTCOMES` and `ACL_HELPER_STATE` are
// declarations inside `acl-runtime.js` now, and they had to leave `runtimeConstants` in the same
// commit or each name would be declared twice at the top level of the emitted ES module. The
// bundle preamble serializes nothing at all as of this batch.
//
// Re-exported whole for the reason the ten above are, and this batch has three consumers that make
// it load-bearing rather than convenient: the constant probe in
// `test/server-bundle-module-graph.test.js` derives what it compares from *this* module's
// SCREAMING_CASE exports, so a narrower re-export would quietly stop comparing the audit schema,
// the actor kinds, the outcomes and the helper-state Symbol between the two bundles;
// `src/cli/sporades.ts` and `src/cli/sporades-host-helper.ts` build a privileged audit event with
// `createPrivilegedAuditLogInput` through here; and `test/database-adapter.test.js` and
// `test/mail.test.js` resolve `emitPrivilegedAuditEvent` and `createTableAclContext` through here.
export * from "./acl-runtime.js";
// The HTTP and security policy domain left this file as batch 8 — the CORS and CSP posture every
// response carries, the origin and host-header validation behind it, the request body reader and
// its size limit, the generic response writers, and the health and File routes. Forty-four function
// declarations and three type aliases, of which twenty-two declarations are private to that module now; the nine
// names imported above are what `routeEndpoint`, `readEndpointBody`, `openDevDatabase` and
// `createWebSocketHub` still need from it.
//
// **One HTTP routing function remains in this monolith.** `routeEndpoint` reaches
// `runEndpoint`, and `runEndpoint` reaches `createMutationContext`, `createContextHolder` and
// `createEndpointDatabaseApi` — the composition core this file retains until ticket 05. That is
// batch 4's case rather than batch 5's, so batch 9 does not clear it. The three response writers it
// calls (`writeEndpointResult`, `writeEndpointError`, `emitHttpFailureLog`) moved anyway and are
// imported back, which is the same trade batch 6 made in the other direction when `writeNotFound`
// kept `handleFileHttpRoute` here.
//
// **The six auth functions batch 3 left behind are freed by this batch**, which makes them batch
// 5's case rather than batch 4's: a blocker that named a later batch, and that batch cleared it.
// Five are riders in `auth-runtime.ts` now and `resolveOAuthRequestOrigin` is in `http-runtime.ts`,
// because its body validates a request origin against the CORS policy and reaches no auth name.
// `sendEmailPasswordResetLink` is still here and is still not waiting on a batch: it reaches
// `enqueueRuntimeJob`, which needs the composition core.
//
// Re-exported whole for the reason the thirteen above are. Two consumers make it load-bearing:
// `src/cli/sporades.ts` and the generated bundle's boot program resolve `prepareHttpSecurity`,
// `interpretHttpRequestTarget`, `writeInvalidHttpRequestTarget`, `readJsonRequest`,
// `writeUnhandledHttpError`, `injectPageConnectionToken`, `isDocumentNavigationRequest`,
// `routeConnectionToken`, `routeRuntimeHealth` and `handleFileHttpRoute` through here, and
// `test/host.test.js`, `test/database-adapter.test.js` and `test/oauth-provider.test.js` resolve
// `prepareHttpSecurity`, `routeRuntimeHealth`, `checkRuntimeSqlite` and
// `resolveOAuthRequestOrigin` through here.
export * from "./http-runtime.js";
// The emitted function list stood here: 537 entries at its largest, 107 at the end, each one a
// runtime function the generated Capsule bundle carried as `fn.toString()`. Ticket 05 deleted it
// along with the builder that read it.
//
// It is worth being precise about what it cost, because the cost was structural rather than untidy.
// A function reached the bundle as detached source text, so it could not call a helper that was not
// itself registered, could not close over a module constant, and a name that failed to travel was a
// `ReferenceError` in a deployed Capsule rather than a build error — invisible to a green suite,
// because tests import from `dist/` where every name resolves. Four bindings shipped that way. The
// list was also a global registry every one of those functions was implicitly coupled to, so adding
// or removing a function was a cross-cutting edit, and the runtime could not be split into files.
//
// ADR-0038 is the bill: the read-only inspection gate's lexing rules existed in five copies, because
// factoring them into a shared helper was the one thing this mechanism forbade, and each fix landed
// in one copy and left the siblings.
//
// Everything in this file now reaches a deployed Capsule the ordinary way — `server-bundle-entry.ts`
// imports what it calls, and esbuild follows the graph.
export async function shutdownAndCloseDatabase(database) {
    let shutdownError;
    let closeError;
    let shutdownRejected = false;
    let closeRejected = false;
    try {
        await database.shutdown();
    }
    catch (error) {
        shutdownRejected = true;
        shutdownError = error;
    }
    try {
        await database.close();
    }
    catch (error) {
        closeRejected = true;
        closeError = error;
    }
    if (shutdownRejected && closeRejected) {
        throw new AggregateError([shutdownError, closeError], "Runtime shutdown and database closure both failed.");
    }
    if (shutdownRejected)
        throw shutdownError;
    if (closeRejected)
        throw closeError;
}
export async function shutdownHttpServerAndRuntime(server, shutdownRuntime) {
    let serverError;
    let runtimeError;
    let serverRejected = false;
    let runtimeRejected = false;
    try {
        await new Promise((resolve, reject) => {
            try {
                server.close((error) => error ? reject(error) : resolve());
            }
            catch (error) {
                reject(error);
            }
        });
    }
    catch (error) {
        serverRejected = true;
        serverError = error;
    }
    try {
        await shutdownRuntime();
    }
    catch (error) {
        runtimeRejected = true;
        runtimeError = error;
    }
    if (serverRejected && runtimeRejected) {
        throw new AggregateError([serverError, runtimeError], "HTTP server closure and runtime shutdown both failed.");
    }
    if (serverRejected)
        throw serverError;
    if (runtimeRejected)
        throw runtimeError;
}
export async function replaceRuntimeDatabase(currentDatabase, candidateDatabase) {
    try {
        await candidateDatabase.__deferJobExecution?.();
        await candidateDatabase.init();
    }
    catch (initError) {
        try {
            await candidateDatabase.close();
        }
        catch (closeError) {
            throw new AggregateError([initError, closeError], "Runtime initialization and candidate database closure both failed.");
        }
        throw initError;
    }
    try {
        candidateDatabase.__preflightJobExecutionActivation?.();
        await candidateDatabase.__publishAccessKeyScopes?.();
    }
    catch (preflightError) {
        try {
            await shutdownAndCloseDatabase(candidateDatabase);
        }
        catch (cleanupError) {
            throw new AggregateError([preflightError, cleanupError], "Runtime activation preflight and candidate database cleanup both failed.");
        }
        throw preflightError;
    }
    let teardownError;
    try {
        await shutdownAndCloseDatabase(currentDatabase);
    }
    catch (error) {
        teardownError = error;
    }
    // Candidate startup can finish its lease and queue scans while the outgoing
    // worker still owns, or is about to acquire, a running claim. Refresh both
    // tracked recovery and runnable work after outgoing settlement: a failed
    // teardown may leave the claim leased, while orderly settlement may return
    // it to delayed/queued state.
    let activationError;
    try {
        if (typeof candidateDatabase.__activateJobExecution === "function") {
            await candidateDatabase.__activateJobExecution(candidateDatabase.clock.now().getTime());
        }
        else {
            scheduleJobLeaseRecoveryAt(candidateDatabase, candidateDatabase.clock.now().getTime());
            scheduleCurrentUserJobWorker(candidateDatabase);
        }
    }
    catch (error) {
        activationError = error;
    }
    if (activationError !== undefined) {
        emitRuntimeReplacementWarning(candidateDatabase, "dev.runtime.job_activation_degraded", "Replacement runtime Job activation degraded", activationError, "RUNTIME_JOB_ACTIVATION_FAILED");
    }
    if (teardownError !== undefined) {
        // Candidate initialization is the ownership decision. The old runtime may
        // already be stopped and its adapter has been closed by the teardown helper,
        // so rejecting here would leave the Dev server pointing at a dead runtime
        // while also destroying its only viable replacement.
        emitRuntimeReplacementWarning(candidateDatabase, "dev.runtime.previous_teardown_failed", "Previous Dev runtime teardown failed after replacement", teardownError, "RUNTIME_TEARDOWN_FAILED");
    }
    return candidateDatabase;
}
export async function replacePreparedRuntimeDatabase(currentDatabase, candidateDatabase, prepareCandidate, cleanupPreparation) {
    let replacementStarted = false;
    try {
        await prepareCandidate(candidateDatabase);
        replacementStarted = true;
        return await replaceRuntimeDatabase(currentDatabase, candidateDatabase);
    }
    catch (error) {
        const cleanupTasks = [Promise.resolve().then(() => cleanupPreparation())];
        // replaceRuntimeDatabase owns candidate cleanup after it starts. Before
        // that boundary, preparation failure must not strand the opened adapter.
        if (!replacementStarted)
            cleanupTasks.push(Promise.resolve().then(() => candidateDatabase.close()));
        const settled = await Promise.allSettled(cleanupTasks);
        const failures = settled.filter((item) => item.status === "rejected").map((item) => item.reason);
        if (failures.length) {
            throw new AggregateError([error, ...failures], "Runtime replacement and candidate preparation cleanup both failed.");
        }
        throw error;
    }
}
function emitRuntimeReplacementWarning(database, event, message, error, fallbackCode) {
    try {
        const warning = database.log?.emit?.({
            category: "platform",
            event,
            level: "warn",
            message,
            data: { code: String(error?.code ?? fallbackCode).slice(0, 80) },
        });
        // Ownership must return to the caller without waiting for logging I/O;
        // otherwise requests can still observe the already-closed prior runtime.
        Promise.resolve(warning).catch(() => { });
    }
    catch { }
}
function endpointIngressClaimAuthority(endpoint) {
    const declared = endpoint?.options?.body?.multipart?.claimAuthorities;
    if (declared === undefined)
        return "actor";
    if (!Array.isArray(declared) || declared.length !== 1 || !["actor", "capsule-principal"].includes(declared[0])) {
        throw commandError("Invalid multipart claim authority.", "Declare exactly one of actor or capsule-principal for this endpoint.", "INVALID_FILE_INGRESS_AUTHORITY");
    }
    return declared[0];
}
function validateEndpointResponseDeclarations(capsuleDefinition) {
    for (const definition of Object.values(capsuleDefinition?.endpoints ?? {})) {
        const response = definition?.options?.response;
        if (response === undefined)
            continue;
        if (!response || typeof response !== "object" || Array.isArray(response) || Object.keys(response).length !== 1 || response.fileAttachment !== true) {
            throw commandError("Invalid endpoint response declaration.", "Declare response: { fileAttachment: true } only on endpoints whose trusted handler performs current domain authorization.", "INVALID_ENDPOINT_RESPONSE_DECLARATION");
        }
    }
}
function normalizeCapsuleFileIngressDefinition(files, endpoints) {
    const usesCapsulePrincipal = endpoints.some((endpoint) => endpoint?.options?.body?.multipart && endpointIngressClaimAuthority(endpoint) === "capsule-principal");
    if (!usesCapsulePrincipal)
        return null;
    const ingress = files?.ingress;
    const namespaces = ingress?.principalNamespaces;
    if (!ingress || typeof ingress !== "object" || Array.isArray(ingress) || typeof ingress.admit !== "function" || !Array.isArray(namespaces) || namespaces.length === 0 || namespaces.length > 32 || namespaces.some((value) => typeof value !== "string" || !/^[a-z][a-z0-9-]{0,63}$/.test(value)) || new Set(namespaces).size !== namespaces.length) {
        throw commandError("Invalid Capsule File ingress admission.", "Declare files.ingress with unique principalNamespaces and an admit function.", "INVALID_FILE_INGRESS_ADMISSION");
    }
    if (typeof files?.acl?.read !== "function" || typeof files?.acl?.delete !== "function") {
        throw commandError("Capsule-principal File ingress requires explicit File ACL rules.", "Declare files.acl.read and files.acl.delete before enabling capsule-principal claims.", "FILE_INGRESS_ACL_REQUIRED");
    }
    return Object.freeze({ principalNamespaces: Object.freeze([...namespaces]), admit: ingress.admit });
}
function resolveFileMaxSizeBytes(config = {}) {
    const configured = config.files?.maxSizeBytes;
    if (configured === undefined)
        return 10 * 1024 * 1024;
    if (!Number.isInteger(configured) || configured <= 0) {
        throw commandError("Invalid File size configuration.", "Set `files.maxSizeBytes` to a positive integer byte count.", "INVALID_FILE_CONFIG");
    }
    return configured;
}
export async function openDevDatabase(databasePath, serverSource, serverEnv = {}, config = {}, capsuleDefinition = null, options = {}) {
    if (capsuleDefinition) {
        capsuleDefinition = normalizeCapsuleAuthDefinition(capsuleDefinition);
        validateCapsuleAuthRequirements(capsuleDefinition);
        validateStripeEventSubscription(capsuleDefinition.stripeEvents);
        for (const definition of Object.values(capsuleDefinition.endpoints ?? {}))
            validateEndpointSessionDeclaration(definition);
        validateEndpointResponseDeclarations(capsuleDefinition);
        validateEndpointMcpDeclarations(capsuleDefinition.endpoints);
    }
    validateLogConfig(config);
    validateServerEnvConfig(config.env);
    const services = options?.runtimeActionOnly ? createTrustedServices({}) : createTrustedServices(config, options?.serviceEnv ?? {});
    const mailConfig = validateMailConfig(config.mail);
    // ctx.ai is dormant without its key and is deliberately absent from the required Server env set.
    const ai = createAiRuntime(validateAiConfig(config.ai), serverEnv);
    const declaredPayments = validatePaymentsConfig(config.payments);
    const missingEnv = options?.runtimeActionOnly ? [] : missingServerEnvKeys({ ...config, mail: mailConfig, payments: declaredPayments }, serverEnv);
    const missingEnvEvent = missingEnv.length ? createRuntimeLogSink({
        database: null, config, serverEnv, dataDir: pathDirname(databasePath),
    }).emit({
        category: "platform", event: "env.required.missing", level: "error",
        message: `Missing required Server env keys: ${missingEnv.join(", ")}`, data: null,
    }) : null;
    if (missingEnv.length && config.env?.failClosed === true)
        throw missingServerEnvError(missingEnv);
    const observability = createRuntimeObservability({ ...config, release: process.env.SPORADES_RELEASE_ID ?? config.release }, { ...serverEnv, ...serviceRedactionValues(services) });
    const registrationThrottle = resolveRegistrationThrottle(config.auth);
    const fileMaxSizeBytes = resolveFileMaxSizeBytes(config);
    const fileAllowedMimeTypes = resolveFileAllowedMimeTypes(config.files);
    const paymentsConfig = validateStripePaymentsRuntimeConfig(config.payments, serverEnv);
    const mcp = resolveMcpRuntime(validateMcpConfig(config.mcp), serverEnv);
    if (capsuleDefinition?.teams !== undefined && (!capsuleDefinition.teams || typeof capsuleDefinition.teams !== "object" || Array.isArray(capsuleDefinition.teams))) {
        throw commandError("Invalid Capsule Teams declaration.", "Declare teams as { appRoles?: string[], admitJoin?: function, admitCreate?: function, authorizeDestructive?: function }.", "INVALID_TEAM_APPLICATION_ROLES");
    }
    if (capsuleDefinition?.teams?.admitJoin !== undefined && typeof capsuleDefinition.teams.admitJoin !== "function") {
        throw commandError("Invalid Capsule Team admission policy.", "Declare teams.admitJoin as a server function.", "INVALID_TEAM_JOIN_ADMISSION");
    }
    if (capsuleDefinition?.teams?.admitCreate !== undefined && typeof capsuleDefinition.teams.admitCreate !== "function") {
        throw commandError("Invalid Capsule Team creation policy.", "Declare teams.admitCreate as a server function.", "INVALID_TEAM_CREATE_ADMISSION");
    }
    if (capsuleDefinition?.teams?.authorizeDestructive !== undefined && typeof capsuleDefinition.teams.authorizeDestructive !== "function") {
        throw commandError("Invalid Capsule Team policy.", "Declare teams.authorizeDestructive as a server function.", "INVALID_TEAM_DESTRUCTIVE_POLICY");
    }
    const teamApplicationRoles = normalizeTeamApplicationRoles(capsuleDefinition?.teams?.appRoles);
    const teamBillingDefinition = capsuleDefinition?.teamBilling === undefined
        ? null
        : normalizeTeamBillingDefinition(capsuleDefinition.teamBilling);
    if (capsuleDefinition?.files !== undefined && (!capsuleDefinition.files || typeof capsuleDefinition.files !== "object" || Array.isArray(capsuleDefinition.files))) {
        throw commandError("Invalid Capsule Files declaration.", "Declare files as { acl?: { read?, publicUrl?, delete?, upload? }, afterRead?: function }.", "INVALID_FILE_ACL");
    }
    if (capsuleDefinition?.files?.afterRead !== undefined && typeof capsuleDefinition.files.afterRead !== "function") {
        throw commandError("Invalid Capsule File read hook.", "Declare files.afterRead as a server function.", "INVALID_FILE_READ_HOOK");
    }
    const fileAcl = normalizeFileAcl(capsuleDefinition?.files?.acl);
    const path = await import("node:path");
    let mailLogSink;
    const mail = createMailRuntime(mailConfig, serverEnv, {
        ...options,
        publicOrigin: resolvePublicOrigin(config),
        mailLog: options.mailLog ?? ((event) => mailLogSink?.emit(event)),
    });
    const capsuleEndpoints = capsuleDefinition
        ? endpointHandlersFromCapsuleDefinition(capsuleDefinition)
        : extractEndpoints(serverSource);
    for (const declaredEndpoint of capsuleEndpoints)
        if (declaredEndpoint?.options?.body?.multipart !== undefined)
            validateMultipartIngressPolicy(declaredEndpoint.options.body.multipart);
    const emailEventEndpoints = createEmailEventEndpoints(mailConfig, serverEnv, capsuleDefinition?.emailEvents);
    const stripeCallbackEndpoint = paymentsConfig?.stripe.enabled
        ? options?.createStripeCallbackEndpoint?.(paymentsConfig, serverEnv, options?.stripeCallbackAdmissionFault)
        : null;
    if (paymentsConfig?.stripe.enabled && !stripeCallbackEndpoint) {
        throw commandError("Stripe callback integration is unavailable.", "Build and run this Capsule with matching Sporades generated runtime artifacts.", "STRIPE_CALLBACK_INTEGRATION_UNAVAILABLE");
    }
    const providerEndpoints = [...emailEventEndpoints, ...(stripeCallbackEndpoint ? [stripeCallbackEndpoint] : [])];
    for (const [providerIndex, providerEndpoint] of providerEndpoints.entries()) {
        const conflictsWithCapsule = capsuleEndpoints.some((endpoint) => endpoint.method === providerEndpoint.method && endpoint.path === providerEndpoint.path);
        const conflictsWithProvider = providerEndpoints.slice(0, providerIndex).find((endpoint) => endpoint.method === providerEndpoint.method && endpoint.path === providerEndpoint.path);
        if (conflictsWithCapsule || conflictsWithProvider) {
            const stripeConflict = providerEndpoint.runtimeOwnedStripeCallback || conflictsWithProvider?.runtimeOwnedStripeCallback;
            const error = new Error(stripeConflict
                ? "Stripe callback route conflicts with another Capsule or provider route."
                : "Capsule endpoint conflicts with an email-provider webhook route.");
            error.code = stripeConflict ? "STRIPE_CALLBACK_ROUTE_CONFLICT" : "EMAIL_EVENT_ROUTE_CONFLICT";
            error.hint = "Assign every Capsule endpoint and enabled provider a different path in sporades.json.";
            throw error;
        }
    }
    const endpoints = [...capsuleEndpoints, ...providerEndpoints];
    // A declared multipart endpoint needs live maintenance. Keep maintenance
    // enabled when File storage remains configured as well, so removing the last
    // endpoint cannot strand durable leases from the preceding release.
    const fileIngressEnabled = config.files !== undefined
        || endpoints.some((endpoint) => endpoint?.options?.body?.multipart !== undefined);
    const fileIngressDefinition = normalizeCapsuleFileIngressDefinition(capsuleDefinition?.files, endpoints);
    const schedulePayloadFactoryTimeoutMs = resolveSchedulePayloadFactoryTimeoutMs(config);
    const journeySessionInactivityMinutes = resolveJourneySessionInactivityMinutes(config);
    // Handler sources extracted from Capsule server code are re-created with
    // `new Function`, which only sees globals. Install the sporades/server
    // requireAuth helper there so those handlers resolve the same auth gate.
    globalThis.requireAuth = requireAuth;
    const sqlite = await createRuntimeDatabaseAdapter(databasePath, options?.serviceEnv ?? serverEnv, config);
    const serviceEnv = options?.serviceEnv ?? serverEnv;
    const fileStorage = await createRuntimeFileStorageAdapter({
        config,
        databasePath,
        serviceEnv,
    });
    const schema = capsuleDefinition ? schemaFromCapsuleDefinition(capsuleDefinition) : extractSchema(serverSource);
    const queries = extractQueryHandlersFromCapsule(capsuleDefinition) ?? extractQueryHandlers(serverSource);
    const mutations = (capsuleDefinition
        ? mutationHandlersFromCapsuleDefinition(serverSource, capsuleDefinition)
        : extractMutationHandlers(serverSource));
    const messages = capsuleDefinition
        ? handlersFromCapsuleDefinition(capsuleDefinition.messages, "message")
        : extractMessageHandlers(serverSource);
    let database;
    const jobs = [...jobHandlersFromCapsuleDefinition(capsuleDefinition), ...runtimeOwnedJobHandlers({
            prepareEmailPasswordResetDelivery: (context, payload) => prepareEmailPasswordResetDelivery(database, payload, database.__runtimeJobAttempts.get(context) ?? 1),
            dispatchStripeEvent: async (context, event) => {
                const subscription = capsuleDefinition?.stripeEvents;
                const atomicSubscription = subscription?.options?.consequence === "atomic" ? subscription : undefined;
                const platformConsequence = database.teamBillingDefinition ? applyVerifiedTeamBillingObservation : undefined;
                if (atomicSubscription || platformConsequence) {
                    const result = await runAtomicStripeConsequence(database, context, event, atomicSubscription, platformConsequence);
                    return !atomicSubscription && subscription
                        ? dispatchVerifiedStripeEvent(context, event, subscription)
                        : result;
                }
                return dispatchVerifiedStripeEvent(context, event, subscription);
            },
            performTeamBillingCardIdentity: async (context, payload) => {
                try {
                    return await performTeamBillingCardIdentity(database, context, payload);
                }
                catch (error) {
                    if (!context.signal?.aborted && ((database.__runtimeJobAttempts.get(context) ?? 1) >= 4 || error?.retryable === false)) {
                        await settleExhaustedTeamBillingCardIdentityJob(database, payload);
                    }
                    throw error;
                }
            },
            performTeamBillingCheckout: (context, payload) => performTeamBillingCheckout(database, context, payload, database.__runtimeJobAttempts.get(context) ?? 1),
            expireTeamBillingCheckout: (context, payload) => expireTeamBillingCheckout(database, context, payload),
            performTeamBillingPortal: (context, payload) => performTeamBillingPortal(database, context, payload, database.__runtimeJobAttempts.get(context) ?? 1),
            expireTeamBillingPortal: (context, payload) => expireTeamBillingPortal(database, context, payload),
            performTeamBillingPlanPreview: (context, payload) => performTeamBillingPlanPreview(database, context, payload, database.__runtimeJobAttempts.get(context) ?? 1),
            expireTeamBillingPlanPreview: (context, payload) => expireTeamBillingPlanPreview(database, context, payload),
            performTeamBillingPlanTransition: async (context, payload) => {
                try {
                    return await performTeamBillingPlanTransition(database, context, payload);
                }
                catch (error) {
                    if ((database.__runtimeJobAttempts.get(context) ?? 1) >= 3) {
                        await settleExhaustedTeamBillingManagementJob(database, payload, error?.code);
                    }
                    throw error;
                }
            },
            performTeamBillingSeatConvergence: async (context, payload) => {
                try {
                    return await performTeamBillingSeatConvergence(database, context, payload);
                }
                catch (error) {
                    if ((database.__runtimeJobAttempts.get(context) ?? 1) >= 3) {
                        await settleExhaustedTeamBillingManagementJob(database, payload, error?.code);
                    }
                    throw error;
                }
            },
            performTeamBillingCurrencyHandover: (context, payload) => performTeamBillingCurrencyHandover(database, context, payload, database.__runtimeJobAttempts.get(context) ?? 1),
            performTeamBillingErasure: async (context, payload) => {
                try {
                    return await performTeamBillingErasure(database, context, payload);
                }
                catch (error) {
                    if ((database.__runtimeJobAttempts.get(context) ?? 1) >= 6) {
                        await settleExhaustedTeamBillingErasureJob(database, payload, error?.code);
                    }
                    throw error;
                }
            },
        })];
    const schedules = scheduleDefinitionsFromCapsule(capsuleDefinition, jobs);
    const clock = createRuntimeClock(options?.clock);
    const contextMiddleware = capsuleDefinition?.middleware?.map((middleware) => middleware.toString())
        ?? extractContextMiddleware(serverSource);
    const mutationHooks = extractMutationHooks(serverSource);
    const lifecycleHooks = { init: capsuleDefinition?.hooks?.init, shutdown: capsuleDefinition?.hooks?.shutdown };
    const rowCache = new Map();
    database = {
        adapter: sqlite,
        schema,
        endpoints,
        queries,
        mutations,
        // The compatibility surface behind undeclared mutation names. Only an
        // explicit `implicitMutations: false` drops it; omission stays 0.9.x.
        implicitMutations: capsuleDefinition?.implicitMutations !== false,
        messages,
        jobs,
        schedules,
        accessKeyScopes: capsuleDefinition?.accessKeys?.scopes ?? [],
        securitySession: config.__sporadesSession ?? "container",
        publicOrigin: resolvePublicOrigin(config),
        clock,
        capsuleIdentity: String(config.name ?? "capsule"),
        capsuleIngressOwnerId: capsuleIngressAuthUserId(config.name ?? capsuleDefinition?.name ?? "capsule"),
        fileIngressDefinition,
        fileIngressEnabled,
        scheduleOccurrenceFault: options?.scheduleOccurrenceFault,
        scheduleReconciliationFault: options?.scheduleReconciliationFault,
        notificationIntentFault: options?.notificationIntentFault,
        jobRecoveryFault: options?.jobRecoveryFault,
        schedulePayloadFactoryTimeoutMs,
        schedulePayloadFactoryActive: 0,
        schedulePayloadFactoryWaiters: [],
        schedulePayloadFactoryLanes: new Map(),
        schedulePayloadFactoryControllers: new Map(),
        // Construction is not runtime publication. Hooks may persist Jobs during
        // initialization, but no worker or recovery wake may run until every init
        // gate has accepted this candidate.
        __jobStopped: true,
        __jobLeaseRecoveryTimer: null,
        __jobLeaseRecoveryDueAt: null,
        __jobLeaseRecoveryPromise: null,
        __jobLeaseRecoveryRequestedAt: null,
        __jobActivationDeferred: false,
        __scheduleStopped: true,
        contextMiddleware,
        mutationHooks,
        lifecycleHooks,
        journeyPolicy: normalizeJourneyPolicy(capsuleDefinition?.journey),
        journeySessionInactivityMinutes,
        runtimeDiagnostics: { journey: { sessionInactivityMinutes: journeySessionInactivityMinutes } },
        jobScheduleProvenanceByContext: new WeakMap(),
        __runtimeJobAttempts: new WeakMap(),
        __handlerContextMappingCount: 0,
        rowCache,
        services,
        serverEnv,
        observability,
        paymentsConfig,
        mcp,
        createStripeTeamBillingProvider: options?.createStripeTeamBillingProvider,
        stripeApiBaseUrl: options?.stripeApiBaseUrl,
        cancelTeamBillingCardIdentityJobs: (transaction, operationId) => transaction.prepare(transaction.dialect.sql("UPDATE [sporades_jobs] SET [status] = 'cancelled', [completedAt] = ?, [startedAt] = NULL, [leaseExpiresAt] = NULL, [claimToken] = NULL " +
            "WHERE [handler] = ? AND [idempotencyKey] LIKE ? AND [status] IN ('queued', 'delayed')")).run(database.clock.now().toISOString(), TEAM_BILLING_CARD_IDENTITY_JOB, `team-billing-card-identity:${operationId}:%`),
        enqueueTeamBillingCardIdentityJob: (transaction, payload, idempotencyKey, availableAt) => enqueueRuntimeJob({ ...database, adapter: transaction, __rootDatabase: database }, TEAM_BILLING_CARD_IDENTITY_JOB, payload, idempotencyKey, { maxAttempts: 4, delayMs: 1_000 }, true, availableAt, true),
        enqueueTeamBillingCheckoutJob: (transaction, payload, idempotencyKey) => enqueueRuntimeJob({ ...database, adapter: transaction, __rootDatabase: database }, TEAM_BILLING_CHECKOUT_JOB, payload, idempotencyKey, { maxAttempts: TEAM_BILLING_CHECKOUT_MAX_ATTEMPTS, delayMs: 1_000 }, true),
        enqueueTeamBillingCheckoutExpiryJob: (transaction, payload, idempotencyKey, availableAt) => enqueueRuntimeJob({ ...database, adapter: transaction, __rootDatabase: database }, TEAM_BILLING_CHECKOUT_EXPIRY_JOB, payload, idempotencyKey, undefined, true, availableAt),
        enqueueTeamBillingPortalJob: (transaction, payload, idempotencyKey) => enqueueRuntimeJob({ ...database, adapter: transaction, __rootDatabase: database }, TEAM_BILLING_PORTAL_JOB, payload, idempotencyKey, { maxAttempts: TEAM_BILLING_PORTAL_MAX_ATTEMPTS, delayMs: 1_000 }, true),
        enqueueTeamBillingPortalExpiryJob: (transaction, payload, idempotencyKey, availableAt) => enqueueRuntimeJob({ ...database, adapter: transaction, __rootDatabase: database }, TEAM_BILLING_PORTAL_EXPIRY_JOB, payload, idempotencyKey, undefined, true, availableAt),
        enqueueTeamBillingPlanPreviewJob: (transaction, payload, idempotencyKey) => enqueueRuntimeJob({ ...database, adapter: transaction, __rootDatabase: database }, TEAM_BILLING_PLAN_PREVIEW_JOB, payload, idempotencyKey, { maxAttempts: 3, delayMs: 1_000 }, true),
        enqueueTeamBillingPlanPreviewExpiryJob: (transaction, payload, idempotencyKey, availableAt) => enqueueRuntimeJob({ ...database, adapter: transaction, __rootDatabase: database }, TEAM_BILLING_PLAN_PREVIEW_EXPIRY_JOB, payload, idempotencyKey, { maxAttempts: 3, delayMs: 1_000 }, true, availableAt, true),
        enqueueTeamBillingPlanTransitionJob: (transaction, payload, idempotencyKey, availableAt) => enqueueRuntimeJob({ ...database, adapter: transaction, __rootDatabase: database }, TEAM_BILLING_PLAN_TRANSITION_JOB, payload, idempotencyKey, { maxAttempts: 3, delayMs: 5_000 }, true, availableAt, availableAt !== undefined),
        enqueueTeamBillingSeatConvergenceJob: (transaction, payload, idempotencyKey, availableAt) => enqueueRuntimeJob({ ...database, adapter: transaction, __rootDatabase: database }, TEAM_BILLING_SEAT_CONVERGENCE_JOB, payload, idempotencyKey, { maxAttempts: 3, delayMs: 60_000 }, true, availableAt, availableAt !== undefined),
        enqueueTeamBillingCurrencyHandoverJob: (transaction, payload, idempotencyKey, availableAt) => enqueueRuntimeJob({ ...database, adapter: transaction, __rootDatabase: database }, TEAM_BILLING_CURRENCY_HANDOVER_JOB, payload, idempotencyKey, { maxAttempts: 4, delayMs: 1_000 }, true, availableAt, availableAt !== undefined),
        enqueueTeamBillingErasureJob: (transaction, payload, idempotencyKey, availableAt) => enqueueRuntimeJob({ ...database, adapter: transaction, __rootDatabase: database }, TEAM_BILLING_ERASURE_JOB, payload, idempotencyKey, { maxAttempts: 6, delayMs: 60_000 }, true, availableAt, availableAt !== undefined),
        stageTeamBillingMembershipChange: (teamId) => stageTeamBillingMembershipChange(database, teamId),
        readTeamBillingActorAuth: async (transaction, userId) => {
            if (typeof userId !== "string")
                return null;
            const actor = await transaction.prepare(transaction.dialect.sql("SELECT [id], [displayName], [email], [picture], [isAuthenticated], [isGuest], [provider], [userKind] FROM [sporades_auth_users] WHERE [id] = ?")).get(userId);
            return actor ? Object.freeze({
                userId: actor.id,
                displayName: actor.displayName,
                email: actor.email,
                picture: actor.picture,
                isAuthenticated: Boolean(actor.isAuthenticated),
                isGuest: Boolean(actor.isGuest),
                provider: actor.provider,
                ...(actor.userKind === "service" ? { userKind: "service" } : {}),
            }) : null;
        },
        updateTeamBillingSubscription: async (context, input) => {
            if (typeof database.createStripeTeamBillingProvider !== "function")
                throw commandError("Team Billing provider is unavailable.", "Retry after the configured provider is available.", "TEAM_BILLING_PROVIDER_UNAVAILABLE");
            const provider = database.createStripeTeamBillingProvider({
                enabled: true, config: database.paymentsConfig.stripe, env: database.serverEnv, signal: context?.signal,
                ...(database.stripeApiBaseUrl ? { apiBaseUrl: database.stripeApiBaseUrl } : {}),
            });
            return provider.updateManagedSubscription(Object.freeze({
                mode: input.mode,
                customerId: input.providerCustomerId,
                subscriptionId: input.providerSubscriptionId,
                subscriptionItemId: input.providerSubscriptionItemId,
                sourcePriceId: input.sourcePriceId,
                ...(input.currency ? { currency: input.currency } : {}),
                targetPriceId: input.targetPriceId,
                ...(input.targetProductId ? { targetProductId: input.targetProductId } : {}),
                targetQuantity: input.targetQuantity,
                prorationDate: input.prorationDate,
                idempotencyKey: input.idempotencyKey,
                operationKind: input.operationKind,
                ...(input.quote ? { quote: input.quote } : {}),
                ...(input.resetBillingCycle === true ? { resetBillingCycle: true } : {}),
                ...(input.resume === true ? { resume: true } : {}),
                ...(input.endTrial === true ? { endTrial: true } : {}),
                ...(input.preserveTrial === true ? { preserveTrial: true } : {}),
                ...(input.timing ? { timing: input.timing } : {}),
                ...(input.scheduleId ? { scheduleId: input.scheduleId } : {}),
                ...(input.releaseScheduleId ? { releaseScheduleId: input.releaseScheduleId } : {}),
                ...(input.sourceQuantity !== undefined ? { sourceQuantity: input.sourceQuantity } : {}),
            }));
        },
        quiesceTeamBillingProvider: async (context, input) => {
            if (typeof database.createStripeTeamBillingProvider !== "function")
                throw commandError("Team Billing provider is unavailable.", "Retry after the configured provider is available.", "TEAM_BILLING_PROVIDER_UNAVAILABLE");
            const provider = database.createStripeTeamBillingProvider({
                enabled: true, config: database.paymentsConfig.stripe, env: database.serverEnv, signal: context?.signal,
                ...(database.stripeApiBaseUrl ? { apiBaseUrl: database.stripeApiBaseUrl } : {}),
            });
            return provider.quiesceTeamBilling(input);
        },
        scheduleTeamBillingJobDispatch: () => scheduleCurrentUserJobWorker(database),
        mail,
        ai,
        authConfig: authStatus(config, serverEnv),
        capsuleRateLimiter: createCapsuleRateLimiter(),
        registrationRateLimiter: createCapsuleRateLimiter(),
        registrationThrottle,
        reauthenticationPolicy: capsuleDefinition?.auth?.reauthentication?.purposes ?? null,
        authorizeReauthentication: typeof capsuleDefinition?.auth?.reauthentication?.authorize === "function" ? async function (transaction, auth, purpose) {
            const reauthDatabase = createTransactionDatabase(database, transaction);
            let active = true;
            const assertActive = () => { if (!active)
                throw commandError("Reauthentication access is no longer active.", "Start a new reauthentication attempt.", "REAUTHENTICATION_ACCESS_INACTIVE"); };
            const reauthContext = { purpose: "auth.reauthentication", auth };
            grantPrivilegedDbAccess(reauthContext);
            const holder = createContextHolder(reauthContext);
            try {
                return (await capsuleDefinition.auth.reauthentication.authorize(bindAppContext({ db: createEndpointReadOnlyDatabaseApi(reauthDatabase, () => holder.current, assertActive), auth }, database.app), purpose)) === true;
            }
            finally {
                active = false;
                revokePrivilegedDbAccess(reauthContext);
            }
        } : async () => true,
        passwordResetConfig: resolvePasswordResetConfig(config),
        teamJoinLinkConfig: resolveTeamJoinLinkConfig(config),
        teamApplicationRoles,
        teamBillingDefinition,
        teamBillingErasureObjectKey: (providerObjectId) => teamBillingErasureObjectKey(database, providerObjectId),
        runRegistrationAdmission: typeof capsuleDefinition?.auth?.registration?.admit === "function"
            ? async function (transactionAdapter, evidence, admission) {
                const rootDatabase = this.__rootDatabase ?? this;
                const transaction = this[trustedReadTransactionAdapter] ?? transactionAdapter;
                const registrationDatabase = createTransactionDatabase(rootDatabase, transaction);
                let active = true;
                const assertActive = () => { if (!active)
                    throw commandError("Registration access is no longer active.", "Start a new registration callback.", "REGISTRATION_ACCESS_INACTIVE"); };
                const readContext = { purpose: "auth.registration", evidence, admission };
                grantPrivilegedDbAccess(readContext);
                const readHolder = createContextHolder(readContext);
                try {
                    let decision = null;
                    try {
                        decision = await capsuleDefinition.auth.registration.admit(bindAppContext({ db: createEndpointReadOnlyDatabaseApi(registrationDatabase, () => readHolder.current, assertActive), evidence, admission }, rootDatabase.app));
                    }
                    finally {
                        active = false;
                        revokePrivilegedDbAccess(readContext);
                    }
                    if (!decision || decision.allow !== true)
                        return false;
                    const finalizeContext = { purpose: "auth.registration-finalize", evidence };
                    grantPrivilegedDbAccess(finalizeContext);
                    const finalizeHolder = createContextHolder(finalizeContext);
                    try {
                        await capsuleDefinition.auth.registration.finalize(bindAppContext({ db: createEndpointDatabaseApi(registrationDatabase, () => finalizeHolder.current), evidence }, rootDatabase.app), { ...evidence, state: decision.state });
                    }
                    finally {
                        revokePrivilegedDbAccess(finalizeContext);
                    }
                    return true;
                }
                finally {
                    active = false;
                    revokePrivilegedDbAccess(readContext);
                    await drainPendingLogWrites(registrationDatabase);
                }
            }
            : undefined,
        runTeamJoinAdmission: typeof capsuleDefinition?.teams?.admitJoin === "function"
            ? async function (transactionAdapter, auth, input, signal) {
                const rootDatabase = this.__rootDatabase ?? this;
                const trustedTransaction = this[trustedReadTransactionAdapter] ?? transactionAdapter;
                const admissionDatabase = createTransactionDatabase(rootDatabase, trustedTransaction);
                try {
                    return await withTrustedRead(rootDatabase, {
                        transaction: trustedTransaction,
                        purpose: "teams.join-admission",
                        subject: { teamId: input.teamId, userId: input.userId },
                        signal,
                    }, (trustedDb, assertActive) => capsuleDefinition.teams.admitJoin(createTeamJoinAdmissionContext(admissionDatabase, auth, trustedDb, input.teamId, assertActive), input));
                }
                finally {
                    await drainPendingLogWrites(admissionDatabase);
                }
            }
            : undefined,
        runTeamCreateAdmission: typeof capsuleDefinition?.teams?.admitCreate === "function"
            ? function (transaction, auth, input, signal) {
                return runBoundedTeamPolicy(this, transaction, auth, input, signal, capsuleDefinition.teams.admitCreate.bind(capsuleDefinition.teams), "teams.create-admission");
            } : undefined,
        runTeamDestructivePolicy: typeof capsuleDefinition?.teams?.authorizeDestructive === "function"
            ? function (transaction, auth, input, signal) {
                return runBoundedTeamPolicy(this, transaction, auth, input, signal, capsuleDefinition.teams.authorizeDestructive.bind(capsuleDefinition.teams), "teams.destructive-policy");
            } : undefined,
        runTeamBillingUsage: teamBillingDefinition?.usage
            ? function (transaction, input) {
                return runBoundedTeamPolicy(this, transaction, {}, input, undefined, teamBillingDefinition.usage, "team-billing.usage");
            } : undefined,
        runTeamBillingAuthority: teamBillingDefinition
            ? async function (transactionAdapter, auth, input) {
                const rootDatabase = this.__rootDatabase ?? this;
                const trustedTransaction = this[trustedReadTransactionAdapter] ?? transactionAdapter;
                const policyDatabase = createTransactionDatabase(rootDatabase, trustedTransaction);
                try {
                    return await withTrustedRead(rootDatabase, {
                        transaction: trustedTransaction,
                        purpose: "team-billing.authority",
                        subject: { teamId: input.teamId, userId: auth.userId, operation: input.operation },
                    }, (trustedDb, assertActive) => teamBillingDefinition.authorize(createTeamBillingAuthorityContext(policyDatabase, auth, trustedDb, input.teamId, assertActive), input));
                }
                finally {
                    await drainPendingLogWrites(policyDatabase);
                }
            }
            : undefined,
        fileAcl,
        fileReadHook: capsuleDefinition?.files?.afterRead
            ? createFileReadHook(() => database, capsuleDefinition.files.afterRead.bind(capsuleDefinition.files), () => createFileReadHookContext(database))
            : null,
        fileAccessKeyRead: capsuleDefinition?.files?.accessKeys?.read
            ? Object.freeze({ scopes: Object.freeze([...(capsuleDefinition.files.accessKeys.read.scopes ?? [])]) })
            : null,
        securityPolicy: resolveRuntimeSecurityPolicy(config),
        fileStorage,
        fileMaxSizeBytes,
        fileAllowedMimeTypes,
        httpMaxBodyBytes: resolveHttpMaxBodyBytes(config),
        close: () => {
            database.__scheduleStopped = true;
            abortSchedulePayloadFactories(database);
            for (const timer of database.__scheduleTimers ?? [])
                database.clock.clearTimer(timer);
            database.__scheduleTimers?.clear?.();
            const workerSettlement = stopCurrentUserJobWorker(database);
            database.__notificationIntentShutdownAborting = true;
            const notificationSettlement = stopNotificationIntentWorker(database);
            const scheduleSettlement = settleActiveScheduleWork(database);
            let mailSettlement;
            let mailStartError;
            try {
                mailSettlement = Promise.resolve(database.mail.close());
                void mailSettlement.catch(() => { });
            }
            catch (error) {
                mailStartError = error;
            }
            const closeResources = () => {
                const failures = [];
                const pending = [];
                const resources = [
                    () => database.observability.close(),
                    () => shutdownClamavRuntime(database),
                    () => {
                        if (mailStartError !== undefined)
                            throw mailStartError;
                        return mailSettlement;
                    },
                    () => database.adapter.close(),
                    () => database.fileStorage.close(),
                ];
                for (const [index, closeResource] of resources.entries()) {
                    const captureFailure = (error) => {
                        failures.push({ index, error });
                    };
                    try {
                        const result = closeResource();
                        if (result && typeof result.then === "function") {
                            pending.push(Promise.resolve(result).then(undefined, captureFailure));
                        }
                    }
                    catch (error) {
                        captureFailure(error);
                    }
                }
                const finish = () => {
                    const errors = failures.sort((left, right) => left.index - right.index).map(({ error }) => error);
                    if (errors.length > 1)
                        throw new AggregateError(errors, "Multiple runtime resources failed to close.");
                    if (errors.length === 1)
                        throw errors[0];
                };
                return pending.length > 0 ? Promise.all(pending).then(finish) : finish();
            };
            const runtimeSettlements = [workerSettlement, notificationSettlement, scheduleSettlement].filter(Boolean).map((settlement) => Promise.resolve(settlement));
            if (runtimeSettlements.length === 0)
                return closeResources();
            return (async () => {
                let workerError;
                let closeError;
                let workerRejected = false;
                let closeRejected = false;
                try {
                    await Promise.all(runtimeSettlements);
                }
                catch (error) {
                    workerRejected = true;
                    workerError = error;
                }
                try {
                    await closeResources();
                }
                catch (error) {
                    closeRejected = true;
                    closeError = error;
                }
                if (workerRejected && closeRejected)
                    throw new AggregateError([workerError, closeError], "Runtime settlement and resource closure both failed.");
                if (workerRejected)
                    throw workerError;
                if (closeRejected)
                    throw closeError;
            })();
        },
        __deferJobExecution: () => {
            database.__jobActivationDeferred = true;
            const activeWorker = database.__jobWorkerPromise;
            const completeSettlement = stopCurrentUserJobWorker(database);
            // A previously initialized test or internal candidate may already own a
            // read-only lease scan. Keep that scan in the single-flight chain so the
            // post-teardown activation can retain an immediate rerun behind it, but
            // do await any handler-bearing worker before treating the candidate as
            // safely gated.
            Promise.resolve(completeSettlement).catch(() => { });
            return activeWorker ? Promise.resolve(activeWorker) : undefined;
        },
        __activateJobExecution: async (recoveryAt) => {
            database.__jobActivationDeferred = false;
            activateCurrentUserJobExecution(database, recoveryAt);
            if (database.__notificationDeliveryEnabled)
                activateNotificationIntentWorker(database);
        },
        __preflightJobExecutionActivation: () => {
            preflightCurrentUserJobExecution(database);
        },
    };
    database.__publishAccessKeyScopes = () => database.adapter.writeSystemMetadata("accessKeyScopes", JSON.stringify(database.accessKeyScopes ?? []));
    database.init = async () => {
        if (database.__runtimeInitialized)
            return;
        try {
            if (!await initializeClamavRuntime(database))
                throw commandError("Required File inspection is unavailable.", "Check ClamAV signatures and the local daemon socket.", "FILE_INSPECTION_UNAVAILABLE");
            if (database.lifecycleHooks.init !== undefined) {
                if (typeof database.lifecycleHooks.init !== "function")
                    throw commandError("Invalid Capsule init hook.", "Declare hooks.init as a function.");
                const context = createMutationContext(database, { userId: "__lifecycle__", displayName: "Capsule lifecycle", email: null, picture: null, isAuthenticated: false, isGuest: false, provider: "lifecycle" }, { ordinaryCredential: false });
                await runLifecycleHook(database.lifecycleHooks.init, context);
            }
            if (database.teamBillingDefinition) {
                await repairTeamBillingPlanPreviewExpiries(database);
                await repairTeamBillingCurrencyHandovers(database);
                await repairTeamBillingCardIdentities(database);
                await repairTeamBillingDesiredStateAtStartup(database);
                await repairTeamBillingErasureStateAtStartup(database);
            }
            database.__scheduleTimers = new Set();
            database.__activeScheduleOccurrences = new Set();
            database.__scheduleRecoveryTimer = null;
            database.__scheduleRecoveryDueAt = null;
            database.__scheduleRecoveryPromise = null;
            database.__scheduleLegacyDiscoveryTimer = null;
            await refreshIngressMaintenanceState(database, { discoverInterruptedDelivery: true });
            const notificationDeliveryEnabled = database.mail.enabled || await notificationIntentStorageExists(database.adapter);
            database.__notificationDeliveryEnabled = notificationDeliveryEnabled;
            database.__notificationIntentStorageVerified = false;
            // A PostgreSQL storage bootstrap failure here (RESOURCE_BUSY from
            // pg_try_advisory_xact_lock contention with another replica restarting
            // concurrently, or RESOURCE_STORAGE_ERROR) must not be fatal to init():
            // every PostgreSQL resource-scope acquisition already runs this exact
            // idempotent bootstrap lazily as its own retryable caller
            // (src/resource-runtime.ts). The delivery worker also verifies storage
            // before its first query and retries that gate on its recovery-scan
            // interval, so a rejected bootstrap never admits delivery against an
            // unverified schema while transient contention remains recoverable. This
            // mirrors the fire-and-forget treatment activateNotificationIntentWorker
            // already gives the worker itself, but stays awaited (not detached) so a
            // non-PostgreSQL bootstrap's synchronous CREATE TABLE still completes
            // before the worker starts immediately after it.
            if (notificationDeliveryEnabled) {
                try {
                    await ensureNotificationIntentStorage(database.adapter);
                    database.__notificationIntentStorageVerified = true;
                }
                catch (error) {
                    void Promise.resolve(database.log?.emit?.({ category: "platform", event: "notification.storage.bootstrap_failed", level: "error", message: "Notification storage bootstrap failed", data: { code: String(error?.code ?? "NOTIFICATION_STORAGE_BOOTSTRAP_FAILED").slice(0, 80) } })).catch(() => { });
                }
            }
            if (ingressAuditMaintenanceIsDue(database))
                await runIngressAuditOutboxDrain(database);
            // Recovery may classify durable state while the candidate is stopped,
            // but it returns the retained wake instead of arming it. Publication is
            // the single boundary that releases both Job and Schedule work.
            const earliestFutureLeaseAt = await recoverExpiredJobLeases(database);
            await recoverPendingScheduleOccurrences(database, { validateOnly: true });
            preflightStaticScheduleTimers(database);
            const reconciled = await reconcileSchedules(database);
            database.__scheduleStopped = false;
            startStaticSchedules(database, reconciled.timerPlans);
            if (database.fileIngressEnabled) {
                await runPeriodicIngressSweep(database);
                startPeriodicIngressSweep(database);
            }
            scheduleIngressAuditOutboxMaintenance(database);
            if (!database.__jobActivationDeferred) {
                // Orderly shutdown deliberately retains queued and delayed Jobs. A
                // fresh runtime has no inherited worker/wake timer, so activation
                // releases recovery plus one normal pass to rediscover durable work.
                activateCurrentUserJobExecution(database, earliestFutureLeaseAt);
                if (notificationDeliveryEnabled)
                    activateNotificationIntentWorker(database);
            }
            await recoverReconciledSchedules(database, reconciled.recoveredOccurrences);
            // A fresh initial runtime publishes here. Dev replacement candidates are
            // deferred and publish only after activation preflight succeeds.
            if (!database.__jobActivationDeferred)
                await database.__publishAccessKeyScopes();
            database.__runtimeInitialized = true;
        }
        catch (error) {
            database.__scheduleStopped = true;
            abortSchedulePayloadFactories(database);
            for (const timer of database.__scheduleTimers ?? [])
                database.clock.clearTimer(timer);
            database.__scheduleTimers?.clear?.();
            database.__scheduleRecoveryTimer = null;
            database.__scheduleRecoveryDueAt = null;
            database.__scheduleLegacyDiscoveryTimer = null;
            database.__notificationIntentShutdownAborting = true;
            const notificationSettlement = stopNotificationIntentWorker(database);
            let mailSettlement;
            try {
                mailSettlement = Promise.resolve(database.mail.close());
            }
            catch (cleanupError) {
                mailSettlement = Promise.reject(cleanupError);
            }
            void mailSettlement.catch(() => { });
            const settlements = [stopCurrentUserJobWorker(database), notificationSettlement, mailSettlement, settleActiveScheduleWork(database), shutdownClamavRuntime(database)]
                .filter(Boolean)
                .map((pending) => Promise.resolve(pending));
            const cleanup = await Promise.allSettled(settlements);
            database.__runtimeInitialized = false;
            const cleanupFailures = cleanup.filter((result) => result.status === "rejected").map((result) => result.reason);
            if (cleanupFailures.length > 0) {
                throw new AggregateError([error, ...cleanupFailures], "Runtime initialization and cleanup both failed.");
            }
            throw error;
        }
    };
    database.shutdown = () => {
        if (database.__shutdownPromise)
            return database.__shutdownPromise;
        const shutdownPromise = (async () => {
            const failures = [];
            let workerSettlement;
            try {
                database.__scheduleStopped = true;
                workerSettlement = stopCurrentUserJobWorker(database);
            }
            catch (error) {
                failures.push(error);
            }
            let notificationWorkerSettlement;
            let mailSettlement;
            try {
                database.__notificationIntentShutdownAborting = true;
                notificationWorkerSettlement = stopNotificationIntentWorker(database);
            }
            catch (error) {
                failures.push(error);
            }
            // Abort deliveries which began before shutdown without terminally
            // closing mail: the Capsule shutdown hook retains ctx.mail authority.
            // The global close follows the hook after every earlier delivery and
            // durable notification reservation has settled.
            try {
                mailSettlement = Promise.resolve(database.mail.abortActiveDeliveries?.());
                void mailSettlement.catch(() => { });
            }
            catch (error) {
                failures.push(error);
            }
            if (notificationWorkerSettlement) {
                try {
                    await notificationWorkerSettlement;
                }
                catch (error) {
                    failures.push(error);
                }
            }
            if (mailSettlement) {
                try {
                    await mailSettlement;
                }
                catch (error) {
                    failures.push(error);
                }
            }
            try {
                abortSchedulePayloadFactories(database);
                for (const timer of database.__scheduleTimers ?? [])
                    database.clock.clearTimer(timer);
                database.__scheduleTimers?.clear?.();
                database.__scheduleRecoveryTimer = null;
                database.__scheduleRecoveryDueAt = null;
                database.__scheduleLegacyDiscoveryTimer = null;
            }
            catch (error) {
                failures.push(error);
            }
            if (workerSettlement) {
                try {
                    await workerSettlement;
                }
                catch (error) {
                    failures.push(error);
                }
            }
            try {
                await settleActiveScheduleWork(database);
            }
            catch (error) {
                failures.push(error);
            }
            if (database.__runtimeInitialized && database.lifecycleHooks.shutdown !== undefined) {
                try {
                    if (typeof database.lifecycleHooks.shutdown !== "function")
                        throw commandError("Invalid Capsule shutdown hook.", "Declare hooks.shutdown as a function.");
                    const context = createMutationContext(database, { userId: "__lifecycle__", displayName: "Capsule lifecycle", email: null, picture: null, isAuthenticated: false, isGuest: false, provider: "lifecycle" }, { ordinaryCredential: false });
                    await runLifecycleHook(database.lifecycleHooks.shutdown, context);
                }
                catch (error) {
                    failures.push(error);
                }
            }
            try {
                await shutdownClamavRuntime(database);
            }
            catch (error) {
                failures.push(error);
            }
            try {
                await database.mail.close();
            }
            catch (error) {
                failures.push(error);
            }
            database.__runtimeInitialized = false;
            if (failures.length === 1)
                throw failures[0];
            if (failures.length > 1)
                throw new AggregateError(failures, "Multiple runtime resources failed to shut down.");
        })();
        database.__shutdownPromise = shutdownPromise;
        shutdownPromise.catch(() => { if (database.__shutdownPromise === shutdownPromise)
            database.__shutdownPromise = null; });
        return shutdownPromise;
    };
    database.log = createRuntimeLogSink({
        database: sqlite,
        config,
        serverEnv: { ...serverEnv, ...serviceRedactionValues(services) },
        services,
        dataDir: path.dirname(databasePath),
    });
    database.app = Object.freeze({ get publicOrigin() { return database.publicOrigin; } });
    if (["hosted", "container"].includes(config.__sporadesSession) && isLocalPublicOrigin(database.publicOrigin) && !options?.runtimeActionOnly) {
        database.log.emit({ category: "platform", event: "app.publicOrigin.unresolved", level: "error",
            message: "No non-local public origin resolved. Configure deploy.publicOrigin or SPORADES_PUBLIC_ORIGIN for Container sessions, or the Hosted canonical domain.", data: null });
    }
    mailLogSink = database.log;
    database.audit = createPrivilegedAuditEmitter(database.log);
    await sqlite.ensureSystemTable();
    if (options?.runtimeActionOnly) {
        const retainedScopes = await sqlite.readSystemMetadata("accessKeyScopes");
        try {
            const parsed = retainedScopes ? JSON.parse(retainedScopes.value) : [];
            database.accessKeyScopes = Array.isArray(parsed) && parsed.every((scope) => typeof scope === "string") ? parsed : [];
        }
        catch {
            database.accessKeyScopes = [];
        }
    }
    await sqlite.ensureAuthStorage(database.authConfig);
    // Reconcile the former single `active` OAuth admission key before this
    // runtime can accept a callback. Retirement is deliberately a separate,
    // bounded pass: it removes only keys whose grace and outstanding states have
    // both expired.
    if (database.runRegistrationAdmission) {
        await reconcileOAuthRegistrationKeys(database);
        await retireOAuthRegistrationKeys(database);
    }
    await sqlite.ensureUserPreferencesStorage();
    await sqlite.ensureTeamsStorage();
    if (teamBillingDefinition)
        await sqlite.ensureTeamBillingStorage();
    await ensureJobStorage(sqlite);
    await ensureScheduleStorage(sqlite, options?.scheduleStorageFault);
    await sqlite.ensureFileStorage();
    // A release can remove its final multipart endpoint and optional File storage
    // while ingress or audit-retention work remains durable. Scanner/sweep
    // resources follow only active ingress receipts; the audit outbox carries its
    // own deadline so a delivered row can sleep until its 24-hour expiry.
    await refreshIngressMaintenanceState(database, { discoverInterruptedDelivery: true });
    await sqlite.ensureLogStorage();
    if (missingEnvEvent) {
        try {
            await sqlite.insertLogIndexEvent(missingEnvEvent);
            await sqlite.pruneLogIndex(logIndexLimit(config));
        }
        catch { /* JSONL remains authoritative. */ }
    }
    options?.onJobQueueReady?.(database);
    if (!options?.runtimeActionOnly) {
        await reportIngressSweepSelectionFailure(database, await sweepExpiredFileIngress(database, { now: database.clock.now().toISOString() }));
    }
    if (!options?.runtimeActionOnly) {
        await recoverInvalidRetainedJobState(database);
        await recoverExpiredJobLeases(database);
        assertValidReferenceTargets(schema);
        await sqlite.migrateAppSchema(schema);
    }
    return database;
}
function validateStripeEventSubscription(subscription) {
    if (subscription === undefined)
        return;
    const invalid = () => commandError("Invalid Stripe-event declaration.", "Use stripeEvent(handler) or stripeEvent({ consequence: \"atomic\" }, handler).", "INVALID_STRIPE_EVENT_DECLARATION");
    if (!subscription || typeof subscription !== "object" || Array.isArray(subscription) || subscription.kind !== "stripeEvent" || typeof subscription.handler !== "function") {
        throw invalid();
    }
    const keys = Object.keys(subscription).sort();
    if (subscription.options === undefined) {
        if (keys.length !== 2 || keys[0] !== "handler" || keys[1] !== "kind")
            throw invalid();
        return;
    }
    const options = subscription.options;
    if (keys.length !== 3 || keys[0] !== "handler" || keys[1] !== "kind" || keys[2] !== "options"
        || !options || typeof options !== "object" || Array.isArray(options)
        || Object.keys(options).length !== 1 || options.consequence !== "atomic"
        || subscription[atomicStripeEventDefinitionBrand] !== true
        || !Object.isFrozen(subscription) || !Object.isFrozen(options))
        throw invalid();
}
function resolveJourneySessionInactivityMinutes(config = {}) {
    const value = config.journey?.sessionInactivityMinutes;
    if (typeof value !== "number" || !Number.isFinite(value))
        return 30;
    return Math.min(1_440, Math.max(1, Math.round(value)));
}
async function reconcileSchedules(database) {
    const now = database.clock.now();
    const declaredNames = new Set(database.schedules.map((definition) => definition.name));
    for (let attempt = 0;; attempt += 1) {
        let candidateArmed = false;
        try {
            return await database.adapter.withTransaction(async (transactionAdapter) => {
                const sql = transactionAdapter.dialect.sql;
                // Serialize the complete declaration set, including an empty set. Per-row
                // locks cannot make removal and first declaration one publication boundary.
                await transactionAdapter.prepare(sql("UPDATE [sporades] SET [value]=[value] WHERE [key]='schedule-reconciliation-lock'")).run();
                const persisted = await transactionAdapter.prepare(sql("SELECT * FROM [sporades_schedules]")).all();
                for (const row of persisted) {
                    if (!scheduleCursorStateIsConsistent(row.enabled, row.exhausted, row.nextOccurrence)
                        || (row.nextOccurrence !== null && row.nextOccurrence !== undefined && !isCanonicalJobTimestamp(row.nextOccurrence))) {
                        throw commandError("Stored Schedule state is invalid.", "Repair or remove the malformed Schedule before restarting the Capsule.", "SCHEDULE_STATE_INVALID");
                    }
                }
                const legacyLineages = await transactionAdapter.prepare(sql("SELECT [scheduleName], [definitionFingerprint], [adoptionOpen] FROM [sporades_schedule_legacy_adoption]")).all();
                const legacyLineageByName = new Map(legacyLineages.map((lineage) => [String(lineage.scheduleName), lineage]));
                const plans = [];
                for (const definition of database.schedules) {
                    const row = persisted.find((candidate) => candidate.name === definition.name);
                    const changed = !row || row.definitionFingerprint !== definition.fingerprint || Boolean(row.enabled) !== definition.enabled;
                    let nextOccurrence = null;
                    let exhausted = false;
                    let recoveredOccurrence = null;
                    if (definition.enabled) {
                        const retainedExhaustion = !changed && Number(row?.exhausted) === 1 && row?.nextOccurrence == null;
                        if (retainedExhaustion) {
                            exhausted = true;
                        }
                        else if (changed || row?.nextOccurrence === null || row?.nextOccurrence === undefined) {
                            nextOccurrence = nextScheduleOccurrence(definition.fields, now, definition.effectiveTimezone).toISOString();
                        }
                        else {
                            nextOccurrence = String(row.nextOccurrence);
                            if (Date.parse(nextOccurrence) <= now.getTime()) {
                                let latest = new Date(nextOccurrence);
                                let successor = nextScheduleCursor(definition, latest);
                                while (!successor.exhausted && Date.parse(successor.nextOccurrence) <= now.getTime()) {
                                    latest = new Date(successor.nextOccurrence);
                                    successor = nextScheduleCursor(definition, latest);
                                }
                                if (definition.missedRun === "latest") {
                                    recoveredOccurrence = latest;
                                    // Keep the final due cursor durable until occurrence
                                    // finalization commits its Job/outcome and terminal cursor
                                    // together. A process loss after reconciliation can then
                                    // recover the same occurrence instead of preserving a
                                    // prematurely exhausted Schedule that never created it.
                                    if (successor.exhausted) {
                                        nextOccurrence = latest.toISOString();
                                        exhausted = false;
                                    }
                                    else {
                                        nextOccurrence = successor.nextOccurrence;
                                    }
                                }
                                else {
                                    nextOccurrence = successor.nextOccurrence;
                                    exhausted = successor.exhausted;
                                }
                            }
                        }
                    }
                    plans.push({ definition, row, nextOccurrence, exhausted, recoveredOccurrence, generationToken: randomUUID() });
                }
                // Every declaration, including calendars with no possible future instant,
                // has now been evaluated without mutating durable state.
                for (const row of persisted) {
                    if (!declaredNames.has(String(row.name))) {
                        await transactionAdapter.prepare(sql("UPDATE [sporades_schedule_legacy_adoption] SET [definitionFingerprint]=?, [adoptionOpen]=0 WHERE [scheduleName]=?")).run(row.definitionFingerprint, row.name);
                        await transactionAdapter.prepare(sql("INSERT INTO [sporades_schedule_legacy_adoption] ([scheduleName], [definitionFingerprint], [adoptionOpen]) VALUES (?, ?, 0) ON CONFLICT ([scheduleName]) DO NOTHING")).run(row.name, row.definitionFingerprint);
                        await transactionAdapter.prepare(sql("DELETE FROM [sporades_schedules] WHERE [name]=?")).run(row.name);
                    }
                }
                const updateScheduleSql = sql("UPDATE [sporades_schedules] SET [definitionFingerprint]=?, [generationToken]=?, [expression]=?, [effectiveTimezone]=?, " +
                    "[missedRunPolicy]=?, [enabled]=?, [exhausted]=?, [nextOccurrence]=? WHERE [name]=?");
                for (const { definition, row, nextOccurrence, exhausted, generationToken } of plans) {
                    // Every successful runtime publication receives a fresh incarnation. A
                    // same-definition restart transfers only its still-pending work; changed,
                    // disabled, removed, and later-restored generations never inherit it.
                    const sameEnabledDefinition = Boolean(row) && Boolean(row.enabled) && definition.enabled
                        && row.definitionFingerprint === definition.fingerprint;
                    const legacyLineage = legacyLineageByName.get(definition.name);
                    const legacyAdoptionOpen = sameEnabledDefinition
                        && Number(legacyLineage?.adoptionOpen) === 1
                        && legacyLineage?.definitionFingerprint === definition.fingerprint;
                    definition.__adoptLegacyPendingOccurrences = legacyAdoptionOpen;
                    if (row) {
                        await database.scheduleReconciliationFault?.("before-generation-lock", { scheduleName: definition.name });
                        // Lock and rotate the durable Schedule before scanning its pending
                        // work. An outgoing claim holds this row until its occurrence insert
                        // commits, so the transfer below cannot miss that insert on Postgres.
                        await transactionAdapter.prepare(updateScheduleSql).run(definition.fingerprint, generationToken, definition.expression, definition.effectiveTimezone, definition.missedRun, definition.enabled ? 1 : 0, exhausted ? 1 : 0, nextOccurrence, definition.name);
                    }
                    else {
                        await transactionAdapter.prepare(sql("INSERT INTO [sporades_schedules] ([name], [definitionFingerprint], [generationToken], [expression], [effectiveTimezone], [missedRunPolicy], [enabled], [exhausted], [nextOccurrence]) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")).run(definition.name, definition.fingerprint, generationToken, definition.expression, definition.effectiveTimezone, definition.missedRun, definition.enabled ? 1 : 0, exhausted ? 1 : 0, nextOccurrence);
                    }
                    if (!legacyAdoptionOpen) {
                        await transactionAdapter.prepare(sql("UPDATE [sporades_schedule_legacy_adoption] SET [definitionFingerprint]=?, [adoptionOpen]=0 WHERE [scheduleName]=?")).run(definition.fingerprint, definition.name);
                        await transactionAdapter.prepare(sql("INSERT INTO [sporades_schedule_legacy_adoption] ([scheduleName], [definitionFingerprint], [adoptionOpen]) VALUES (?, ?, 0) ON CONFLICT ([scheduleName]) DO NOTHING")).run(definition.name, definition.fingerprint);
                    }
                    if (sameEnabledDefinition) {
                        await transactionAdapter.prepare(sql("UPDATE [sporades_schedule_occurrences] SET [definitionFingerprint]=?, [generationToken]=? WHERE [scheduleName]=? AND [status]='pending' AND [definitionFingerprint]=? AND ([generationToken]=? OR ([generationToken] IS NULL AND ? IS NULL))")).run(definition.fingerprint, generationToken, definition.name, definition.fingerprint, row.generationToken ?? null, row.generationToken ?? null);
                    }
                    if (legacyAdoptionOpen) {
                        await transactionAdapter.prepare(sql("UPDATE [sporades_schedule_occurrences] SET [definitionFingerprint]=?, [generationToken]=? WHERE [scheduleName]=? AND [status]='pending' AND [definitionFingerprint] IS NULL AND [generationToken] IS NULL")).run(definition.fingerprint, generationToken, definition.name);
                    }
                    definition.nextOccurrence = nextOccurrence;
                    definition.exhausted = exhausted;
                    definition.generationToken = generationToken;
                }
                candidateArmed = true;
                return {
                    recoveredOccurrences: plans.filter(({ recoveredOccurrence }) => recoveredOccurrence).map(({ definition, recoveredOccurrence }) => ({ definition, recoveredOccurrence })),
                    timerPlans: plans.filter(({ definition, nextOccurrence, exhausted }) => definition.enabled && !exhausted && nextOccurrence !== null).map(({ definition }) => ({ definition })),
                };
            });
        }
        catch (error) {
            // node:sqlite operations are synchronous. A busy timeout would block the
            // event loop and prevent the owning candidate from reaching COMMIT, so
            // overlapping candidates yield and retry the not-yet-published attempt.
            if (candidateArmed || database.adapter.engine !== "sqlite" || attempt >= 100 || !String(error?.message ?? "").includes("database is locked"))
                throw error;
            await new Promise((resolve) => setTimeout(resolve, Math.min(25, attempt + 1)));
        }
    }
}
async function recoverReconciledSchedules(database, recoveredOccurrences) {
    try {
        for (const { definition, recoveredOccurrence } of recoveredOccurrences) {
            await recordScheduledOccurrence(database, definition, recoveredOccurrence);
        }
        await recoverPendingScheduleOccurrences(database);
    }
    catch (error) {
        try {
            await database.log.emit({ category: "platform", event: "schedule.occurrence.recovery_failed", level: "error", message: "Pending Scheduled occurrence recovery failed", data: { code: String(error?.code ?? "SCHEDULE_RECOVERY_FAILED").slice(0, 80) } });
        }
        catch { }
        if (!database.__scheduleStopped)
            schedulePendingOccurrenceRecovery(database, new Date(database.clock.now().getTime() + SCHEDULE_RECOVERY_RETRY_MS).toISOString());
    }
}
const MAX_NATIVE_TIMER_DELAY_MS = 2_147_483_647;
const SCHEDULE_RECOVERY_RETRY_MS = 1_000;
const LEGACY_SCHEDULE_DISCOVERY_INTERVAL_MS = 1_000;
const LEGACY_SCHEDULE_DISCOVERY_LIMIT = 100;
const INGRESS_SWEEP_INTERVAL_MS = 60_000;
const INGRESS_AUDIT_OUTBOX_INTERVAL_MS = 1_000;
const INGRESS_AUDIT_RETENTION_MS = 24 * 60 * 60 * 1000;
function ingressAuditMaintenanceIsDue(database) {
    const dueAt = Date.parse(String(database.__ingressAuditMaintenanceAt ?? ""));
    return Number.isFinite(dueAt) && dueAt <= database.clock.now().getTime();
}
async function refreshIngressMaintenanceState(database, options = {}) {
    const state = await database.adapter.readIngressMaintenanceState();
    database.fileIngressEnabled = database.fileIngressEnabled || state.ingressRequired;
    if (options.discoverInterruptedDelivery && state.auditDeliveryRequired)
        database.__ingressAuditRecoveryPending = true;
    if (state.auditDeliveryRequired) {
        database.__ingressAuditMaintenanceAt = database.clock.now().toISOString();
        return;
    }
    const deliveredAt = Date.parse(String(state.earliestDeliveredAt ?? ""));
    database.__ingressAuditMaintenanceAt = Number.isFinite(deliveredAt)
        ? new Date(deliveredAt + INGRESS_AUDIT_RETENTION_MS).toISOString()
        : null;
}
async function runIngressAuditOutboxDrain(database) {
    if (database.__ingressAuditOutboxPromise)
        return database.__ingressAuditOutboxPromise;
    const run = (async () => {
        if (database.__ingressAuditRecoveryPending) {
            database.__ingressAuditRecoveryPending = !(await recoverIngressClaimAuditOutbox(database));
        }
        await drainIngressClaimAuditOutbox(database);
        try {
            await refreshIngressMaintenanceState(database);
        }
        catch {
            database.__ingressAuditMaintenanceAt = new Date(database.clock.now().getTime() + INGRESS_AUDIT_OUTBOX_INTERVAL_MS).toISOString();
        }
    })();
    database.__ingressAuditOutboxPromise = run;
    try {
        await run;
    }
    finally {
        if (database.__ingressAuditOutboxPromise === run)
            database.__ingressAuditOutboxPromise = null;
        scheduleIngressAuditOutboxMaintenance(database);
    }
}
function scheduleIngressAuditOutboxMaintenance(database) {
    if (database.__ingressAuditOutboxTimer != null) {
        database.clock.clearTimer(database.__ingressAuditOutboxTimer);
        database.__scheduleTimers?.delete(database.__ingressAuditOutboxTimer);
        database.__ingressAuditOutboxTimer = null;
    }
    if (database.__scheduleStopped || database.__ingressAuditMaintenanceAt == null)
        return;
    const dueAt = Date.parse(String(database.__ingressAuditMaintenanceAt));
    const delayMs = Number.isFinite(dueAt)
        ? Math.max(INGRESS_AUDIT_OUTBOX_INTERVAL_MS, dueAt - database.clock.now().getTime())
        : INGRESS_AUDIT_OUTBOX_INTERVAL_MS;
    const timer = database.clock.setTimer(async () => {
        database.__scheduleTimers?.delete(timer);
        if (database.__ingressAuditOutboxTimer === timer)
            database.__ingressAuditOutboxTimer = null;
        await runIngressAuditOutboxDrain(database);
    }, Math.min(MAX_NATIVE_TIMER_DELAY_MS, delayMs));
    database.__scheduleTimers?.add(timer);
    database.__ingressAuditOutboxTimer = timer;
}
async function runPeriodicIngressSweep(database) {
    if (database.__ingressSweepPromise)
        return database.__ingressSweepPromise;
    const run = (async () => {
        try {
            await reportIngressSweepSelectionFailure(database, await sweepExpiredFileIngress(database, { now: database.clock.now().toISOString() }));
        }
        catch {
            // Cleanup is maintenance: it must never make the serving runtime unhealthy.
            await database.log.emit({ category: "platform", event: "file.ingress.cleanup-failed", level: "warn", message: "Multipart ingress lifecycle event", data: { schema: "v1", outcome: "failed", code: "INGRESS_SWEEP_STORAGE_FAILED" } });
        }
    })();
    database.__ingressSweepPromise = run;
    try {
        await run;
    }
    finally {
        if (database.__ingressSweepPromise === run)
            database.__ingressSweepPromise = null;
    }
}
async function reportIngressSweepSelectionFailure(database, result) {
    if (result?.scanned !== 0 || result?.cleaned?.length !== 0 || !result?.failures?.some((failure) => failure?.code === "INGRESS_SWEEP_STORAGE_FAILED"))
        return;
    try {
        await database.log.emit({ category: "platform", event: "file.ingress.cleanup-failed", level: "warn", message: "Multipart ingress lifecycle event", data: { schema: "v1", outcome: "failed", code: "INGRESS_SWEEP_STORAGE_FAILED" } });
    }
    catch { }
}
function startPeriodicIngressSweep(database) {
    const arm = () => {
        if (database.__scheduleStopped)
            return;
        const timer = database.clock.setTimer(async () => {
            database.__scheduleTimers?.delete(timer);
            await runPeriodicIngressSweep(database);
            arm();
        }, INGRESS_SWEEP_INTERVAL_MS);
        database.__scheduleTimers?.add(timer);
        database.__ingressSweepTimer = timer;
    };
    arm();
}
function settleActiveScheduleWork(database) {
    const active = new Set(database.__activeScheduleOccurrences ?? []);
    if (database.__scheduleRecoveryPromise)
        active.add(database.__scheduleRecoveryPromise);
    if (database.__ingressSweepPromise)
        active.add(database.__ingressSweepPromise);
    if (database.__ingressAuditOutboxPromise)
        active.add(database.__ingressAuditOutboxPromise);
    if (active.size === 0)
        return undefined;
    return Promise.allSettled([...active]).then(() => undefined);
}
function preflightStaticScheduleTimers(database) {
    for (const definition of database.schedules) {
        if (!definition.enabled)
            continue;
        const timer = database.clock.setTimer(() => { }, MAX_NATIVE_TIMER_DELAY_MS);
        database.clock.clearTimer(timer);
    }
}
function startStaticSchedules(database, timerPlans) {
    database.__scheduleTimers ??= new Set();
    database.__activeScheduleOccurrences ??= new Set();
    for (const { definition } of timerPlans) {
        const arm = () => {
            if (database.__scheduleStopped || !definition.enabled || definition.exhausted || definition.nextOccurrence == null)
                return;
            const occurrence = new Date(definition.nextOccurrence);
            const timer = database.clock.setTimer(() => {
                database.__scheduleTimers.delete(timer);
                // Native timers clamp delays above 2^31-1 milliseconds to one
                // millisecond. Long recurrences therefore wake in bounded chunks and
                // must prove the nominal occurrence is due before creating durable
                // Schedule or Job state.
                if (occurrence.getTime() > database.clock.now().getTime()) {
                    arm();
                    return;
                }
                const active = recordScheduledOccurrence(database, definition, occurrence).catch(async (error) => {
                    database.log.emit({ category: "platform", event: "schedule.occurrence.enqueue_failed", level: "error", message: "Scheduled occurrence could not enqueue its Job", data: { scheduleName: definition.name, scheduledFor: occurrence.toISOString(), code: String(error?.code ?? "SCHEDULE_ENQUEUE_FAILED").slice(0, 80) } });
                }).finally(() => {
                    database.__activeScheduleOccurrences.delete(active);
                    if (database.__scheduleStopped)
                        return;
                    arm();
                });
                database.__activeScheduleOccurrences.add(active);
                return active;
            }, Math.min(MAX_NATIVE_TIMER_DELAY_MS, Math.max(0, occurrence.getTime() - database.clock.now().getTime())));
            database.__scheduleTimers.add(timer);
        };
        arm();
    }
    scheduleLateLegacyOccurrenceDiscovery(database);
}
async function recordScheduledOccurrence(database, definition, occurrence) {
    const claim = await claimScheduledOccurrence(database, definition, occurrence);
    if (!claim) {
        // Another runtime owns this exact occurrence. Advance only this runtime's
        // timer cursor; the winner owns durable Schedule bookkeeping.
        const successor = nextScheduleCursor(definition, occurrence);
        definition.nextOccurrence = successor.nextOccurrence;
        definition.exhausted = successor.exhausted;
        return null;
    }
    let transactionContext;
    try {
        const scheduledFor = occurrence.toISOString();
        await database.scheduleOccurrenceFault?.("after-pending", { scheduleName: definition.name, scheduledFor });
        // Payload code is deliberately outside the ownership transaction: it can
        // take up to the configured five-minute bound and may be evaluated again
        // after lease recovery. Only its durable effects require live ownership.
        const payloadContext = createScheduleMutationContext(database, definition, scheduledFor);
        const payload = await resolveSchedulePayload(database, definition, scheduledFor, payloadContext);
        const committed = await database.adapter.withTransaction(async (transactionAdapter) => {
            const transactionDatabase = createTransactionDatabase(database, transactionAdapter);
            const sql = transactionAdapter.dialect.sql;
            // Lock and revalidate the current Schedule generation before any durable
            // Job side effect or occurrence-row lock. Reconciliation takes the same
            // Schedule-then-occurrence order, avoiding a PostgreSQL lock inversion.
            const generation = await transactionAdapter.prepare(sql("UPDATE [sporades_schedules] SET [name]=[name] WHERE [name]=? AND [enabled]=1 AND [definitionFingerprint]=? AND [generationToken]=?")).run(definition.name, definition.fingerprint, definition.generationToken);
            if (Number(generation.changes) !== 1) {
                const completedAt = database.clock.now().toISOString();
                await transactionAdapter.prepare(sql("UPDATE [sporades_schedule_occurrences] SET [status]='enqueue-failed', [claimToken]=NULL, [claimExpiresAt]=NULL, [jobId]=NULL, [errorCode]='SCHEDULE_OCCURRENCE_SUPERSEDED', [updatedAt]=? WHERE [id]=? AND [status]='pending' AND [claimToken]=? AND [definitionFingerprint]=? AND [generationToken]=?")).run(completedAt, claim.id, claim.token, definition.fingerprint, definition.generationToken);
                return { owned: true, state: null, next: null, superseded: true };
            }
            await database.scheduleOccurrenceFault?.("after-finalization-generation-lock", { scheduleName: definition.name, scheduledFor });
            const ownership = await transactionAdapter.prepare(sql("UPDATE [sporades_schedule_occurrences] SET [updatedAt]=[updatedAt] WHERE [id]=? AND [status]='pending' AND [claimToken]=? AND [definitionFingerprint]=? AND [generationToken]=?")).run(claim.id, claim.token, definition.fingerprint, definition.generationToken);
            if (Number(ownership.changes) !== 1)
                return { owned: false, state: null, next: null };
            let handlerFailed = false;
            try {
                let state = null;
                if (payload.ok) {
                    transactionContext = createScheduleMutationContext(transactionDatabase, definition, scheduledFor);
                    state = await enqueueResolvedScheduledOccurrence(transactionDatabase, definition, scheduledFor, payload.value, transactionContext);
                    await database.scheduleOccurrenceFault?.("after-enqueue", { scheduleName: definition.name, scheduledFor, jobId: state.id });
                }
                const completedAt = database.clock.now().toISOString();
                const outcome = state ? "enqueued" : "payload-failed";
                const errorCode = state ? null : "SCHEDULE_PAYLOAD_FAILED";
                const terminal = await transactionAdapter.prepare(sql("UPDATE [sporades_schedule_occurrences] SET [status]=?, [claimToken]=NULL, [claimExpiresAt]=NULL, [jobId]=?, [errorCode]=?, [updatedAt]=? WHERE [id]=? AND [status]='pending' AND [claimToken]=? AND [definitionFingerprint]=? AND [generationToken]=?")).run(outcome, state?.id ?? null, errorCode, completedAt, claim.id, claim.token, definition.fingerprint, definition.generationToken);
                if (Number(terminal.changes) !== 1)
                    throw new Error("Schedule occurrence ownership changed during its owned transaction.");
                const successor = nextScheduleCursor(definition, occurrence);
                const summary = await transactionAdapter.prepare(sql("UPDATE [sporades_schedules] SET [nextOccurrence]=?, [exhausted]=?, [latestScheduledFor]=?, [latestOutcome]=?, [latestJobId]=?, [latestErrorCode]=? WHERE [name]=? AND [enabled]=1 AND [definitionFingerprint]=? AND [generationToken]=?")).run(successor.nextOccurrence, successor.exhausted ? 1 : 0, scheduledFor, outcome, state?.id ?? null, errorCode, definition.name, definition.fingerprint, definition.generationToken);
                if (Number(summary.changes) !== 1)
                    throw new Error("Schedule definition changed during occurrence finalization.");
                return { owned: true, state, ...successor };
            }
            catch (error) {
                handlerFailed = true;
                throw error;
            }
            finally {
                await cleanupTransactionHandler(transactionDatabase, transactionContext, handlerFailed);
            }
        });
        if (!committed.owned) {
            dropPendingJobDispatch(transactionContext);
            return null;
        }
        if (committed.superseded)
            definition.enabled = false;
        else {
            definition.nextOccurrence = committed.nextOccurrence;
            definition.exhausted = committed.exhausted;
        }
        await dispatchPendingJobs(transactionContext);
        return committed.state;
    }
    catch (error) {
        dropPendingJobDispatch(transactionContext);
        if (!database.__scheduleStopped) {
            const failed = await database.adapter.withTransaction((transactionAdapter) => finishFailedScheduledOccurrence({ ...database, adapter: transactionAdapter }, definition, occurrence, error, claim.token));
            if (failed.superseded)
                definition.enabled = false;
            else if (failed.finished) {
                definition.nextOccurrence = failed.nextOccurrence;
                definition.exhausted = failed.exhausted;
            }
        }
        throw error;
    }
}
async function claimScheduledOccurrence(database, definition, occurrence) {
    const scheduledFor = occurrence.toISOString();
    const id = scheduledOccurrenceIdentity(database, definition.name, scheduledFor);
    const token = randomUUID();
    const now = database.clock.now();
    const nowIso = now.toISOString();
    // The final occurrence can fire late enough that a full claim lease no
    // longer fits. Keep the claim canonical and bounded by the end of the
    // runtime domain; transaction ownership still prevents a stale claimant
    // from finalizing after an overlapping runtime takes the expired claim.
    const fullLeaseExpiresAt = jobTimestampAfter(now, RUNTIME_CLAIM_LEASE_MS);
    const expiresAt = fullLeaseExpiresAt ?? (isCanonicalJobTimestamp(nowIso)
        ? new Date(MAX_JOB_TIMESTAMP_MS).toISOString()
        : null);
    if (expiresAt === null) {
        throw commandError("Schedule occurrence claim exceeds the runtime timestamp domain.", "Run the Schedule before the end of the supported four-digit UTC timestamp range.", "SCHEDULE_TIME_DOMAIN_EXHAUSTED");
    }
    let recoveryAt = null;
    const claimed = await database.adapter.withTransaction(async (transactionAdapter) => {
        const sql = transactionAdapter.dialect.sql;
        // The durable enabled Schedule row, not this runtime's captured declaration,
        // owns the generation. Lock it before touching the occurrence so an outgoing
        // runtime can only stop itself after a replacement has reconciled the name.
        const generation = await transactionAdapter.prepare(sql("UPDATE [sporades_schedules] SET [name]=[name] WHERE [name]=? AND [enabled]=1 AND [definitionFingerprint]=? AND [generationToken]=?")).run(definition.name, definition.fingerprint, definition.generationToken);
        if (Number(generation.changes) !== 1)
            return { claim: null, superseded: true };
        await database.scheduleOccurrenceFault?.("after-generation-lock", { scheduleName: definition.name, scheduledFor });
        const inserted = await transactionAdapter.prepare(sql("INSERT INTO [sporades_schedule_occurrences] ([id], [scheduleName], [definitionFingerprint], [generationToken], [scheduledFor], [status], [claimToken], [claimExpiresAt], [createdAt], [updatedAt]) " +
            "VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?) ON CONFLICT DO NOTHING")).run(id, definition.name, definition.fingerprint, definition.generationToken, scheduledFor, token, expiresAt, nowIso, nowIso);
        if (Number(inserted.changes) === 1)
            return { claim: { id, token }, superseded: false };
        let existing = await transactionAdapter.prepare(sql("SELECT [id], [status], [scheduleName], [definitionFingerprint], [generationToken], [scheduledFor], [claimToken], [claimExpiresAt], [errorCode] FROM [sporades_schedule_occurrences] WHERE [id]=?")).get(id);
        if (!existing) {
            // A retained row with a forged id can still occupy the unique
            // (scheduleName, scheduledFor) key. Treat that row as the failed claim
            // target instead of turning a recoverable retained-state defect into a
            // startup or timer-loop failure.
            existing = await transactionAdapter.prepare(sql("SELECT [id], [status], [scheduleName], [definitionFingerprint], [generationToken], [scheduledFor], [claimToken], [claimExpiresAt], [errorCode] FROM [sporades_schedule_occurrences] WHERE [scheduleName]=? AND [scheduledFor]=?")).get(definition.name, scheduledFor);
            if (!existing)
                throw new Error("Schedule occurrence conflict could not be resolved.");
        }
        if (!validRetainedScheduleOccurrenceIdentity(database, existing)
            || String(existing.scheduleName) !== definition.name
            || String(existing.scheduledFor) !== scheduledFor
            || (existing.claimExpiresAt !== null && !isCanonicalJobTimestamp(existing.claimExpiresAt))) {
            const invalid = await finishInvalidRetainedScheduleOccurrence(database, existing, transactionAdapter);
            recoveryAt = earliestScheduleRecoveryAt(recoveryAt, invalid.recoveryAt);
            return { claim: null, superseded: false };
        }
        // A still-live v0.8.5 runtime can insert after the finite upgrade scan
        // because it does not know the reconciliation lock or identity columns.
        // Bind only a pending, wholly legacy row to a durable same-definition restart;
        // changed, disabled, removed, and restored generations never receive this flag.
        if (existing.status === "pending"
            && existing.definitionFingerprint === null
            && existing.generationToken === null
            && definition.__adoptLegacyPendingOccurrences === true) {
            const adopted = await transactionAdapter.prepare(sql("UPDATE [sporades_schedule_occurrences] SET [definitionFingerprint]=?, [generationToken]=?, [updatedAt]=? WHERE [id]=? AND [scheduleName]=? AND [scheduledFor]=? AND [status]='pending' AND [definitionFingerprint] IS NULL AND [generationToken] IS NULL")).run(definition.fingerprint, definition.generationToken, nowIso, existing.id, definition.name, scheduledFor);
            if (Number(adopted.changes) === 1) {
                existing = { ...existing, definitionFingerprint: definition.fingerprint, generationToken: definition.generationToken, updatedAt: nowIso };
            }
            else {
                existing = await transactionAdapter.prepare(sql("SELECT [id], [status], [scheduleName], [definitionFingerprint], [generationToken], [scheduledFor], [claimToken], [claimExpiresAt], [errorCode] FROM [sporades_schedule_occurrences] WHERE [id]=?")).get(existing.id);
                if (!existing)
                    return { claim: null, superseded: false };
            }
        }
        if (existing.definitionFingerprint !== definition.fingerprint || existing.generationToken !== definition.generationToken) {
            // This occurrence was created before the live generation reconciled. It
            // belongs to the replaced definition and must not be reinterpreted under
            // the new payload or cadence. The durable generation lock above ensures a
            // stale caller can never apply this transition to replacement-owned work.
            if (existing.status === "pending") {
                const superseded = await finishSupersededRetainedScheduleOccurrence(database, existing, transactionAdapter);
                recoveryAt = earliestScheduleRecoveryAt(recoveryAt, superseded.recoveryAt);
            }
            return { claim: null, superseded: false };
        }
        if (existing.status !== "pending")
            return { claim: null, superseded: false };
        if (existing.claimExpiresAt && existing.claimExpiresAt > nowIso) {
            recoveryAt = existing.claimExpiresAt;
            return { claim: null, superseded: false };
        }
        const result = await transactionAdapter.prepare(sql("UPDATE [sporades_schedule_occurrences] SET [claimToken]=?, [claimExpiresAt]=?, [updatedAt]=? WHERE [id]=? AND [status]='pending' AND [definitionFingerprint]=? AND [generationToken]=? AND ([claimExpiresAt] IS NULL OR [claimExpiresAt] <= ?)")).run(token, expiresAt, nowIso, id, definition.fingerprint, definition.generationToken, nowIso);
        return { claim: Number(result.changes) === 1 ? { id, token } : null, superseded: false };
    });
    if (claimed.superseded)
        definition.enabled = false;
    armRetainedScheduleRecoveryAfterCommit(database, recoveryAt);
    return claimed.claim;
}
async function recoverPendingScheduleOccurrences(database, options = {}) {
    const sql = database.adapter.dialect.sql;
    const rows = await database.adapter.prepare(sql("SELECT [id], [scheduleName], [definitionFingerprint], [generationToken], [scheduledFor], [claimToken], [claimExpiresAt] FROM [sporades_schedule_occurrences] WHERE [status]='pending' ORDER BY [scheduledFor] ASC, [scheduleName] ASC")).all();
    const nowMs = database.clock.now().getTime();
    let earliestFutureClaimAt = null;
    for (const row of rows) {
        if (!validRetainedScheduleOccurrenceIdentity(database, row)
            || (row.claimExpiresAt !== null && !isCanonicalJobTimestamp(row.claimExpiresAt))) {
            if (!options.validateOnly)
                await finishInvalidRetainedScheduleOccurrence(database, row);
            continue;
        }
        const durable = await database.adapter.prepare(sql("SELECT [definitionFingerprint], [generationToken], [enabled] FROM [sporades_schedules] WHERE [name]=?")).get(row.scheduleName);
        if (options.validateOnly)
            continue;
        const definition = database.schedules.find((candidate) => candidate.enabled && candidate.name === row.scheduleName);
        if (!durable || !Boolean(durable.enabled)) {
            await finishSupersededRetainedScheduleOccurrence(database, row);
            continue;
        }
        if (!definition || definition.fingerprint !== durable.definitionFingerprint || definition.generationToken !== durable.generationToken) {
            if (definition)
                definition.enabled = false;
            continue;
        }
        if (row.definitionFingerprint !== durable.definitionFingerprint || row.generationToken !== durable.generationToken) {
            await recordScheduledOccurrence(database, definition, new Date(row.scheduledFor));
            continue;
        }
        const claimExpiresAt = row.claimExpiresAt === null ? null : Date.parse(row.claimExpiresAt);
        if (claimExpiresAt !== null && claimExpiresAt > nowMs) {
            earliestFutureClaimAt = earliestFutureClaimAt === null ? claimExpiresAt : Math.min(earliestFutureClaimAt, claimExpiresAt);
            continue;
        }
        await recordScheduledOccurrence(database, definition, new Date(row.scheduledFor));
    }
    if (earliestFutureClaimAt !== null)
        schedulePendingOccurrenceRecovery(database, new Date(earliestFutureClaimAt).toISOString());
}
async function recoverLateLegacyScheduleOccurrences(database) {
    const sql = database.adapter.dialect.sql;
    const rows = await database.adapter.prepare(sql("SELECT [id], [scheduleName], [definitionFingerprint], [generationToken], [scheduledFor], [claimToken], [claimExpiresAt] " +
        "FROM [sporades_schedule_occurrences] WHERE [status]='pending' AND [definitionFingerprint] IS NULL AND [generationToken] IS NULL " +
        "ORDER BY [scheduledFor] ASC, [scheduleName] ASC LIMIT ?")).all(LEGACY_SCHEDULE_DISCOVERY_LIMIT);
    for (const row of rows) {
        if (!validRetainedScheduleOccurrenceIdentity(database, row)
            || (row.claimExpiresAt !== null && !isCanonicalJobTimestamp(row.claimExpiresAt))) {
            await finishInvalidRetainedScheduleOccurrence(database, row);
            continue;
        }
        const durable = await database.adapter.prepare(sql("SELECT [definitionFingerprint], [generationToken], [enabled] FROM [sporades_schedules] WHERE [name]=?")).get(row.scheduleName);
        const definition = database.schedules.find((candidate) => candidate.enabled && candidate.name === row.scheduleName);
        if (!durable || !Boolean(durable.enabled)) {
            await finishSupersededRetainedScheduleOccurrence(database, row);
            continue;
        }
        if (!definition || definition.fingerprint !== durable.definitionFingerprint || definition.generationToken !== durable.generationToken) {
            if (definition)
                definition.enabled = false;
            continue;
        }
        await recordScheduledOccurrence(database, definition, new Date(row.scheduledFor));
    }
}
function scheduleLateLegacyOccurrenceDiscovery(database) {
    if (database.__scheduleStopped || database.__scheduleLegacyDiscoveryTimer)
        return;
    if (!database.schedules.some((definition) => definition.enabled && definition.__adoptLegacyPendingOccurrences === true))
        return;
    const timer = database.clock.setTimer(() => {
        database.__scheduleTimers?.delete(timer);
        database.__scheduleLegacyDiscoveryTimer = null;
        if (database.__scheduleStopped)
            return;
        const active = recoverLateLegacyScheduleOccurrences(database).catch((error) => {
            database.log.emit({ category: "platform", event: "schedule.legacy_occurrence.discovery_failed", level: "error", message: "Late legacy Scheduled occurrence discovery failed", data: { code: String(error?.code ?? "SCHEDULE_LEGACY_DISCOVERY_FAILED").slice(0, 80) } });
        }).finally(() => {
            database.__activeScheduleOccurrences?.delete(active);
            if (!database.__scheduleStopped)
                scheduleLateLegacyOccurrenceDiscovery(database);
        });
        database.__activeScheduleOccurrences?.add(active);
        return active;
    }, LEGACY_SCHEDULE_DISCOVERY_INTERVAL_MS);
    database.__scheduleLegacyDiscoveryTimer = timer;
    database.__scheduleTimers?.add(timer);
}
function validRetainedScheduleOccurrenceIdentity(database, row) {
    return typeof row.id === "string" && row.id.length > 0
        && typeof row.scheduleName === "string" && row.scheduleName.length > 0
        && isCanonicalJobTimestamp(row.scheduledFor)
        && row.id === scheduledOccurrenceIdentity(database, row.scheduleName, row.scheduledFor);
}
async function finishInvalidRetainedScheduleOccurrence(database, row, adapter) {
    if (adapter)
        return finishRetainedScheduleOccurrence(database, row, "SCHEDULE_OCCURRENCE_INVALID", adapter);
    const result = await database.adapter.withTransaction((transactionAdapter) => finishRetainedScheduleOccurrence(database, row, "SCHEDULE_OCCURRENCE_INVALID", transactionAdapter));
    armRetainedScheduleRecoveryAfterCommit(database, result.recoveryAt);
    return result;
}
async function finishSupersededRetainedScheduleOccurrence(database, row, adapter) {
    if (adapter)
        return finishRetainedScheduleOccurrence(database, row, "SCHEDULE_OCCURRENCE_SUPERSEDED", adapter);
    const result = await database.adapter.withTransaction((transactionAdapter) => finishRetainedScheduleOccurrence(database, row, "SCHEDULE_OCCURRENCE_SUPERSEDED", transactionAdapter));
    armRetainedScheduleRecoveryAfterCommit(database, result.recoveryAt);
    return result;
}
function earliestScheduleRecoveryAt(current, candidate) {
    if (candidate === null)
        return current;
    if (current === null)
        return candidate;
    return Date.parse(candidate) < Date.parse(current) ? candidate : current;
}
function armRetainedScheduleRecoveryAfterCommit(database, recoveryAt) {
    if (recoveryAt !== null)
        schedulePendingOccurrenceRecovery(database, recoveryAt);
}
async function finishRetainedScheduleOccurrence(database, row, errorCode, adapter) {
    const sql = adapter.dialect.sql;
    if (typeof row.scheduleName === "string") {
        await adapter.prepare(sql("UPDATE [sporades_schedules] SET [name]=[name] WHERE [name]=?")).run(row.scheduleName);
    }
    const completedAt = database.clock.now().toISOString();
    const definitionFingerprint = row.definitionFingerprint ?? null;
    const generationToken = row.generationToken ?? null;
    const liveGenerationGuard = errorCode === "SCHEDULE_OCCURRENCE_SUPERSEDED"
        ? " AND NOT EXISTS (SELECT 1 FROM [sporades_schedules] WHERE [name]=? AND [enabled]=1 AND ([generationToken]=? OR ([generationToken] IS NULL AND ? IS NULL)))"
        : "";
    const liveGenerationParams = errorCode === "SCHEDULE_OCCURRENCE_SUPERSEDED"
        ? [row.scheduleName, generationToken, generationToken]
        : [];
    const result = await adapter.prepare(sql("UPDATE [sporades_schedule_occurrences] SET [status]='enqueue-failed', [claimToken]=NULL, [claimExpiresAt]=NULL, [jobId]=NULL, [errorCode]=?, [updatedAt]=? " +
        "WHERE [id]=? AND [status]='pending' AND [scheduledFor]=? " +
        "AND ([definitionFingerprint]=? OR ([definitionFingerprint] IS NULL AND ? IS NULL)) " +
        "AND ([generationToken]=? OR ([generationToken] IS NULL AND ? IS NULL)) " +
        "AND ([claimToken]=? OR ([claimToken] IS NULL AND ? IS NULL)) " +
        "AND ([claimExpiresAt]=? OR ([claimExpiresAt] IS NULL AND ? IS NULL))" + liveGenerationGuard)).run(errorCode, completedAt, row.id, row.scheduledFor, definitionFingerprint, definitionFingerprint, generationToken, generationToken, row.claimToken, row.claimToken, row.claimExpiresAt, row.claimExpiresAt, ...liveGenerationParams);
    if (Number(result.changes) === 1)
        return { finished: true, recoveryAt: null };
    const current = await adapter.prepare(sql("SELECT [status], [claimExpiresAt] FROM [sporades_schedule_occurrences] WHERE [id]=?")).get(row.id);
    if (current?.status === "pending") {
        const nowMs = database.clock.now().getTime();
        const retainedExpiry = isCanonicalJobTimestamp(current.claimExpiresAt) ? Date.parse(current.claimExpiresAt) : Number.NaN;
        const retryAt = Number.isFinite(retainedExpiry) && retainedExpiry > nowMs
            ? current.claimExpiresAt
            : new Date(nowMs + SCHEDULE_RECOVERY_RETRY_MS).toISOString();
        return { finished: false, recoveryAt: retryAt };
    }
    return { finished: false, recoveryAt: null };
}
function schedulePendingOccurrenceRecovery(database, claimExpiresAt) {
    if (database.__scheduleStopped)
        return;
    const dueAt = Date.parse(claimExpiresAt);
    if (!Number.isFinite(dueAt))
        return;
    if (database.__scheduleRecoveryTimer && database.__scheduleRecoveryDueAt <= dueAt)
        return;
    if (database.__scheduleRecoveryTimer) {
        database.clock.clearTimer(database.__scheduleRecoveryTimer);
        database.__scheduleTimers?.delete(database.__scheduleRecoveryTimer);
    }
    database.__scheduleRecoveryDueAt = dueAt;
    const timer = database.clock.setTimer(() => {
        database.__scheduleTimers?.delete(timer);
        database.__scheduleRecoveryTimer = null;
        database.__scheduleRecoveryDueAt = null;
        if (database.__scheduleStopped)
            return;
        if (dueAt > database.clock.now().getTime()) {
            schedulePendingOccurrenceRecovery(database, claimExpiresAt);
            return;
        }
        const active = recoverPendingScheduleOccurrences(database).catch((error) => {
            database.log.emit({ category: "platform", event: "schedule.occurrence.recovery_failed", level: "error", message: "Pending Scheduled occurrence recovery failed", data: { code: String(error?.code ?? "SCHEDULE_RECOVERY_FAILED").slice(0, 80) } });
            if (!database.__scheduleStopped) {
                schedulePendingOccurrenceRecovery(database, new Date(database.clock.now().getTime() + SCHEDULE_RECOVERY_RETRY_MS).toISOString());
            }
        }).finally(() => {
            database.__activeScheduleOccurrences?.delete(active);
            if (database.__scheduleRecoveryPromise === active)
                database.__scheduleRecoveryPromise = null;
        });
        database.__scheduleRecoveryPromise = active;
        database.__activeScheduleOccurrences?.add(active);
        return active;
    }, Math.min(MAX_NATIVE_TIMER_DELAY_MS, Math.max(0, dueAt - database.clock.now().getTime())));
    database.__scheduleRecoveryTimer = timer;
    database.__scheduleTimers?.add(timer);
}
export async function enqueueScheduledOccurrence(database, definition, occurrence) {
    const scheduledFor = occurrence.toISOString();
    const context = createScheduleMutationContext(database, definition, scheduledFor);
    const payload = await resolveSchedulePayload(database, definition, scheduledFor, context);
    if (!payload.ok)
        return null;
    return enqueueResolvedScheduledOccurrence(database, definition, scheduledFor, payload.value, context);
}
function createScheduleMutationContext(database, definition, scheduledFor) {
    const provenance = `schedule:${scheduledOccurrenceIdentity(database, definition.name, scheduledFor)}`;
    return createMutationContext(database, { userId: provenance, displayName: "Schedule", email: null, picture: null, isAuthenticated: false, isGuest: false, provider: "schedule" }, { ordinaryCredential: false });
}
async function enqueueResolvedScheduledOccurrence(database, definition, scheduledFor, payload, context) {
    const provenance = `schedule:${scheduledOccurrenceIdentity(database, definition.name, scheduledFor)}`;
    database.jobScheduleProvenanceByContext.set(context, { scheduleName: definition.name, scheduledFor });
    const state = await context.privileged.run({ operation: "schedules.enqueue", targetResourceKind: "job-queue", metadata: { scheduleName: definition.name, scheduledFor } }, (privilegedContext) => privilegedContext.jobs.enqueue(definition.job, payload, { retry: definition.retry, idempotencyKey: provenance }));
    return state;
}
/** Internal runtime/test seam; not exported from sporades/server. */
export async function recoverExpiredJobLeases(database) {
    const recoveredAt = database.clock.now();
    const recoveredIso = recoveredAt.toISOString();
    const sql = database.adapter.dialect.sql;
    const rows = await database.adapter.prepare(sql("SELECT * FROM [sporades_jobs] WHERE [status]='running' ORDER BY [availableAt] ASC, [id] ASC")).all();
    let earliestFutureLeaseAt = null;
    for (const row of rows) {
        if (jobClaimTokenIsMalformed(row.claimToken)) {
            const failure = { code: "JOB_CLAIM_INVALID", message: "The stored Job claim ownership is invalid." };
            const ownership = jobClaimOwnership(row.claimToken);
            const leasePredicate = row.leaseExpiresAt === null
                ? "[leaseExpiresAt] IS NULL"
                : "[leaseExpiresAt] = ?";
            const leaseParams = row.leaseExpiresAt === null ? [] : [row.leaseExpiresAt];
            const changed = await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET [status]='failed', [failure]=?, [failedAt]=?, [leaseExpiresAt]=NULL, [claimToken]=NULL " +
                "WHERE [id]=? AND [status]='running' AND " + leasePredicate + " AND " + ownership.predicate)).run(JSON.stringify(failure), recoveredIso, row.id, ...leaseParams, ...ownership.params);
            if (Number(changed?.changes ?? 0) === 1)
                database.__jobTelemetry?.transition(row.handler, "failed");
            continue;
        }
        if (!isCanonicalJobTimestamp(row.leaseExpiresAt)) {
            const failure = { code: "JOB_LEASE_INVALID", message: "The stored Job claim lease is invalid." };
            const ownership = jobClaimOwnership(row.claimToken);
            const leasePredicate = row.leaseExpiresAt === null
                ? "[leaseExpiresAt] IS NULL"
                : "[leaseExpiresAt] = ?";
            const leaseParams = row.leaseExpiresAt === null ? [] : [row.leaseExpiresAt];
            const changed = await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET [status]='failed', [failure]=?, [failedAt]=?, [leaseExpiresAt]=NULL, [claimToken]=NULL " +
                "WHERE [id]=? AND [status]='running' AND " + leasePredicate + " AND " + ownership.predicate)).run(JSON.stringify(failure), recoveredIso, row.id, ...leaseParams, ...ownership.params);
            if (Number(changed?.changes ?? 0) === 1)
                database.__jobTelemetry?.transition(row.handler, "failed");
            continue;
        }
        const provenanceFailure = invalidStoredJobFailure(row, recoveredAt);
        if (["JOB_ACTOR_SNAPSHOT_INVALID", "JOB_CREDENTIAL_INVALID"].includes(provenanceFailure?.code)) {
            const ownership = jobClaimOwnership(row.claimToken);
            const changed = await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET [status]='failed', [failure]=?, [failedAt]=?, [leaseExpiresAt]=NULL, [claimToken]=NULL " +
                "WHERE [id]=? AND [status]='running' AND [leaseExpiresAt] = ? AND " + ownership.predicate)).run(JSON.stringify(provenanceFailure), recoveredIso, row.id, row.leaseExpiresAt, ...ownership.params);
            if (Number(changed?.changes ?? 0) === 1)
                database.__jobTelemetry?.transition(row.handler, "failed");
            continue;
        }
        const leaseExpiresAt = Date.parse(row.leaseExpiresAt);
        if (leaseExpiresAt > recoveredAt.getTime()) {
            earliestFutureLeaseAt = earliestFutureLeaseAt === null
                ? leaseExpiresAt
                : Math.min(earliestFutureLeaseAt, leaseExpiresAt);
            continue;
        }
        const retry = parsePersistedJobRetry(row.retryJson);
        const storedFailure = invalidStoredJobFailure(row, recoveredAt);
        const history = JSON.parse(row.attemptHistory || "[]");
        history.push({ attempt: Number(row.attempts), outcome: "interrupted", code: "JOB_LEASE_EXPIRED", completedAt: recoveredIso });
        const ownership = jobClaimOwnership(row.claimToken);
        const retryEligible = storedFailure === null && retry !== null && Number(row.attempts) < retry.maxAttempts;
        const retryAvailableAt = retryEligible ? jobTimestampAfter(recoveredAt, retry.delayMs) : null;
        const retryLeaseExpiresAt = retryAvailableAt === null
            ? null
            : jobTimestampAfter(new Date(retryAvailableAt), RUNTIME_CLAIM_LEASE_MS);
        if (retryAvailableAt !== null && retryLeaseExpiresAt !== null) {
            const changed = await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET [status]='delayed', [availableAt]=?, [leaseExpiresAt]=NULL, [claimToken]=NULL, [attemptHistory]=? " +
                "WHERE [id]=? AND [status]='running' AND [leaseExpiresAt] = ? AND " + ownership.predicate)).run(retryAvailableAt, JSON.stringify(history), row.id, row.leaseExpiresAt, ...ownership.params);
            if (Number(changed?.changes ?? 0) === 1)
                database.__jobTelemetry?.transition(row.handler, "retry");
        }
        else {
            const failure = storedFailure ?? (retry === null || retryEligible
                ? invalidJobRetryPolicyFailure()
                : { code: "JOB_LEASE_EXPIRED", message: "Job lease expired." });
            const teamBillingReplacementScheduled = await database.adapter.withTransaction(async (transaction) => {
                let replacementScheduled = false;
                const settled = await transaction.prepare(transaction.dialect.sql("UPDATE [sporades_jobs] SET [status]='failed', [failure]=?, [failedAt]=?, [leaseExpiresAt]=NULL, [claimToken]=NULL, [attemptHistory]=? " +
                    "WHERE [id]=? AND [status]='running' AND [leaseExpiresAt] = ? AND " + ownership.predicate)).run(JSON.stringify(failure), recoveredIso, JSON.stringify(history), row.id, row.leaseExpiresAt, ...ownership.params);
                if (Number(settled?.changes ?? 0) === 1) {
                    await settleExhaustedTeamBillingCheckoutJob(transaction, row.handler, row.payload, recoveredIso);
                    if ([TEAM_BILLING_PLAN_TRANSITION_JOB, TEAM_BILLING_SEAT_CONVERGENCE_JOB].includes(row.handler)) {
                        let payload = null;
                        try {
                            payload = JSON.parse(row.payload);
                        }
                        catch { }
                        const managementSettlement = await settleExhaustedTeamBillingManagementJob({ ...database, adapter: transaction, __transactionActive: true }, payload, "JOB_LEASE_EXPIRED");
                        replacementScheduled = managementSettlement?.replacementScheduled === true;
                    }
                    if (row.handler === TEAM_BILLING_CARD_IDENTITY_JOB) {
                        let payload = null;
                        try {
                            payload = JSON.parse(row.payload);
                        }
                        catch { }
                        const captureSettlement = await settleExhaustedTeamBillingCardIdentityJob({ ...database, adapter: transaction, __transactionActive: true }, payload);
                        replacementScheduled = captureSettlement.replacementScheduled;
                    }
                    if (row.handler === TEAM_BILLING_ERASURE_JOB) {
                        let payload = null;
                        try {
                            payload = JSON.parse(row.payload);
                        }
                        catch { }
                        const erasureSettlement = await settleExhaustedTeamBillingErasureJob({ ...database, adapter: transaction, __transactionActive: true }, payload, "JOB_LEASE_EXPIRED");
                        replacementScheduled = erasureSettlement?.replacementScheduled === true;
                    }
                }
                return { replacementScheduled, changed: Number(settled?.changes ?? 0) === 1 };
            });
            if (teamBillingReplacementScheduled.changed)
                database.__jobTelemetry?.transition(row.handler, "failed");
            if (teamBillingReplacementScheduled.replacementScheduled && !database.__jobStopped)
                scheduleCurrentUserJobWorker(database);
        }
    }
    return earliestFutureLeaseAt;
}
function activateCurrentUserJobExecution(database, recoveryAt) {
    database.__jobStopped = false;
    const failures = [];
    try {
        scheduleJobLeaseRecoveryAt(database, recoveryAt);
    }
    catch (error) {
        failures.push(error);
    }
    try {
        scheduleCurrentUserJobWorker(database, true);
    }
    catch (error) {
        failures.push(error);
    }
    try {
        startStripeEventPayloadCleanup(database);
    }
    catch (error) {
        failures.push(error);
    }
    if (failures.length > 1)
        throw new AggregateError(failures, "Job activation scheduling failed.");
    if (failures.length === 1)
        throw failures[0];
}
function activateNotificationIntentWorker(database) {
    // Durable notification delivery is fire-and-forget, exactly like the Job
    // worker above it. Awaiting the returned scan would serialize the whole
    // durable backlog into startup (one SMTP conversation per due recipient) and
    // would let a single transient adapter or mail failure reject init(), whose
    // catch block then closes the database. The worker arms its own recovery
    // scan before it rejects, so the rejection is logged and dropped here.
    void Promise.resolve(startNotificationIntentWorker(database)).catch((error) => {
        try {
            void Promise.resolve(database.log?.emit?.({ category: "platform", event: "notification.delivery.scan_failed", level: "error", message: "Notification delivery scan failed", data: { code: String(error?.code ?? "NOTIFICATION_DELIVERY_SCAN_FAILED").slice(0, 80) } })).catch(() => { });
        }
        catch { }
    });
}
function preflightCurrentUserJobExecution(database) {
    const timer = database.clock.setTimer(() => { }, MAX_NATIVE_TIMER_DELAY_MS);
    database.clock.clearTimer(timer);
}
function scheduleJobLeaseRecoveryAt(database, dueAt) {
    if (database.__jobStopped)
        return;
    // A scan owns the recovery chain until it has installed its next wake. Any
    // request that arrives meanwhile belongs after that scan, so retain the
    // earliest requested instant instead of starting a competing callback whose
    // stale result could replace newer handoff state.
    if (database.__jobLeaseRecoveryPromise) {
        if (dueAt !== null) {
            database.__jobLeaseRecoveryRequestedAt = database.__jobLeaseRecoveryRequestedAt === null
                ? dueAt
                : Math.min(database.__jobLeaseRecoveryRequestedAt, dueAt);
        }
        return;
    }
    if (dueAt !== null && database.__jobLeaseRecoveryTimer && database.__jobLeaseRecoveryDueAt !== null && database.__jobLeaseRecoveryDueAt <= dueAt)
        return;
    scheduleJobLeaseRecoveryTimer(database, dueAt);
}
function startJobLeaseRecovery(database) {
    if (database.__jobStopped)
        return undefined;
    if (database.__jobLeaseRecoveryPromise) {
        const now = database.clock.now().getTime();
        database.__jobLeaseRecoveryRequestedAt = database.__jobLeaseRecoveryRequestedAt === null
            ? now
            : Math.min(database.__jobLeaseRecoveryRequestedAt, now);
        return database.__jobLeaseRecoveryPromise;
    }
    const recovery = runJobLeaseRecoveryChain(database);
    database.__jobLeaseRecoveryPromise = recovery;
    recovery.finally(() => {
        if (database.__jobLeaseRecoveryPromise === recovery)
            database.__jobLeaseRecoveryPromise = null;
    }).catch(() => { });
    return recovery;
}
async function runJobLeaseRecoveryChain(database) {
    let wakeWorker = false;
    while (!database.__jobStopped) {
        database.__jobLeaseRecoveryRequestedAt = null;
        let nextRecoveryAt;
        try {
            nextRecoveryAt = await recoverExpiredJobLeases(database);
            wakeWorker = true;
        }
        catch (error) {
            try {
                database.log.emit({ category: "platform", event: "job.lease_recovery.failed", level: "error", message: "Running Job lease recovery failed", data: { code: String(error?.code ?? "JOB_LEASE_RECOVERY_FAILED").slice(0, 80) } });
            }
            catch { }
            nextRecoveryAt = database.clock.now().getTime() + 1_000;
        }
        if (database.__jobStopped)
            return;
        const requestedAt = database.__jobLeaseRecoveryRequestedAt;
        database.__jobLeaseRecoveryRequestedAt = null;
        if (requestedAt !== null && requestedAt <= database.clock.now().getTime())
            continue;
        const dueAt = requestedAt === null
            ? nextRecoveryAt
            : nextRecoveryAt === null ? requestedAt : Math.min(nextRecoveryAt, requestedAt);
        scheduleJobLeaseRecoveryTimer(database, dueAt);
        if (wakeWorker && !database.__jobStopped)
            scheduleCurrentUserJobWorker(database);
        return;
    }
}
function scheduleJobLeaseRecoveryTimer(database, dueAt) {
    if (database.__jobLeaseRecoveryTimer) {
        database.clock.clearTimer(database.__jobLeaseRecoveryTimer);
        database.__jobLeaseRecoveryTimer = null;
    }
    database.__jobLeaseRecoveryDueAt = dueAt;
    if (database.__jobStopped || dueAt === null)
        return;
    database.__jobLeaseRecoveryTimer = database.clock.setTimer(async () => {
        database.__jobLeaseRecoveryTimer = null;
        database.__jobLeaseRecoveryDueAt = null;
        if (!database.__jobStopped)
            await startJobLeaseRecovery(database);
    }, Math.min(MAX_NATIVE_TIMER_DELAY_MS, Math.max(0, dueAt - database.clock.now().getTime())));
}
const RUNTIME_CLAIM_LEASE_MS = 30_000;
function invalidStoredJobFailure(row, referenceInstant) {
    if (row.scheduleName !== null && row.scheduleName !== undefined && row.actorUserId !== privilegedAuthUserId()) {
        return { code: "JOB_ACTOR_SNAPSHOT_INVALID", message: "Stored Job actor provenance is invalid." };
    }
    if (row.actorUserId !== privilegedAuthUserId()) {
        try {
            readJobAuthSnapshot(row);
            readJobCredentialProvenance(row);
        }
        catch (error) {
            if (["JOB_ACTOR_SNAPSHOT_INVALID", "JOB_CREDENTIAL_INVALID"].includes(error?.code)) {
                return { code: error.code, message: error.message };
            }
            throw error;
        }
    }
    if (!isCanonicalJobTimestamp(row.availableAt)) {
        return { code: "JOB_AVAILABLE_AT_INVALID", message: "The stored Job availability time is invalid." };
    }
    const retry = parsePersistedJobRetry(row.retryJson);
    const attempts = Number(row.attempts);
    const attemptsValid = Number.isInteger(attempts)
        && (row.status === "running"
            ? attempts >= 1 && attempts <= (retry?.maxAttempts ?? -1)
            : attempts >= 0 && attempts < (retry?.maxAttempts ?? -1));
    if (retry === null || !attemptsValid)
        return invalidJobRetryPolicyFailure();
    const remainingAttempts = retry.maxAttempts - attempts;
    if (remainingAttempts === 0)
        return null;
    const firstAttempt = row.status === "running"
        ? jobTimestampAfter(referenceInstant, retry.delayMs)
        : new Date(Math.max(referenceInstant.getTime(), Date.parse(row.availableAt))).toISOString();
    if (firstAttempt === null)
        return invalidJobRetryPolicyFailure();
    if (!jobRetryHorizonFits(new Date(firstAttempt), retry, remainingAttempts, Boolean(row.scheduleName && row.scheduledFor && retry.maxAttempts === 1)))
        return invalidJobRetryPolicyFailure();
    return null;
}
function jobRetryHorizonFits(firstAttempt, retry, attemptCount, allowShortFinalScheduleLease = false) {
    let attemptAt = firstAttempt;
    for (let attempt = 0; attempt < attemptCount; attempt += 1) {
        if (jobTimestampAfter(attemptAt, RUNTIME_CLAIM_LEASE_MS) === null) {
            return allowShortFinalScheduleLease
                && attempt === attemptCount - 1
                && isCanonicalJobTimestamp(attemptAt.toISOString());
        }
        if (attempt === attemptCount - 1)
            return true;
        const nextAttempt = jobTimestampAfter(attemptAt, retry.delayMs);
        if (nextAttempt === null)
            return false;
        attemptAt = new Date(nextAttempt);
    }
    return true;
}
async function failInvalidQueuedJob(database, row, failure) {
    const sql = database.adapter.dialect.sql;
    const changed = await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET [status]='failed', [failure]=?, [failedAt]=?, [leaseExpiresAt]=NULL, [claimToken]=NULL " +
        "WHERE [id]=? AND [status]=? AND [availableAt]=? AND COALESCE([retryJson], '') = COALESCE(?, '')")).run(JSON.stringify(failure), database.clock.now().toISOString(), row.id, row.status, row.availableAt, row.retryJson);
    if (Number(changed?.changes ?? 0) === 1)
        database.__jobTelemetry?.transition(row.handler, "failed");
    return changed;
}
async function recoverInvalidRetainedJobState(database) {
    const recoveredAt = database.clock.now();
    const failedAt = recoveredAt.toISOString();
    const sql = database.adapter.dialect.sql;
    const rows = await database.adapter.prepare(sql("SELECT * FROM [sporades_jobs] WHERE [status] IN ('queued', 'delayed')")).all();
    await database.jobRecoveryFault?.("after-scan", { jobIds: rows.map((row) => String(row.id)) });
    for (const row of rows) {
        const failure = invalidStoredJobFailure(row, recoveredAt);
        if (!failure)
            continue;
        const changed = await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET [status]='failed', [failure]=?, [failedAt]=?, [leaseExpiresAt]=NULL, [claimToken]=NULL " +
            "WHERE [id]=? AND [status]=? AND [availableAt]=? AND COALESCE([retryJson], '') = COALESCE(?, '')")).run(JSON.stringify(failure), failedAt, row.id, row.status, row.availableAt, row.retryJson);
        if (Number(changed?.changes ?? 0) === 1)
            database.__jobTelemetry?.transition(row.handler, "failed");
    }
}
function jobClaimOwnership(claimToken) {
    return claimToken === null || claimToken === undefined
        ? { predicate: "[claimToken] IS NULL", params: [] }
        : { predicate: "[claimToken] = ?", params: [claimToken] };
}
function jobClaimTokenIsMalformed(claimToken) {
    return claimToken !== null && claimToken !== undefined
        && (typeof claimToken !== "string" || claimToken.length === 0);
}
function logRedactedValue() {
    return "[REDACTED]";
}
const transactionPendingLogWrites = Symbol("sporades.transactionPendingLogWrites");
export function createRuntimeLogSink(options) {
    const path = requirePathModule();
    const logPath = options.config.logs?.jsonlPath ??
        options.config.logging?.jsonlPath ??
        process.env.SPORADES_LOG_PATH ??
        path.join(options.dataDir, "logs", "events.jsonl");
    mkdirSync(path.dirname(logPath), { recursive: true });
    return {
        path: logPath,
        withDatabase(database) {
            return createRuntimeLogSink({ ...options, database });
        },
        emit(input) {
            const event = createLogEnvelope({
                ...input,
                message: Object.keys(options.services ?? {}).length ? redactDiagnosticText(String(input.message ?? ""), serviceRedactionValues(options.services ?? {})) : input.message,
                config: options.config,
                serverEnv: { ...options.serverEnv, ...serviceRedactionValues(options.database?.services ?? {}) },
            });
            appendFileSync(logPath, `${JSON.stringify(event)}\n`);
            let indexed;
            try {
                const inserted = options.database.insertLogIndexEvent(event);
                indexed = isPromiseLike(inserted)
                    ? inserted.then(() => options.database.pruneLogIndex(logIndexLimit(options.config)))
                    : options.database.pruneLogIndex(logIndexLimit(options.config));
            }
            catch {
                indexed = undefined;
            }
            if (process.env.SPORADES_LOG_STDOUT === "1") {
                process.stdout.write(`${JSON.stringify(event)}\n`);
            }
            const pendingWrites = options.database?.[transactionPendingLogWrites];
            const settled = isPromiseLike(indexed)
                ? pendingWrites ? indexed.then(() => event) : indexed.then(() => event, () => event)
                : event;
            if (isPromiseLike(settled) && pendingWrites)
                pendingWrites.push(settled);
            return settled;
        },
        recent(limit = logIndexLimit(options.config)) {
            return options.database.readRecentLogEvents(limit);
        },
        tail(limit = logIndexLimit(options.config)) {
            return readJsonlLogEvents(logPath, limit);
        },
    };
}
function requirePathModule() {
    return {
        join: (...parts) => parts.join("/").replace(/\/+/g, "/"),
        dirname: (filePath) => String(filePath).replace(/\/[^/]*$/, "") || ".",
    };
}
function createRuntimeLogger(database, context = {}) {
    const write = (level, args) => {
        const [message, data, ...rest] = args;
        const structuredData = data !== undefined && rest.length === 0
            ? data
            : rest.length > 0
                ? { data, args: rest }
                : null;
        const attributedData = context.attribution
            ? {
                ...(structuredData && typeof structuredData === "object" && !Array.isArray(structuredData)
                    ? structuredData
                    : structuredData === null ? {} : { value: structuredData }),
                ...context.attribution,
            }
            : structuredData;
        database.log.emit({
            category: context.category ?? "app",
            event: context.event ?? "ctx.log",
            level,
            message: String(message ?? ""),
            data: attributedData,
            request: context.request ?? null,
            release: context.release ?? null,
            correlation: context.correlation ?? null,
        });
    };
    return {
        info: (...args) => write("info", args),
        warn: (...args) => write("warn", args),
        error: (...args) => write("error", args),
    };
}
function createContextPrivilegedApi(database, contextGetter) {
    return {
        async run(options, callback) {
            const context = contextGetter();
            if (context?.__privilegedRunActive) {
                throw commandError("Nested privileged runs are not supported.", "Call separate top-level ctx.privileged.run operations instead of starting one privileged run from inside another.", "NESTED_PRIVILEGED_RUN");
            }
            const auditDetails = createPrivilegedRunAuditDetails(context, options);
            if (typeof callback !== "function") {
                throw commandError("Privileged run requires a callback.", "Pass a callback to ctx.privileged.run after the operation metadata.", "INVALID_PRIVILEGED_RUN_CALLBACK");
            }
            const signal = normalizePrivilegedRunSignal(options.signal);
            try {
                await emitPrivilegedRunAudit(database, context, { ...auditDetails, outcome: "started" });
            }
            catch (error) {
                throw createPrivilegedAuditEmissionPublicError(error);
            }
            const privilegedContext = createPrivilegedHandlerContext(database, context, signal);
            const auditMetadataOwner = database.__rootDatabase ?? database;
            auditMetadataOwner.__privilegedAuditMetadataByContext ??= new WeakMap();
            auditMetadataOwner.__privilegedAuditMetadataByContext.set(privilegedContext, auditDetails.metadata);
            let callbackResult;
            let callbackError;
            let callbackSettled = false;
            try {
                if (signal.aborted) {
                    throw createPrivilegedRunAbortError();
                }
                try {
                    callbackResult = await callback(privilegedContext);
                    callbackSettled = true;
                    // The callback boundary, not the trailing audit writes, defines the
                    // lifetime of userless Team inspection. Detached inspection promises
                    // must fail closed while this run records its completion event.
                    revokePrivilegedAccessKeyAccess(privilegedContext);
                    privilegedContext.__privilegedRunActive = false;
                }
                catch (error) {
                    callbackError = error;
                    callbackSettled = true;
                    revokePrivilegedAccessKeyAccess(privilegedContext);
                    privilegedContext.__privilegedRunActive = false;
                    throw error;
                }
                try {
                    await emitPrivilegedRunAudit(database, context, { ...auditDetails, outcome: "completed" });
                }
                catch (error) {
                    throw createPrivilegedAuditEmissionPublicError(error, { callbackResult });
                }
                return callbackResult;
            }
            catch (error) {
                if (isPrivilegedAuditEmissionPublicError(error)) {
                    throw error;
                }
                const safeErrorCode = signal.aborted && !callbackSettled
                    ? "ABORTED"
                    : safePrivilegedAuditErrorCode(error, "errored");
                try {
                    await emitPrivilegedRunAudit(database, context, {
                        ...auditDetails,
                        outcome: "errored",
                        safeErrorCode,
                    });
                }
                catch (auditError) {
                    throw createPrivilegedAuditEmissionPublicError(auditError, { callbackError: callbackSettled ? callbackError ?? error : error });
                }
                throw createPrivilegedRunPublicError(error);
            }
            finally {
                try {
                    await emitPrivilegedRunAudit(database, context, { ...auditDetails, outcome: "finished" });
                }
                catch (error) {
                    throw createPrivilegedAuditEmissionPublicError(error, callbackSettled
                        ? callbackError
                            ? { callbackError }
                            : { callbackResult }
                        : undefined);
                }
                finally {
                    auditMetadataOwner.__privilegedAuditMetadataByContext.delete(privilegedContext);
                    revokePrivilegedAccessKeyAccess(privilegedContext);
                    privilegedContext.__privilegedRunActive = false;
                    revokePrivilegedDbAccess(privilegedContext);
                }
            }
        },
    };
}
function createPrivilegedHandlerContext(database, context, signal) {
    // Privileged execution is a constrained projection, never a derived copy of
    // Capsule middleware state. In particular, copying arbitrary fields would
    // let middleware smuggle lifecycle APIs across this userless boundary under
    // aliases or closures.
    const privilegedContext = {
        app: database.app,
        rateLimit: database.capsuleRateLimiter.consume,
        env: context.env,
        services: database.services,
        payments: context.payments,
        log: context.log,
        messages: context.messages,
        signal,
        __privilegedRunActive: true,
        __jobEnqueuedBy: context.auth?.userId ?? null,
        auth: Object.freeze({
            userId: privilegedAuthUserId(),
            displayName: "Privileged server role",
            email: null,
            picture: null,
            isAuthenticated: false,
            isGuest: false,
            provider: "privileged-server-role",
        }),
    };
    if (context.__accessKeyOperatorExecutionSource) {
        Object.defineProperty(privilegedContext, "__accessKeyOperatorExecutionSource", {
            value: context.__accessKeyOperatorExecutionSource,
            enumerable: false,
        });
    }
    // Runtime queue bookkeeping keeps the enclosing transaction identity on a
    // non-enumerable internal slot. It is not copied into further projections.
    Object.defineProperty(privilegedContext, "__jobParentContext", {
        value: context,
        enumerable: false,
        configurable: false,
    });
    const provenanceStore = (database.__rootDatabase ?? database).jobScheduleProvenanceByContext;
    const scheduleProvenance = provenanceStore?.get(context);
    if (scheduleProvenance)
        provenanceStore.set(privilegedContext, scheduleProvenance);
    grantPrivilegedDbAccess(privilegedContext);
    const holder = createContextHolder(privilegedContext);
    privilegedContext.db = createEndpointDatabaseApi(database, () => holder.current);
    privilegedContext.files = createPrivilegedFileApi(database, () => holder.current);
    privilegedContext.privileged = createContextPrivilegedApi(database, () => holder.current);
    privilegedContext.jobs = createPrivilegedJobApi(database, () => holder.current);
    privilegedContext.schedules = createPrivilegedScheduleApi(database, () => holder.current);
    privilegedContext.teams = createPrivilegedTeamsApi(database, () => holder.current);
    privilegedContext.teamBilling = createPrivilegedTeamBillingApi(database, () => holder.current);
    grantPrivilegedAccessKeyAccess(privilegedContext);
    privilegedContext.accessKeys = createPrivilegedAccessKeysApi(database, () => holder.current, (transactionAdapter) => createTransactionDatabase(database, transactionAdapter));
    privilegedContext.mail = database.mail;
    privilegedContext.ai = createContextAiApi(database.ai, (event) => database.log?.emit(event), () => signal);
    return privilegedContext;
}
export async function runRuntimeAccessKeyOperatorAction(database, action, input = {}, executionSource = "runtime-action") {
    const boundedInput = validateAccessKeyOperatorActionInput(action, input, () => {
        throw commandError("Invalid Access-key operator action input.", "Upgrade the Sporades CLI and generated Bundle together.", "INVALID_ACCESS_KEY_ACTION_INPUT");
    });
    const boundedExecutionSource = ["operator-cli-dev", "operator-cli-container", "operator-cli-hosted"].includes(executionSource)
        ? executionSource
        : "runtime-action";
    const metadata = {
        executionSource: boundedExecutionSource,
        ...(typeof boundedInput.userId === "string" ? { ownerUserId: boundedInput.userId } : {}),
        ...(typeof boundedInput.keyId === "string" ? { accessKeyId: boundedInput.keyId } : {}),
    };
    let context;
    try {
        return await database.adapter.withTransaction(async (transactionAdapter) => {
            const transactionDatabase = createTransactionDatabase(database, transactionAdapter);
            let actionFailed = false;
            try {
                context = createMutationContext(transactionDatabase, {
                    userId: "__operator__", displayName: "Sporades operator", email: null, picture: null,
                    isAuthenticated: false, isGuest: false, provider: "operator",
                }, { ordinaryCredential: false });
                Object.defineProperty(context, "__accessKeyOperatorExecutionSource", { value: boundedExecutionSource, enumerable: false });
                return await context.privileged.run({
                    operation: "access-keys.operator-dispatch",
                    surface: boundedExecutionSource,
                    targetResourceKind: "access-key",
                    metadata: { ...metadata, requestedAction: action },
                }, async (privilegedContext) => {
                    switch (action) {
                        case "access-keys.list": return await privilegedContext.accessKeys.list(boundedInput.userId, boundedInput.options);
                        case "access-keys.inspect": return await privilegedContext.accessKeys.inspect(boundedInput.keyId);
                        case "access-keys.revoke": return await privilegedContext.accessKeys.revoke(boundedInput.keyId);
                        case "access-keys.revoke-all": return await privilegedContext.accessKeys.revokeAll(boundedInput.userId);
                        case "access-keys.delete": return await privilegedContext.accessKeys.delete(boundedInput.keyId);
                        default: throw commandError("Unsupported Access-key operator action.", "Upgrade the Sporades CLI and generated Bundle together.", "ACCESS_KEY_ACTION_UNSUPPORTED");
                    }
                });
            }
            catch (error) {
                actionFailed = true;
                throw error;
            }
            finally {
                await cleanupTransactionHandler(transactionDatabase, context, actionFailed, actionFailed);
            }
        });
    }
    catch (error) {
        database.rowCache.clear();
        await reindexPrivilegedAuditEventsAfterRollback(database, context);
        if (error?.code === "PRIVILEGED_RUN_FAILED" && publicAccessKeyManagementError(error.cause))
            throw error.cause;
        throw error;
    }
}
export function createLogEnvelope(input) {
    const config = input.config ?? {};
    const envelope = uncappedLogEnvelope({
        ...input,
        data: sanitizeLogData(input.data ?? null, input.serverEnv ?? {}),
    });
    return capLogEnvelope(envelope, logPayloadMaxBytes(config));
}
function sanitizeLogData(value, serverEnv) {
    return redactLogData(value, serverEnv);
}
function redactLogData(value, serverEnv) {
    if (value === null || value === undefined) {
        return null;
    }
    if (typeof value === "string") {
        return logDataContainsServerEnvValue(value, serverEnv) || isSensitiveLogString(value) ? logRedactedValue() : redactDiagnosticText(value, serverEnv);
    }
    if (typeof value === "number" || typeof value === "boolean") {
        return value;
    }
    if (Array.isArray(value)) {
        return value.map((item) => redactLogData(item, serverEnv));
    }
    if (typeof value === "object") {
        return Object.fromEntries(Object.entries(value).map(([key, nestedValue]) => [
            key,
            isSensitiveLogKey(key)
                ? logRedactedValue()
                : redactLogData(nestedValue, serverEnv),
        ]));
    }
    return String(value);
}
function logDataContainsServerEnvValue(value, serverEnv) {
    const values = Object.values(serverEnv ?? {}).filter((candidate) => typeof candidate === "string" && candidate.length > 0);
    if (values.length === 0) {
        return false;
    }
    if (typeof value === "string") {
        return values.includes(value);
    }
    if (value === null || value === undefined || typeof value !== "object") {
        return false;
    }
    const serialized = JSON.stringify(value, (_key, nestedValue) => typeof nestedValue === "bigint" ? String(nestedValue) : nestedValue);
    return values.some((secret) => serialized.includes(String(secret)));
}
function isSensitiveLogString(value) {
    return (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(value) ||
        /\b(?:ssh-rsa|ssh-ed25519|ecdsa-sha2-[^\s]+)\s+[A-Za-z0-9+/=]{32,}/.test(value) ||
        /(^|\n)\s*at\s+.+:\d+:\d+/.test(value));
}
function capLogEnvelope(envelope, maxBytes) {
    let capped = envelope;
    if (Buffer.byteLength(JSON.stringify(capped), "utf8") <= maxBytes) {
        return { ...capped, truncated: false };
    }
    capped = {
        ...capped,
        data: {
            ...(capped.data && typeof capped.data === "object" && !Array.isArray(capped.data) ? capped.data : { value: capped.data }),
        },
        truncated: true,
    };
    if (capped.data.metadata && typeof capped.data.metadata === "object" && !Array.isArray(capped.data.metadata)) {
        for (const key of Object.keys(capped.data.metadata).reverse()) {
            if (Buffer.byteLength(JSON.stringify(capped), "utf8") <= maxBytes) {
                return capped;
            }
            capped.data.metadata[key] = "[TRUNCATED]";
        }
    }
    for (const key of Object.keys(capped.data).reverse()) {
        if (Buffer.byteLength(JSON.stringify(capped), "utf8") <= maxBytes) {
            return capped;
        }
        capped.data[key] = "[TRUNCATED]";
    }
    if (Buffer.byteLength(JSON.stringify(capped), "utf8") <= maxBytes) {
        return capped;
    }
    capped.data = { truncated: true };
    capped.message = capped.message.slice(0, 256);
    return capped;
}
// The Log index's internal ordering field (ADR-0036). It is assigned by the runtime when an event
// is indexed, it is the only thing `readRecentLogEvents` and `pruneLogIndex` order by, and it never
// appears in the log envelope or the JSONL log stream.
//
// The column name is written out at each use rather than lifted into a shared constant, and the
// generator's state hangs off the generator instead of living at module scope. That was not style
// but necessity: the generated server bundle was assembled from the source text of individually
// registered functions, so a module-level binding one of them closed over did not travel with it and
// became a `ReferenceError` the first time a deployed Capsule booted.
//
// **Ticket 05 lifted that constraint** — this file reaches a deployed Capsule as a module now, and a
// module-scope constant travels with it like any other binding. The shape here is left as it stands
// because ticket 05 is a deletion and changing it would be a behavioural risk taken for tidiness;
// but nothing prevents the obvious edit any more, and a reader who wants the shared constant should
// take this comment as permission rather than as the prohibition it used to be.
export function readJsonlLogEvents(logPath, limit = 200) {
    let raw = "";
    try {
        raw = readFileSync(logPath, "utf8");
    }
    catch (error) {
        if (error?.code !== "ENOENT") {
            throw error;
        }
    }
    const safeLimit = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 10000) : 200;
    return raw
        .split(/\r?\n/)
        .filter(Boolean)
        .slice(-safeLimit)
        .map((line) => JSON.parse(line));
}
export function schemaFromCapsuleDefinition(definition) {
    const schema = definition?.schema ?? {};
    if (!schema || typeof schema !== "object" || Array.isArray(schema)) {
        throw commandError("Invalid Capsule schema.", "Pass an object whose values are table(...) declarations to capsule({ schema }).");
    }
    return {
        tables: Object.entries(schema).map(([name, table]) => schemaTableFromCapsuleTable(name, table)),
    };
}
function schemaTableFromCapsuleTable(name, table) {
    assertNotReservedTeamTableName(name);
    if (!table || table.kind !== "table" || !table.fields || typeof table.fields !== "object" || Array.isArray(table.fields)) {
        throw commandError(`Invalid Capsule table: ${name}`, "Declare schema tables with table({ fieldName: FieldBuilder() }).");
    }
    return {
        name,
        acl: normalizeTableAcl(name, table.aclRules),
        fields: Object.entries(table.fields).map(([fieldName, field]) => schemaFieldFromCapsuleField(fieldName, field)),
        uniqueConstraints: normalizeUniqueConstraints(name, table.fields, table.uniqueConstraints),
    };
}
function normalizeUniqueConstraints(tableName, fields, declarations) {
    if (declarations === undefined)
        return [];
    if (!Array.isArray(declarations)) {
        throw commandError(`Invalid unique declaration on Capsule table: ${tableName}`, "Declare uniqueness with .unique(\"field\") or .unique(\"firstField\", \"secondField\").");
    }
    const declaredFields = new Set(Object.keys(fields));
    const seen = new Set();
    return declarations.map((declaration) => {
        if (!Array.isArray(declaration) || declaration.length === 0 || declaration.some((field) => typeof field !== "string" || !declaredFields.has(field))) {
            throw commandError(`Invalid unique declaration on Capsule table: ${tableName}`, "Each unique declaration must name one or more declared Capsule fields.");
        }
        if (new Set(declaration).size !== declaration.length) {
            throw commandError(`Invalid unique declaration on Capsule table: ${tableName}`, "A unique declaration cannot repeat a Capsule field.");
        }
        const identity = [...declaration].sort().join("\u0000");
        if (seen.has(identity)) {
            throw commandError(`Duplicate unique declaration on Capsule table: ${tableName}`, "Declare each set of unique Capsule fields only once; field order does not make a new constraint.");
        }
        seen.add(identity);
        return [...declaration];
    }).sort((left, right) => [...left].sort().join("\u0000").localeCompare([...right].sort().join("\u0000")));
}
function assertNotReservedTeamTableName(name) {
    const runtimeNamespace = ["sporades_resource_", "sporades_notification_"]
        .find(prefix => name.toLowerCase().startsWith(prefix));
    if (runtimeNamespace) {
        throw commandError(`Reserved runtime table name: ${name}`, `Choose a Capsule table name outside the ${runtimeNamespace} runtime namespace.`, "RESERVED_TABLE_NAME");
    }
    if (name.toLowerCase().startsWith("sporades_team")) {
        throw commandError(`Reserved runtime table name: ${name}`, "Choose a Capsule table name outside the sporades_team runtime namespace.", "RESERVED_TABLE_NAME");
    }
}
function schemaFieldFromCapsuleField(name, field) {
    if (!field || typeof field !== "object" || typeof field.kind !== "string") {
        throw commandError(`Invalid Capsule field: ${name}`, "Use Sporades field builders such as String(), Boolean(), Number(), Date(), Json(), or Reference(...).");
    }
    const supportedKinds = new Set(["String", "Boolean", "Number", "Date", "Json", "Reference"]);
    if (!supportedKinds.has(field.kind)) {
        throw commandError(`Unsupported Capsule field type: ${field.kind}`, "Use supported Sporades field builders: String, Boolean, Number, Date, Json, Reference.");
    }
    let defaultValue = field.defaultValue;
    if (field.kind === "Number" && defaultValue !== undefined && !Number.isFinite(defaultValue)) {
        throw commandError("Invalid Number() default.", "Pass a finite JavaScript number to Number().default(...).");
    }
    if (field.kind === "Date" && defaultValue !== undefined) {
        defaultValue = normalizeDateValue(defaultValue, "default");
    }
    if (field.kind === "Json" && defaultValue !== undefined) {
        assertJsonCompatible(defaultValue);
    }
    return {
        name,
        kind: field.kind,
        sqliteType: sqliteTypeForFieldKind(field.kind),
        targetTable: field.kind === "Reference" ? String(field.targetTable ?? "") : undefined,
        defaultValue,
    };
}
function sqliteTypeForFieldKind(kind) {
    if (kind === "Boolean") {
        return "INTEGER";
    }
    if (kind === "Number") {
        return "REAL";
    }
    return "TEXT";
}
function assertValidReferenceTargets(schema) {
    const tableNames = new Set(schema.tables.map((table) => table.name));
    for (const table of schema.tables) {
        for (const field of table.fields) {
            if (field.kind === "Reference" && !tableNames.has(field.targetTable)) {
                throw commandError(`Unknown reference target: ${field.targetTable}`, "Reference fields must point at another table in the Capsule schema.");
            }
        }
    }
}
function extractSchema(serverSource) {
    const tables = [];
    const tablePattern = /([A-Za-z_][A-Za-z0-9_]*)\s*:\s*table\s*\(/g;
    let match;
    while ((match = tablePattern.exec(serverSource))) {
        const argsEnd = findMatchingParen(serverSource, tablePattern.lastIndex - 1);
        if (argsEnd === -1) {
            continue;
        }
        const argsSource = serverSource.slice(tablePattern.lastIndex, argsEnd).trim();
        const fieldsSource = argsSource.startsWith("{") && argsSource.endsWith("}") ? argsSource.slice(1, -1) : argsSource;
        const name = match[1];
        assertNotReservedTeamTableName(name);
        tables.push({
            name,
            fields: extractFields(fieldsSource),
        });
        tablePattern.lastIndex = argsEnd + 1;
    }
    return { tables };
}
function findMatchingParen(source, openIndex) {
    let depth = 0;
    let quote = null;
    let escaped = false;
    for (let index = openIndex; index < source.length; index += 1) {
        const char = source[index];
        if (quote) {
            if (escaped) {
                escaped = false;
                continue;
            }
            if (char === "\\") {
                escaped = true;
                continue;
            }
            if (char === quote) {
                quote = null;
            }
            continue;
        }
        if (char === '"' || char === "'" || char === "`") {
            quote = char;
            continue;
        }
        if (char === "(") {
            depth += 1;
            continue;
        }
        if (char === ")") {
            depth -= 1;
            if (depth === 0) {
                return index;
            }
        }
    }
    return -1;
}
export function extractEndpoints(serverSource) {
    const endpoints = [];
    const endpointPattern = /([A-Za-z_][A-Za-z0-9_]*)\s*:\s*endpoint\s*\(/g;
    let match;
    while ((match = endpointPattern.exec(serverSource))) {
        const argsEnd = findMatchingParen(serverSource, endpointPattern.lastIndex - 1);
        if (argsEnd === -1) {
            continue;
        }
        const argsSource = serverSource.slice(endpointPattern.lastIndex, argsEnd);
        const descriptor = argsSource.match(/^\s*\{\s*method\s*:\s*["']([A-Za-z]+)["']\s*,\s*path\s*:\s*["']([^"']+)["']\s*(?:,\s*session\s*:\s*([^}]+?))?\s*\}\s*,/);
        if (!descriptor) {
            endpointPattern.lastIndex = argsEnd + 1;
            continue;
        }
        const options = descriptor[3] === undefined ? undefined : {
            session: /^["']none["']$/.test(descriptor[3].trim().replace(/,\s*$/, "")) ? "none" : descriptor[3],
        };
        validateEndpointSessionDeclaration({ options });
        endpoints.push({
            ...(options ? { options } : {}),
            name: match[1],
            method: descriptor[1].toUpperCase(),
            path: descriptor[2],
            handlerSource: argsSource.slice(descriptor[0].length).trim().replace(/,\s*$/, ""),
        });
        endpointPattern.lastIndex = argsEnd + 1;
    }
    return endpoints;
}
function endpointHandlersFromCapsuleDefinition(capsuleDefinition) {
    return Object.entries(capsuleDefinition?.endpoints ?? {})
        .filter(([, definition]) => definition?.kind === "endpoint"
        && typeof definition.handler === "function"
        && typeof definition.options?.method === "string"
        && typeof definition.options?.path === "string")
        .map(([name, definition]) => ({
        name,
        method: definition.options.method.toUpperCase(),
        path: definition.options.path,
        // Keep declaration-time transport policy with the runtime route. It is security
        // configuration, not handler-owned data, and must survive Capsule registration.
        options: definition.options,
        handler: definition.handler,
    }));
}
function extractQueryHandlers(serverSource) {
    const queriesSource = extractObjectPropertySource(serverSource, "queries");
    if (!queriesSource) {
        return [];
    }
    const source = queriesSource.trim();
    if (!source.startsWith("{")) {
        return [];
    }
    const closeIndex = findMatchingDelimiter(source, 0, "{", "}");
    if (closeIndex === -1) {
        return [];
    }
    const handlers = [];
    const entriesSource = source.slice(1, closeIndex);
    for (const entry of splitTopLevelList(entriesSource)) {
        const match = entry.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*:\s*query\s*\(/);
        if (!match) {
            continue;
        }
        const queryCallIndex = entry.indexOf("query");
        const openIndex = entry.indexOf("(", queryCallIndex);
        const argsEnd = findMatchingParen(entry, openIndex);
        if (argsEnd === -1) {
            continue;
        }
        handlers.push({
            name: match[1],
            handlerSource: entry.slice(openIndex + 1, argsEnd).trim().replace(/,\s*$/, ""),
        });
    }
    return handlers;
}
function extractQueryHandlersFromCapsule(capsuleDefinition) {
    if (!capsuleDefinition?.queries || typeof capsuleDefinition.queries !== "object") {
        return null;
    }
    const handlers = [];
    for (const [name, queryDefinition] of Object.entries(capsuleDefinition.queries)) {
        if (queryDefinition?.kind !== "query" || typeof queryDefinition.handler !== "function") {
            continue;
        }
        handlers.push({
            name,
            handler: queryDefinition.handler,
        });
    }
    return handlers;
}
function extractMutationHandlers(serverSource, options = {}) {
    const mutationsSource = extractObjectPropertySource(serverSource, "mutations");
    if (!mutationsSource) {
        return [];
    }
    const source = mutationsSource.trim();
    if (!source.startsWith("{")) {
        return [];
    }
    const closeIndex = findMatchingDelimiter(source, 0, "{", "}");
    if (closeIndex === -1) {
        return [];
    }
    const handlers = [];
    const entriesSource = source.slice(1, closeIndex);
    for (const entry of splitTopLevelList(entriesSource)) {
        const match = entry.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*:\s*mutation\s*\(/);
        if (!match) {
            continue;
        }
        if (!options.includeGeneratedNames && (match[1].startsWith("add") || match[1].startsWith("update"))) {
            continue;
        }
        const mutationCallIndex = entry.indexOf("mutation");
        const openIndex = entry.indexOf("(", mutationCallIndex);
        const argsEnd = findMatchingParen(entry, openIndex);
        if (argsEnd === -1) {
            continue;
        }
        handlers.push({
            name: match[1],
            handlerSource: entry.slice(openIndex + 1, argsEnd).trim().replace(/,\s*$/, ""),
        });
    }
    return handlers;
}
function handlersFromCapsuleDefinition(definitions, kind) {
    return Object.entries(definitions ?? {})
        .filter(([, definition]) => definition?.kind === kind && typeof definition.handler === "function")
        .map(([name, definition]) => ({
        name,
        handler: definition.handler,
    }));
}
function materializeHandler(handler) {
    return typeof handler.handler === "function"
        ? handler.handler
        : new Function(`return (${handler.handlerSource});`)();
}
function mutationHandlersFromCapsuleDefinition(serverSource, capsuleDefinition) {
    const sourceHandlers = new Map(extractMutationHandlers(serverSource, { includeGeneratedNames: true }).map((handler) => [handler.name, handler]));
    // Bundled declarations whose source bodies match the generated scaffold shape travel through
    // the implicit table path while that surface stays enabled. A Capsule's explicit
    // `implicitMutations: false` retires that surface, so those declarations run as themselves.
    const implicitMutationsDisabled = capsuleDefinition?.implicitMutations === false;
    return handlersFromCapsuleDefinition(capsuleDefinition.mutations, "mutation").filter((handler) => implicitMutationsDisabled || shouldUseBundledMutationHandler(handler.name, sourceHandlers.get(handler.name)));
}
function shouldUseBundledMutationHandler(name, sourceHandler) {
    if (!name.startsWith("add") && !name.startsWith("update")) {
        return true;
    }
    if (!sourceHandler || !isInlineHandlerSource(sourceHandler.handlerSource)) {
        return true;
    }
    return !isGeneratedScaffoldMutationHandler(sourceHandler.handlerSource);
}
function isInlineHandlerSource(handlerSource) {
    const source = handlerSource.trim();
    return source.startsWith("(") || source.startsWith("function") || source.startsWith("async ") || source.includes("=>");
}
function isGeneratedScaffoldMutationHandler(handlerSource) {
    const normalized = handlerSource.replace(/\s+/g, "");
    return /^\(ctx,([A-Za-z_$][A-Za-z0-9_$]*)(?::[^,)]+)?\)=>\{ctx\.db\.[A-Za-z_$][A-Za-z0-9_$]*\.insert\(\{\1,ownerId:ctx\.auth\.userId\}\);\}$/.test(normalized);
}
function extractMessageHandlers(serverSource) {
    const messagesSource = extractObjectPropertySource(serverSource, "messages");
    if (!messagesSource) {
        return [];
    }
    const source = messagesSource.trim();
    if (!source.startsWith("{")) {
        return [];
    }
    const closeIndex = findMatchingDelimiter(source, 0, "{", "}");
    if (closeIndex === -1) {
        return [];
    }
    const handlers = [];
    const entriesSource = source.slice(1, closeIndex);
    for (const entry of splitTopLevelList(entriesSource)) {
        const match = entry.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*:\s*message\s*\(/);
        if (!match) {
            continue;
        }
        const messageCallIndex = entry.indexOf("message");
        const openIndex = entry.indexOf("(", messageCallIndex);
        const argsEnd = findMatchingParen(entry, openIndex);
        if (argsEnd === -1) {
            continue;
        }
        handlers.push({
            name: match[1],
            handlerSource: entry.slice(openIndex + 1, argsEnd).trim(),
        });
    }
    return handlers;
}
function extractContextMiddleware(serverSource) {
    const middlewareSource = extractObjectPropertySource(serverSource, "middleware");
    if (!middlewareSource) {
        return [];
    }
    return extractHookList(`middleware: ${middlewareSource}`, "middleware");
}
function extractMutationHooks(serverSource) {
    const hooksSource = extractObjectPropertySource(serverSource, "hooks");
    if (!hooksSource) {
        return {
            beforeMutation: [],
            afterMutation: [],
        };
    }
    return {
        beforeMutation: extractHookList(hooksSource, "beforeMutation"),
        afterMutation: extractHookList(hooksSource, "afterMutation"),
    };
}
function extractHookList(hooksSource, propertyName) {
    const valueSource = extractObjectPropertySource(hooksSource, propertyName);
    if (!valueSource) {
        return [];
    }
    const trimmed = valueSource.trim();
    if (trimmed.startsWith("[")) {
        const closeIndex = findMatchingDelimiter(trimmed, 0, "[", "]");
        if (closeIndex === -1) {
            return [];
        }
        return splitTopLevelList(trimmed.slice(1, closeIndex)).map((source) => source.trim()).filter(Boolean);
    }
    return [trimmed.replace(/,\s*$/, "")];
}
function extractObjectPropertySource(source, propertyName) {
    const pattern = new RegExp(`\\b${propertyName}\\s*:`, "g");
    const match = pattern.exec(source);
    if (!match) {
        return null;
    }
    const valueStart = match.index + match[0].length;
    let index = valueStart;
    while (/\s/.test(source[index] ?? "")) {
        index += 1;
    }
    const firstChar = source[index];
    if (firstChar === "{") {
        const endIndex = findMatchingDelimiter(source, index, "{", "}");
        return endIndex === -1 ? null : source.slice(index, endIndex + 1);
    }
    if (firstChar === "[") {
        const endIndex = findMatchingDelimiter(source, index, "[", "]");
        return endIndex === -1 ? null : source.slice(index, endIndex + 1);
    }
    let depth = 0;
    let quote = null;
    let escaped = false;
    for (let cursor = index; cursor < source.length; cursor += 1) {
        const char = source[cursor];
        if (quote) {
            if (escaped) {
                escaped = false;
                continue;
            }
            if (char === "\\") {
                escaped = true;
                continue;
            }
            if (char === quote) {
                quote = null;
            }
            continue;
        }
        if (char === '"' || char === "'" || char === "`") {
            quote = char;
            continue;
        }
        if (char === "(" || char === "{" || char === "[") {
            depth += 1;
            continue;
        }
        if (char === ")" || char === "}" || char === "]") {
            if (depth === 0) {
                return source.slice(index, cursor);
            }
            depth -= 1;
            continue;
        }
        if (char === "," && depth === 0) {
            return source.slice(index, cursor);
        }
    }
    return source.slice(index);
}
function findMatchingDelimiter(source, openIndex, openChar, closeChar) {
    let depth = 0;
    let quote = null;
    let escaped = false;
    for (let index = openIndex; index < source.length; index += 1) {
        const char = source[index];
        if (quote) {
            if (escaped) {
                escaped = false;
                continue;
            }
            if (char === "\\") {
                escaped = true;
                continue;
            }
            if (char === quote) {
                quote = null;
            }
            continue;
        }
        if (char === '"' || char === "'" || char === "`") {
            quote = char;
            continue;
        }
        if (char === openChar) {
            depth += 1;
            continue;
        }
        if (char === closeChar) {
            depth -= 1;
            if (depth === 0) {
                return index;
            }
        }
    }
    return -1;
}
function splitTopLevelList(source) {
    const items = [];
    let start = 0;
    let depth = 0;
    let quote = null;
    let escaped = false;
    for (let index = 0; index < source.length; index += 1) {
        const char = source[index];
        if (quote) {
            if (escaped) {
                escaped = false;
                continue;
            }
            if (char === "\\") {
                escaped = true;
                continue;
            }
            if (char === quote) {
                quote = null;
            }
            continue;
        }
        if (char === '"' || char === "'" || char === "`") {
            quote = char;
            continue;
        }
        if (char === "(" || char === "{" || char === "[") {
            depth += 1;
            continue;
        }
        if (char === ")" || char === "}" || char === "]") {
            depth -= 1;
            continue;
        }
        if (char === "," && depth === 0) {
            items.push(source.slice(start, index));
            start = index + 1;
        }
    }
    items.push(source.slice(start));
    return items;
}
function extractFields(tableSource) {
    return splitTopLevelList(tableSource)
        .map((entry) => {
        const property = entry.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*:\s*/);
        if (!property) {
            return null;
        }
        const fieldSource = entry.slice(property[0].length).trim().replace(/,\s*$/, "");
        const referenceMatch = fieldSource.match(/^Reference\s*\(\s*["']([^"']+)["']\s*\)/);
        const scalarMatch = fieldSource.match(/^(String|Boolean|Number|Date|Json)\s*\(\s*\)/);
        const kind = referenceMatch ? "Reference" : scalarMatch?.[1];
        if (!kind) {
            return null;
        }
        const builderSource = referenceMatch?.[0] ?? scalarMatch?.[0] ?? "";
        return {
            name: property[1],
            kind,
            sqliteType: kind === "Boolean" ? "INTEGER" : kind === "Number" ? "REAL" : "TEXT",
            targetTable: referenceMatch?.[1],
            defaultValue: parseFieldDefault(kind, extractFieldDefaultSource(fieldSource, builderSource.length)),
        };
    })
        .filter(Boolean);
}
function extractFieldDefaultSource(fieldSource, builderEndIndex) {
    const rest = fieldSource.slice(builderEndIndex).trim();
    if (!rest.startsWith(".default")) {
        return undefined;
    }
    const openIndex = rest.indexOf("(");
    if (openIndex === -1) {
        return undefined;
    }
    const closeIndex = findMatchingParen(rest, openIndex);
    if (closeIndex === -1) {
        return undefined;
    }
    return rest.slice(openIndex + 1, closeIndex).trim();
}
export async function routeEndpoint(database, request, response) {
    const target = requestTarget(request);
    const requestUrl = target.url;
    const endpoint = database.endpoints.find((candidate) => candidate.method === request.method && candidate.path === target.pathname);
    if (!endpoint) {
        return false;
    }
    const requestAbort = new AbortController();
    const abortRequest = () => requestAbort.abort();
    // Node destroys a fully read request stream, so `destroyed` alone is not a client abort. The body
    // is read before the handler runs, so a later disconnect shows only as the response closing early.
    const abortOnResponseClose = () => { if (!response.writableFinished)
        abortRequest(); };
    if (request.aborted || (request.destroyed && request.complete === false))
        abortRequest();
    else
        request.once?.("aborted", abortRequest);
    response.once?.("close", abortOnResponseClose);
    request.__sporadesEndpointSignal = requestAbort.signal;
    const closeIncompleteMultipartRequest = () => {
        if (endpoint.options?.body?.multipart && request.complete === false) {
            // Preserve the response, then close rather than wait for an unread body.
            response.shouldKeepAlive = false;
            response.setHeader("connection", "close");
            return { connection: "close" };
        }
        return {};
    };
    try {
        const result = await runEndpoint(database, endpoint, requestUrl, request, target.pathname);
        const sensitiveResponseHeaders = request.__sporadesAccessKeyAdmitted
            || request.__sporadesSecretDisclosed
            ? { "cache-control": "private, no-store", pragma: "no-cache" }
            : undefined;
        if (!await writeEndpointResult(database, response, result, { ...sensitiveResponseHeaders, ...closeIncompleteMultipartRequest() })) {
            return true;
        }
    }
    catch (error) {
        if (error?.sporadesAuthDenialLogData) {
            emitAuthDeniedLog(database, { data: error.sporadesAuthDenialLogData });
        }
        else if (error?.sporadesAccessKeyFailure) {
            emitAuthDeniedLog(database, { data: {
                    requirement: "access-key",
                    reason: error.sporadesAccessKeyReason ?? error.sporadesAccessKeyFailure,
                    handler: { kind: "endpoint", path: target.pathname },
                    actor: { userId: null, provider: null, isAuthenticated: null, isGuest: null },
                } });
        }
        if (request.__sporadesAccessKeyAdmitted || error?.sporadesAccessKeyFailure || request.__sporadesCapsuleIngressAdmissionDenied) {
            response.setHeader("cache-control", "no-store");
            response.setHeader("pragma", "no-cache");
        }
        closeIncompleteMultipartRequest();
        emitHttpFailureLog(database, request, error);
        writeEndpointError(response, error);
    }
    finally {
        request.removeListener?.("aborted", abortRequest);
        response.removeListener?.("close", abortOnResponseClose);
        delete request.__sporadesEndpointSignal;
        delete request.__sporadesCapsuleIngressAdmissionDenied;
    }
    return true;
}
/** Snapshot explicit admission authority without invoking property accessors. */
function multipartAdmissionFilePermission(decision, principalMode = false) {
    if (!decision || typeof decision !== "object" || Array.isArray(decision))
        throw multipartAdmissionDenied();
    const keys = Reflect.ownKeys(decision);
    const allow = Object.getOwnPropertyDescriptor(decision, "allow");
    const allowFiles = Object.getOwnPropertyDescriptor(decision, "allowFiles");
    const principal = principalMode ? Object.getOwnPropertyDescriptor(decision, "principal") : undefined;
    if (keys.some((key) => key !== "allow" && key !== "allowFiles" && !(principalMode && key === "principal"))
        || !allow || !Object.prototype.hasOwnProperty.call(allow, "value") || allow.value !== true
        || (principalMode && (!principal || !Object.prototype.hasOwnProperty.call(principal, "value")))
        || (allowFiles && (!Object.prototype.hasOwnProperty.call(allowFiles, "value") || (allowFiles.value !== undefined && typeof allowFiles.value !== "boolean"))))
        throw multipartAdmissionDenied();
    return allowFiles?.value !== false;
}
async function admitCapsuleIngressPrincipal(database, endpoint, endpointRequest, requestSignal) {
    const signal = requestSignal ? AbortSignal.any([requestSignal, AbortSignal.timeout(5_000)]) : AbortSignal.timeout(5_000);
    const definition = database.fileIngressDefinition;
    if (!definition)
        throw commandError("Unauthenticated.", "Provide valid ingress authority and retry.", "UNAUTHENTICATED");
    let decision;
    try {
        decision = await database.adapter.withTransaction((transaction) => withTrustedRead(database, {
            transaction,
            purpose: "files.ingress-admission",
            subject: { method: endpoint.options.method, path: endpoint.options.path },
            signal,
        }, async (db, assertActive) => {
            const request = Object.freeze({ method: endpointRequest.method, path: endpointRequest.path, headers: Object.freeze({ ...endpointRequest.headers }), query: Object.freeze({ ...endpointRequest.query }) });
            const result = await raceIngressAdmission(() => definition.admit(Object.freeze({
                db, app: database.app, env: database.serverEnv, signal, request,
                rateLimit: (key, options) => { assertActive(); return database.capsuleRateLimiter.consume(key, options); },
            }), request), signal);
            assertActive();
            return snapshotIngressDecision(result);
        }), { signal });
        if (signal?.aborted)
            throw new Error("Aborted");
    }
    catch {
        throw capsuleIngressDenied();
    }
    if (decision?.allow === false) {
        let refusal;
        try {
            refusal = ingressRefusalJob(decision);
        }
        catch {
            throw capsuleIngressDenied();
        }
        if (refusal)
            await enqueueCapsuleIngressRefusal(database, endpointRequest, refusal, requestSignal);
        throw capsuleIngressDenied();
    }
    let allowFiles;
    try {
        allowFiles = multipartAdmissionFilePermission(decision, true);
    }
    catch {
        throw commandError("Unauthenticated.", "Provide valid ingress authority and retry.", "UNAUTHENTICATED");
    }
    const namespace = decision?.principal?.namespace;
    const key = decision?.principal?.key;
    const serialized = (() => { try {
        return JSON.stringify(decision);
    }
    catch {
        return "";
    } })();
    if (decision?.allow !== true || typeof namespace !== "string" || !definition.principalNamespaces.includes(namespace) || typeof key !== "string" || key.length === 0 || Buffer.byteLength(key, "utf8") > 256 || /[\x00-\x1f\x7f]/.test(key) || Buffer.byteLength(serialized, "utf8") > 4096) {
        throw commandError("Unauthenticated.", "Provide valid ingress authority and retry.", "UNAUTHENTICATED");
    }
    return Object.freeze({ allowFiles, authority: Object.freeze({ kind: "capsule-principal", namespace, key, keyDigest: createHash("sha256").update(`${namespace}\0${key}`, "utf8").digest("hex"), ownerId: database.capsuleIngressOwnerId }) });
}
async function raceIngressAdmission(evaluate, signal) {
    if (signal.aborted)
        throw capsuleIngressDenied();
    let removeAbort = () => { };
    try {
        const abort = new Promise((_, reject) => {
            const onAbort = () => reject(capsuleIngressDenied());
            signal.addEventListener("abort", onAbort, { once: true });
            removeAbort = () => signal.removeEventListener("abort", onAbort);
        });
        return await Promise.race([Promise.resolve().then(evaluate), abort]);
    }
    finally {
        removeAbort();
    }
}
function capsuleIngressDenied() {
    return commandError("Unauthenticated.", "Provide valid ingress authority and retry.", "UNAUTHENTICATED");
}
// This write boundary starts only after the admission transaction and read capability close.
// No application callback receives this privileged enqueue context.
async function enqueueCapsuleIngressRefusal(database, request, refusal, signal) {
    let context;
    const failure = () => commandError("File ingress refusal could not be recorded.", "Retry the request later.", "FILE_INGRESS_REFUSAL_FAILED");
    try {
        if (signal?.aborted || !database.jobs?.some((job) => job.name === refusal.name) || refusal.name.toLowerCase().startsWith(RESERVED_JOB_NAME_PREFIX))
            throw failure();
        const idempotencyKey = "file-ingress-refusal:" + createHash("sha256")
            .update(JSON.stringify([request.method, request.path, refusal.name, refusal.idempotencyKey]), "utf8").digest("hex");
        await database.adapter.withTransaction(async (adapter) => {
            const scoped = createTransactionDatabase(database, adapter);
            const checks = Symbol.for("sporades.database.transactionBeforeCommitChecks");
            (adapter[checks] ??= []).push(() => { if (signal?.aborted)
                throw failure(); });
            let failed = false;
            try {
                if (signal?.aborted)
                    throw failure();
                context = createMutationContext(scoped, { userId: database.capsuleIngressOwnerId, displayName: "File ingress", email: null, picture: null, isAuthenticated: false, isGuest: false, provider: "file-ingress" }, { ordinaryCredential: false });
                await context.privileged.run({ operation: "files.ingress-refusal", targetResourceKind: "job-queue", signal }, (privileged) => privileged.jobs.enqueue(refusal.name, refusal.payload, { idempotencyKey }));
                if (signal?.aborted)
                    throw failure();
            }
            catch (error) {
                failed = true;
                throw error;
            }
            finally {
                await cleanupTransactionHandler(scoped, context, failed);
            }
        }, { signal });
        // A disconnect after commit cannot undo durable recording. The queue owns it now.
        await dispatchPendingJobs(context);
    }
    catch {
        dropPendingJobDispatch(context);
        throw failure();
    }
}
const endpointMultipartAdmissionTimeoutMs = 5_000;
function multipartAdmissionDenied() {
    return commandError("Multipart request was not admitted.", "Check the request conditions and retry.", "MULTIPART_ADMISSION_DENIED");
}
async function admitEndpointMultipart(database, endpoint, endpointRequest, admission, signal) {
    const policy = endpoint.options?.body?.multipart;
    if (typeof policy?.admit !== "function")
        return;
    if (!admission?.auth?.isAuthenticated || admission.auth.isGuest || isReservedAuthUserId(admission.auth.userId))
        throw commandError("Unauthenticated.", "Sign in with a linked human or service User and retry.", "UNAUTHENTICATED");
    const controller = new AbortController();
    const onAbort = () => controller.abort();
    if (signal?.aborted)
        controller.abort();
    else
        signal?.addEventListener?.("abort", onAbort, { once: true });
    const deadline = Date.now() + endpointMultipartAdmissionTimeoutMs;
    const timer = setTimeout(() => controller.abort(), endpointMultipartAdmissionTimeoutMs);
    const requestHead = Object.freeze({ method: endpointRequest.method, path: endpointRequest.path, headers: Object.freeze({ ...endpointRequest.headers }), query: Object.freeze({ ...endpointRequest.query }) });
    let timeoutTimer;
    try {
        const transaction = database.adapter.withTransaction((transaction) => withTrustedRead(database, {
            transaction,
            purpose: "endpoint.multipart-admission",
            subject: { method: endpoint.options.method, path: endpoint.options.path },
            signal: controller.signal,
        }, (db) => {
            const policyEvaluation = Promise.resolve().then(() => policy.admit(Object.freeze({
                auth: Object.freeze({ ...admission.auth }),
                credential: Object.freeze({ ...(admission.credential ?? { kind: "session" }) }),
                db,
                app: database.app,
                env: database.serverEnv,
                signal: controller.signal,
                request: requestHead,
            }), requestHead));
            // The race itself is inside the transaction: timeout closes the read
            // capability and transaction before this request can return. A late,
            // non-cooperative policy cannot retain either one.
            void policyEvaluation.catch(() => { });
            let removeAbort = () => { };
            const aborted = new Promise((_, reject) => {
                const abort = () => reject(multipartAdmissionDenied());
                controller.signal.addEventListener("abort", abort, { once: true });
                removeAbort = () => controller.signal.removeEventListener("abort", abort);
            });
            return Promise.race([policyEvaluation, aborted, new Promise((_, reject) => { timeoutTimer = setTimeout(() => reject(multipartAdmissionDenied()), endpointMultipartAdmissionTimeoutMs); })]).finally(removeAbort);
        }), { signal: controller.signal });
        // Engine commit/rollback may be asynchronous. The request boundary cannot
        // wait beyond its deadline merely because later transaction cleanup is
        // slow; the trusted read has already been revoked by the callback race.
        void transaction.catch(() => { });
        let removeSettlementAbort = () => { };
        const settlementAbort = new Promise((_, reject) => {
            const abort = () => reject(multipartAdmissionDenied());
            if (controller.signal.aborted)
                abort();
            else {
                controller.signal.addEventListener("abort", abort, { once: true });
                removeSettlementAbort = () => controller.signal.removeEventListener("abort", abort);
            }
        });
        const decision = await Promise.race([transaction, settlementAbort]).finally(removeSettlementAbort);
        // A policy may settle before an asynchronous engine has committed and
        // released its transaction. Keep the deadline live through that boundary:
        // an expired or disconnected request never earns body-read authority.
        if (controller.signal.aborted || Date.now() >= deadline)
            throw multipartAdmissionDenied();
        return multipartAdmissionFilePermission(decision);
    }
    catch {
        throw multipartAdmissionDenied();
    }
    finally {
        clearTimeout(timer);
        if (timeoutTimer)
            clearTimeout(timeoutTimer);
        signal?.removeEventListener?.("abort", onAbort);
        controller.abort();
    }
}
export async function runEndpoint(database, endpoint, requestUrl, request, requestPath = requestUrl.pathname) {
    validateEndpointSessionDeclaration(endpoint);
    const handler = typeof endpoint.handler === "function"
        ? endpoint.handler
        : new Function(`return (${endpoint.handlerSource});`)();
    validateEndpointSessionDeclaration({ ...endpoint, handler });
    if (endpoint.options?.session === "none") {
        return runSessionlessEndpoint(database, handler, requestUrl, request, requestPath, endpoint.name);
    }
    const runtimeOwnedProviderCallback = endpoint.runtimeOwnedEmailEvent || endpoint.runtimeOwnedStripeCallback;
    // Admission intentionally precedes multipart body consumption. Ordinary endpoint bodies retain
    // their historic bounded read path below.
    let endpointRequest = endpointRequestHead(database, requestUrl, request, requestPath);
    const requirements = readAuthRequirements(handler);
    const hasAuthorization = requirements ? endpointHasAuthorization(request) : false;
    if (requirements)
        delete endpointRequest.headers.authorization;
    const session = runtimeOwnedProviderCallback
        ? { auth: {
                userId: privilegedAuthUserId(),
                displayName: endpoint.runtimeOwnedStripeCallback ? "Stripe provider callback" : "Email provider callback",
                email: null,
                picture: null,
                isAuthenticated: false,
                isGuest: false,
                provider: "privileged-server-role",
            } }
        : hasAuthorization
            ? null
            : await resolveAnonymousSession(database, readEndpointSessionToken(endpointRequest.headers, endpointRequest.query));
    const accessKeyAdmission = hasAuthorization
        ? await resolveAccessKeyCredential(database, request, readEndpointSessionToken(endpointRequest.headers, endpointRequest.query))
        : null;
    // Multipart is an ingress capability, not a way to make an unauthenticated client
    // pay us in bytes before we reject it. Session guards have no body dependency, so
    // admit them before the multipart reader advances the request iterator.
    if (!accessKeyAdmission && requirements && endpoint.options?.body?.multipart) {
        admitCredentialHandler(handler, { auth: session?.auth, credential: { kind: "session" } }, "endpoint");
    }
    if (accessKeyAdmission) {
        const admissionContext = {
            auth: accessKeyAdmission.auth,
            credential: accessKeyAdmission.credential,
            __sporadesAccessKeyGrants: accessKeyAdmission.grants,
            request: { path: endpointRequest.path },
        };
        admitCredentialHandler(handler, admissionContext, "endpoint");
        request.__sporadesAccessKeyAdmitted = true;
        request.__sporadesAccessKeyAttribution = {
            actor: { userId: admissionContext.auth.userId },
            ...accessKeyCredentialLogAttribution(admissionContext),
        };
        emitAccessKeyAdmittedAudit(database, { ...admissionContext, kind: "endpoint" }, accessKeyAdmission.record);
        await recordAccessKeyUsage(database, accessKeyAdmission);
    }
    if (endpoint.options?.body?.multipart) {
        try {
            const claimAuthority = endpointIngressClaimAuthority(endpoint);
            const admitted = (accessKeyAdmission ?? session);
            let ingressAuthority;
            let allowFiles = true;
            if (claimAuthority === "capsule-principal") {
                const endpointSignal = request.__sporadesEndpointSignal ?? request.signal;
                request.__sporadesCapsuleIngressAdmissionDenied = true;
                const admission = await admitCapsuleIngressPrincipal(database, endpoint, endpointRequest, endpointSignal);
                if (endpointSignal?.aborted)
                    throw commandError("Unauthenticated.", "Provide valid ingress authority and retry.", "UNAUTHENTICATED");
                delete request.__sporadesCapsuleIngressAdmissionDenied;
                ingressAuthority = admission.authority;
                allowFiles = admission.allowFiles;
            }
            else {
                if (!admitted?.auth?.isAuthenticated || admitted.auth.isGuest || isReservedAuthUserId(admitted.auth.userId))
                    throw commandError("Unauthenticated.", "Sign in with a linked human or service User and retry.", "UNAUTHENTICATED");
                const endpointSignal = request.signal ?? request.__sporadesEndpointSignal;
                allowFiles = (await admitEndpointMultipart(database, endpoint, endpointRequest, admitted, endpointSignal)) !== false;
                // Admission cleanup removes its request listener after it has settled.
                // Recheck the outer request signal at the body/staging boundary so a
                // disconnect in that small interval cannot create ingress state.
                if (endpointSignal?.aborted)
                    throw multipartAdmissionDenied();
                ingressAuthority = Object.freeze({ kind: "actor", actorId: String(admitted.auth.userId), ownerId: String(admitted.auth.userId) });
            }
            const payload = await stageMultipartIngress(database, endpoint, request, endpointRequest, admitted.auth, ingressAuthority, allowFiles);
            endpointRequest = { ...endpointRequest, ...payload };
        }
        catch (error) {
            if (error?.code === "UNAUTHENTICATED") {
                if (endpointIngressClaimAuthority(endpoint) === "capsule-principal") {
                    request.__sporadesCapsuleIngressAdmissionDenied = true;
                }
                try {
                    await database.log.emit({ category: "platform", event: "file.ingress.denied", level: "warn", message: "Multipart ingress lifecycle event", data: { schema: "v1", outcome: "denied", code: "UNAUTHENTICATED" } });
                }
                catch { }
            }
            throw error;
        }
    }
    else {
        endpointRequest = await readEndpointRequest(database, requestUrl, request, !endpoint.runtimeOwnedStripeCallback, requestPath);
        // `readEndpointRequest` rebuilds the request head before reading the body.
        // Preserve the long-standing guard invariant that a consumed Bearer value
        // never reaches Capsule middleware or handler code.
        if (requirements)
            delete endpointRequest.headers.authorization;
    }
    let context;
    let outerCommitted = false;
    let resourceAttempted = false;
    let resourceLogPublicationError;
    try {
        let result;
        let transactionAttempt = 0;
        let committedResourceLogEvents = [];
        let sealCommittedAttachmentResult = (value) => value;
        while (true) {
            let ingressFenceAcquired = false;
            try {
                context = undefined;
                const outerStartedAt = database.clock.now().getTime();
                result = await database.adapter.withTransaction(async (transactionAdapter) => {
                    // This conditional no-op UPDATE is deliberately the first endpoint SQL. It gives every
                    // runtime connection the same sorted receipt lock order before middleware or app code
                    // can produce effects. SQLite contention is retried only while this fence is unarmed.
                    const ingressLeaseIds = ((endpointRequest.multipart?.files) ?? []).map((lease) => String(lease.leaseId));
                    if (ingressLeaseIds.length > 0)
                        await transactionAdapter.lockIngressReceipts(ingressLeaseIds);
                    ingressFenceAcquired = true;
                    const transactionDatabase = createTransactionDatabase(database, transactionAdapter);
                    let handlerFailed = false;
                    let revokeOuterResources;
                    try {
                        const resolvedSession = (accessKeyAdmission ?? session);
                        context = createEndpointContext(transactionDatabase, endpointRequest, resolvedSession, {
                            ordinaryCredential: !runtimeOwnedProviderCallback,
                            credential: accessKeyAdmission?.credential,
                            accessKeyGrants: accessKeyAdmission?.grants,
                            // Not Node 24's request.signal: it aborts once the body is consumed, not on client abort.
                            signal: request.__sporadesEndpointSignal ?? request.signal,
                        });
                        revokeOuterResources = bindOuterResources(transactionDatabase, context, {
                            startedAt: outerStartedAt,
                            resourceEntered() {
                                resourceAttempted = true;
                                transactionAdapter[Symbol.for("sporades.database.resourceOuterTransaction")] = true;
                                // A resource attempt has a deliberately payload-free diagnostic
                                // channel. Its authorization checks must not escape through the
                                // ordinary transaction logger before the resource settles.
                                transactionDatabase.log = { emit() { } };
                            },
                            async authorize(_context, db, identity) {
                                const anchor = await db[identity.table].where("id", identity.id).get();
                                if (!anchor)
                                    throw commandError("Denied.", "The current user is not allowed to perform this operation.", "DENIED");
                                await db[identity.table].update(identity.id, {});
                            },
                            drain: drainPendingAclWrites,
                            async stageLogs(levels) {
                                const events = levels.map((level) => uncappedLogEnvelope({ config: database.config, category: "resource", event: "resource.log", level, message: "Resource transaction committed.", data: null }));
                                for (const event of events)
                                    await transactionDatabase.adapter.insertLogIndexEvent(event);
                                committedResourceLogEvents = events;
                            },
                        });
                        const endpointIngressApi = Object.freeze({
                            ...context.files,
                            ...createEndpointIngressApi(transactionDatabase, endpoint, endpointRequest, context),
                        });
                        context.files = revokeOuterResources.guardCapability("files", endpointIngressApi);
                        if (endpoint.runtimeOwnedStripeCallback) {
                            Object.defineProperty(context, runtimeOwnedJobEnqueueHandler, { value: STRIPE_EVENT_JOB });
                        }
                        if (!runtimeOwnedProviderCallback) {
                            if (!accessKeyAdmission)
                                admitCredentialHandler(handler, context, "endpoint");
                            context = await revokeOuterResources.race(applyContextMiddleware(transactionDatabase, context, "endpoint"));
                        }
                        const attachmentResponse = createEndpointFileResponseApi(endpointIngressApi, endpoint.options?.response?.fileAttachment === true);
                        context.files = revokeOuterResources.guardCapability("files", attachmentResponse.files);
                        sealCommittedAttachmentResult = attachmentResponse.sealCommittedResult;
                        const handlerRun = Promise.resolve().then(() => handler(context));
                        const outerAbort = revokeOuterResources?.aborted();
                        const result = await (outerAbort ? Promise.race([handlerRun, outerAbort]) : handlerRun);
                        revokeOuterResources?.assertOuterLive();
                        if (accessKeySecretWasDisclosed(context))
                            request.__sporadesSecretDisclosed = true;
                        return result;
                    }
                    catch (error) {
                        handlerFailed = true;
                        throw error;
                    }
                    finally {
                        try {
                            await revokeOuterResources?.race(revokeOuterResources.drain());
                            await revokeOuterResources?.race(cleanupTransactionHandler(transactionDatabase, context, handlerFailed));
                        }
                        finally {
                            revokeOuterResources?.();
                        }
                    }
                });
                outerCommitted = resourceAttempted;
                try {
                    if (database.log?.path)
                        for (const event of committedResourceLogEvents)
                            appendFileSync(database.log.path, `${JSON.stringify(event)}\n`);
                }
                catch {
                    resourceLogPublicationError = resourceError("RESOURCE_STORAGE_ERROR");
                }
                break;
            }
            catch (error) {
                if (ingressFenceAcquired || database.adapter.engine !== "sqlite" || transactionAttempt >= 100 || !String(error?.message ?? "").includes("database is locked"))
                    throw error;
                await new Promise((resolve) => setTimeout(resolve, Math.min(25, transactionAttempt + 1)));
                transactionAttempt += 1;
            }
        }
        finalizeEndpointIngressClaims(context ?? {}, true);
        await runIngressAuditOutboxDrain(database);
        await commitPendingCurrentUserFileByteDeletes(context);
        commitPendingJobCancellationAborts(context);
        await flushAccessKeyLifecycleAuditEvents(database, context);
        flushTeamSecurityEvents(database, context);
        await dispatchPendingJobs(context);
        // Endpoint writes share the live-query completion boundary used by mutations and Jobs.
        database.__notifyJobStateQueries?.();
        if (resourceLogPublicationError)
            throw resourceLogPublicationError;
        return sealCommittedAttachmentResult(result);
    }
    catch (error) {
        database.observability?.capture(error, "endpoint", undefined, { handler: endpoint.name });
        if (outerCommitted)
            throw error;
        if (endpointRequest.multipart) {
            try {
                await database.log.emit({ category: "platform", event: "file.ingress.failed", level: "warn", message: "Multipart ingress lifecycle event", data: { schema: "v1", outcome: "failed", code: "INGRESS_ROLLBACK" } });
            }
            catch { }
        }
        finalizeEndpointIngressClaims(context ?? {}, false);
        dropPendingCurrentUserFileByteDeletes(context);
        dropPendingJobCancellationAborts(context);
        dropAccessKeyLifecycleAuditEvents(context);
        flushTeamSecurityEvents(database, context, { deniedOnly: true });
        dropPendingJobDispatch(context);
        throw error;
    }
}
function createWriteTrackingAdapter(transactionAdapter, writeState) {
    return new Proxy(transactionAdapter, {
        get(target, property, receiver) {
            if (property === "prepare") {
                return (sql) => {
                    const statement = Reflect.apply(Reflect.get(target, property, receiver), receiver, [sql]);
                    return Object.assign(Object.create(statement), {
                        run(...params) {
                            const result = Reflect.apply(statement.run, statement, params);
                            return thenIfPromise(result, (writeResult) => {
                                if (Number(writeResult?.changes ?? 0) > 0)
                                    writeState.didWrite = true;
                                return writeResult;
                            });
                        },
                    });
                };
            }
            if (property === "exec") {
                return (sql) => thenIfPromise(Reflect.apply(Reflect.get(target, property, receiver), receiver, [sql]), (result) => { writeState.didWrite = true; return result; });
            }
            return Reflect.get(target, property, receiver);
        },
    });
}
function createTransactionDatabase(database, transactionAdapter, writeState) {
    const adapter = writeState ? createWriteTrackingAdapter(transactionAdapter, writeState) : transactionAdapter;
    if (!transactionAdapter)
        return database;
    const pendingLogWrites = transactionAdapter[transactionPendingLogWrites] ?? [];
    if (!transactionAdapter[transactionPendingLogWrites]) {
        Object.defineProperty(transactionAdapter, transactionPendingLogWrites, { value: pendingLogWrites });
    }
    const transactionDatabase = {
        ...database,
        adapter,
        sqlite: adapter,
        __transactionActive: true,
        __isTeamPolicyTransactionActive: () => isActiveTransactionScopedAdapter(transactionAdapter),
        [trustedReadTransactionAdapter]: transactionAdapter,
        __rootDatabase: database.__rootDatabase ?? database,
        [Symbol.for("sporades.database.outerTransactionAdapter")]: transactionAdapter,
        __pendingLogWrites: pendingLogWrites,
    };
    bindPostgresAclDependencyLocking(transactionDatabase, adapter);
    if (database.teamBillingDefinition?.usage)
        transactionDatabase.prepareTeamBillingUsageChange = (teamId) => {
            const context = handlerContextByDatabase.get(transactionDatabase)?.();
            const usageDatabase = Object.assign(Object.create(transactionDatabase), {
                scheduleTeamBillingJobDispatch: () => deferOrScheduleJobDispatch(transactionDatabase, transactionDatabase.__rootDatabase, context),
            });
            return prepareTeamBillingUsageChange(usageDatabase, teamId);
        };
    transactionDatabase.stageTeamBillingMembershipChange = (teamId) => stageTeamBillingMembershipChange(transactionDatabase, teamId);
    transactionDatabase.scheduleTeamBillingJobDispatch = () => deferOrScheduleJobDispatch(transactionDatabase, transactionDatabase.__rootDatabase);
    if (typeof database.log?.withDatabase === "function") {
        transactionDatabase.log = database.log.withDatabase(adapter);
        transactionDatabase.audit = createPrivilegedAuditEmitter(transactionDatabase.log);
    }
    transactionDatabase.mail = Object.assign(Object.create(database.mail), {
        send(input, deliveryLog) {
            return database.mail.send(input, deliveryLog ?? ((event) => transactionDatabase.log?.emit(event)));
        },
    });
    return transactionDatabase;
}
function atomicStripeAbortError() {
    const error = new Error("Atomic Stripe consequence aborted.");
    error.name = "AbortError";
    error.code = "ABORT_ERR";
    return error;
}
async function acquireAtomicStripeConsequenceFence(adapter) {
    const sql = adapter.dialect.sql;
    let acquired;
    try {
        await adapter.prepare(sql("INSERT INTO [sporades] ([key], [value]) VALUES (?, ?) ON CONFLICT ([key]) DO NOTHING")).run("stripe-consequence-fence", "0");
        acquired = await adapter.prepare(sql("UPDATE [sporades] SET [value] = CAST([value] AS INTEGER) + 1 WHERE [key] = ?")).run("stripe-consequence-fence");
    }
    catch (cause) {
        const contention = cause?.errcode === 5 || cause?.code === "SQLITE_BUSY"
            || cause?.code === "ERR_SQLITE_ERROR" && /\b(?:busy|locked)\b/i.test(String(cause?.message ?? ""))
            || ["40001", "40P01", "55P03"].includes(cause?.code);
        if (!contention)
            throw cause;
        const error = new Error("Atomic Stripe consequence serialization is busy.");
        error.code = "STRIPE_CONSEQUENCE_FENCE_BUSY";
        error.retryable = true;
        error.cause = cause;
        error[atomicStripeFenceContention] = true;
        throw error;
    }
    if (Number(acquired?.changes ?? 0) !== 1) {
        const error = new Error("Atomic Stripe consequence serialization is unavailable.");
        error.code = "STRIPE_CONSEQUENCE_FENCE_UNAVAILABLE";
        throw error;
    }
}
function bindOrdinaryJobResourceContext(database, context, claim, privileged = false) {
    const scopeDatabases = new WeakMap();
    const scopeLogEvents = new WeakMap();
    return bindJobResources(database, context, claim, {
        privileged,
        createTeams(adapter, scoped) {
            return createPrivilegedTeamsApi(createTransactionDatabase(database, adapter), () => scoped);
        },
        createContext(adapter, signal) {
            const scopedDatabase = createTransactionDatabase(database, adapter);
            // Do not let ACL denials or app logs write outside the owning transaction.
            scopedDatabase.log = { emit() { } };
            const scoped = createMutationContext(scopedDatabase, context.auth, {
                ...(context.credential ? { credential: context.credential } : { ordinaryCredential: false }),
            });
            scoped.signal = signal;
            scoped.__jobEnqueuedBy = context.__jobEnqueuedBy;
            if (privileged) {
                scoped.__privilegedRunActive = true;
                grantPrivilegedDbAccess(scoped);
                scoped.jobs = createPrivilegedJobApi(scopedDatabase, () => scoped);
            }
            bindPendingAclWrites(scoped);
            scopeDatabases.set(scoped, scopedDatabase);
            return scoped;
        },
        async authorize(scoped, identity) {
            const scopedDatabase = scopeDatabases.get(scoped);
            const table = database.schema.tables.find((candidate) => candidate.name === identity.table);
            // PostgreSQL needs the anchor lock before its current ACL decision.  The
            // resource and Job rows are already locked by the owning resource
            // transaction; keeping this final authorization row lock through commit
            // prevents a concurrent revocation from winning between authorization and
            // the protected write. SQLite's BEGIN IMMEDIATE writer already supplies
            // that exclusion, so retain its ordinary lookup and ACL behaviour.
            const stored = database.adapter.engine === "postgres"
                ? await scopedDatabase.adapter.prepare(`SELECT * FROM ${scopedDatabase.adapter.dialect.quoteIdentifier(table.name)} WHERE ${scopedDatabase.adapter.dialect.quoteIdentifier("id")} = ? FOR UPDATE NOWAIT`).get(identity.id)
                : await scopedDatabase.adapter.selectAppRowById(table, identity.id);
            const row = stored ? deserializeRow(table, stored) : null;
            if (!row || !await applyReadAcl(scopedDatabase, table, row, scoped)) {
                throw commandError("Denied.", "The current user is not allowed to perform this operation.", "DENIED");
            }
            await runTableWriteWithAcl(scopedDatabase, table, "update", row, row, () => scoped, () => undefined);
        },
        async drain(scoped) {
            await drainPendingAclWrites(scoped);
            await drainPendingLogWrites(scopeDatabases.get(scoped));
        },
        async stageLogs(scoped, levels) {
            const scopedDatabase = scopeDatabases.get(scoped);
            const events = levels.map((level) => uncappedLogEnvelope({ config: database.config, category: "resource", event: "resource.log", level, message: "Resource transaction committed.", data: null }));
            for (const event of events)
                await scopedDatabase.adapter.insertLogIndexEvent(event);
            scopeLogEvents.set(scoped, events);
        },
        async committed(scoped) {
            database.rowCache.clear();
            await dispatchPendingJobs(scoped);
            // Deliberately bounded, payload-free diagnostics; no input/result/actor IDs.
            if (scoped && database.log?.path)
                for (const event of scopeLogEvents.get(scoped) ?? [])
                    appendFileSync(database.log.path, `${JSON.stringify(event)}\n`);
        },
        rolledBack(scoped) {
            database.rowCache.clear();
            dropPendingJobDispatch(scoped);
        },
        release(scoped) {
            if (!scoped)
                return;
            scoped.__privilegedRunActive = false;
            revokePrivilegedDbAccess(scoped);
            releaseHandlerContextMapping(scopeDatabases.get(scoped));
        },
    });
}
function createAtomicStripeConsequenceContext(database, parent) {
    const context = {
        rateLimit: database.capsuleRateLimiter.consume,
        auth: parent.auth,
        app: database.app,
        env: database.serverEnv,
        services: database.services,
        signal: parent.signal,
        log: createEndpointLogger(database),
        __privilegedRunActive: true,
        __jobEnqueuedBy: parent.__jobEnqueuedBy ?? null,
    };
    bindPendingAclWrites(context);
    grantPrivilegedDbAccess(context);
    const holder = createContextHolder(context);
    registerHandlerContextMapping(database, holder);
    context.db = createEndpointDatabaseApi(database, () => holder.current);
    const privilegedJobs = createPrivilegedJobApi(database, () => holder.current);
    context.jobs = Object.freeze({
        enqueue: privilegedJobs.enqueue.bind(privilegedJobs),
    });
    const billing = createPrivilegedTeamBillingApi(database, () => holder.current);
    context.teamBilling = Object.freeze({ getCardIdentity: billing.getCardIdentity.bind(billing) });
    const privilegedTeams = createPrivilegedTeamsApi(database, () => holder.current);
    context.teams = Object.freeze({
        countMembers: privilegedTeams.countMembers.bind(privilegedTeams),
        lockLifecycle: privilegedTeams.lockLifecycle.bind(privilegedTeams),
    });
    return context;
}
async function settleAtomicStripeEventHandler(database, context, signal, dispatch) {
    if (signal?.aborted)
        throw atomicStripeAbortError();
    let abortHandler;
    let watchdog;
    let rejectSettlement;
    const failClosed = () => {
        context.__privilegedRunActive = false;
        revokePrivilegedDbAccess(context);
        rejectSettlement?.(atomicStripeAbortError());
    };
    const aborted = new Promise((_, reject) => {
        rejectSettlement = reject;
        if (!signal)
            return;
        abortHandler = failClosed;
        signal.addEventListener("abort", abortHandler, { once: true });
    });
    watchdog = database.clock.setTimer(failClosed, RUNTIME_CLAIM_LEASE_MS);
    try {
        return await Promise.race([dispatch(), aborted]);
    }
    finally {
        database.clock.clearTimer(watchdog);
        if (signal && abortHandler)
            signal.removeEventListener("abort", abortHandler);
    }
}
export async function runAtomicStripeConsequence(database, parentContext, event, subscription, platformConsequence) {
    if (parentContext.signal?.aborted)
        throw atomicStripeAbortError();
    for (let fenceAttempt = 1; fenceAttempt <= 200; fenceAttempt += 1) {
        let context;
        try {
            const result = await database.adapter.withTransaction(async (transactionAdapter) => {
                await acquireAtomicStripeConsequenceFence(transactionAdapter);
                if (parentContext.signal?.aborted)
                    throw atomicStripeAbortError();
                const transactionDatabase = createTransactionDatabase(database, transactionAdapter);
                let cleanupComplete = false;
                let handlerFailed = false;
                try {
                    context = createAtomicStripeConsequenceContext(transactionDatabase, parentContext);
                    const delivered = await settleAtomicStripeEventHandler(database, context, parentContext.signal, async () => {
                        await platformConsequence?.(transactionDatabase, event);
                        return dispatchVerifiedStripeEvent(context, event, subscription);
                    });
                    await cleanupTransactionHandler(transactionDatabase, context, false, false);
                    cleanupComplete = true;
                    if (parentContext.signal?.aborted)
                        throw atomicStripeAbortError();
                    return delivered;
                }
                catch (error) {
                    handlerFailed = true;
                    throw error;
                }
                finally {
                    try {
                        if (!cleanupComplete) {
                            await cleanupTransactionHandler(transactionDatabase, context, handlerFailed, handlerFailed);
                        }
                    }
                    finally {
                        if (context) {
                            context.__privilegedRunActive = false;
                            revokePrivilegedDbAccess(context);
                        }
                    }
                }
            });
            commitPendingJobCancellationAborts(context);
            await dispatchPendingJobs(context);
            database.rowCache.clear();
            return result;
        }
        catch (error) {
            dropPendingJobCancellationAborts(context);
            dropPendingJobDispatch(context);
            database.rowCache.clear();
            await reindexPrivilegedAuditEventsAfterRollback(database, context);
            if (error?.code !== "STRIPE_CONSEQUENCE_FENCE_BUSY" || fenceAttempt === 200 || parentContext.signal?.aborted)
                throw error;
            await new Promise((resolve) => setTimeout(resolve, Math.min(25, fenceAttempt)));
        }
    }
    throw new Error("Unreachable atomic Stripe consequence fence state.");
}
async function readEndpointRequest(database, requestUrl, request, parseJsonBody = true, requestPath = requestUrl.pathname) {
    const head = endpointRequestHead(database, requestUrl, request, requestPath);
    const payload = await readEndpointPayload(request, head.headers, database, parseJsonBody);
    return { ...head, ...payload };
}
function endpointRequestHead(database, requestUrl, request, requestPath = requestUrl.pathname) {
    const headers = Object.fromEntries(Object.entries(request.headers).filter(([name]) => name.toLowerCase() !== CLIENT_ADDRESS_TOKEN_HEADER).map(([name, value]) => [
        name.toLowerCase(),
        Array.isArray(value) ? value.join(", ") : value,
    ]));
    const query = endpointQueryFromUrl(requestUrl);
    return {
        method: request.method,
        path: requestPath,
        clientAddress: trustedClientAddress(database, request) ?? undefined,
        headers,
        query,
    };
}
// Construct this context independently: no identity, holder, transaction or middleware ever exists.
async function runSessionlessEndpoint(database, handler, requestUrl, request, requestPath, handlerName) {
    try {
        const endpointRequest = await readEndpointRequest(database, requestUrl, request, true, requestPath);
        const signal = request.__sporadesEndpointSignal ?? request.signal;
        signal?.throwIfAborted();
        const context = Object.freeze({
            app: database.app,
            // Ordinary middleware may have retained objects on its mutable env view or limiter
            // function. Copy only env values, and expose a fresh callable rather than that object.
            services: database.services,
            env: Object.freeze(Object.fromEntries(Object.entries(database.serverEnv ?? {}).filter(([, value]) => typeof value === "string"))),
            log: createEndpointLogger(database, { request: { method: endpointRequest.method, path: endpointRequest.path } }),
            rateLimit(key, options) { return database.capsuleRateLimiter.consume(key, options); },
            signal,
            request: {
                method: endpointRequest.method,
                path: endpointRequest.path,
                clientAddress: endpointRequest.clientAddress,
                headers: endpointRequest.headers,
                query: endpointRequest.query,
                body: endpointRequest.body,
                bodyBytes: endpointRequest.bodyBytes,
            },
        });
        const result = await handler(context);
        if (isEndpointFileAttachmentResponse(result)) {
            throw commandError("Invalid endpoint response.", "Return an ordinary endpoint response.", "INVALID_ENDPOINT_RESPONSE");
        }
        return result;
    }
    catch (error) {
        database.observability?.capture(error, "endpoint", undefined, { handler: handlerName });
        throw error;
    }
}
// Shared by every call, so it is frozen throughout. Like a sessionless endpoint it carries no actor,
// database or File authority: the hook reports on a read that has already been admitted.
function createFileReadHookContext(database) {
    return Object.freeze({
        app: database.app,
        services: database.services,
        env: Object.freeze(Object.fromEntries(Object.entries(database.serverEnv ?? {}).filter(([, value]) => typeof value === "string"))),
        log: Object.freeze(createEndpointLogger(database)),
    });
}
function createEndpointContext(database, endpointRequest, session, options = {}) {
    const auth = protectContextIdentity({ ...contextAuthIdentity(session.auth), ...(endpointRequest.clientAddress ? { clientAddress: endpointRequest.clientAddress } : {}) });
    const credential = options.ordinaryCredential === false
        ? null
        : protectContextIdentity(options.credential ?? { kind: "session" });
    const admittedGrants = credential?.kind === "access-key" ? options.accessKeyGrants : null;
    const declaredScopes = database.accessKeyScopes ?? [];
    const hasAccessKeyScopes = (requiredScopes) => {
        // Capture admission rather than consulting replaceable Capsule context fields.
        if (!Array.isArray(admittedGrants) || !Array.isArray(requiredScopes)
            || requiredScopes.length === 0 || requiredScopes.length > declaredScopes.length)
            return false;
        for (let index = 0; index < requiredScopes.length; index++) {
            const scope = requiredScopes[index];
            if (typeof scope !== "string" || !scope || scope.includes("*")
                || !declaredScopes.includes(scope) || requiredScopes.indexOf(scope) !== index)
                return false;
        }
        return accessKeyGrantsSatisfyScopes(admittedGrants, requiredScopes);
    };
    const context = {
        auth,
        ...(credential ? { credential } : {}),
        hasAccessKeyScopes,
        app: database.app,
        signal: options.signal,
        rateLimit: database.capsuleRateLimiter.consume,
        env: database.serverEnv,
        services: database.services,
        payments: database.paymentsConfig,
        log: createEndpointLogger(database, {
            request: {
                method: endpointRequest.method,
                path: endpointRequest.path,
            },
            ...(credential?.kind === "access-key" ? {
                attribution: {
                    actor: { userId: auth.userId },
                    credential: { kind: credential.kind, id: credential.id, name: credential.name },
                },
            } : {}),
        }),
        request: {
            method: endpointRequest.method,
            path: endpointRequest.path,
            clientAddress: endpointRequest.clientAddress,
            headers: endpointRequest.headers,
            query: endpointRequest.query,
            body: endpointRequest.body,
            bodyBytes: endpointRequest.bodyBytes,
            ...(endpointRequest.multipart ? { multipart: endpointRequest.multipart } : {}),
        },
    };
    if (endpointRequest.__ingressAuthority?.kind === "capsule-principal") {
        context.ingress = Object.freeze({ principal: Object.freeze({ namespace: endpointRequest.__ingressAuthority.namespace, key: endpointRequest.__ingressAuthority.key }) });
    }
    if (credential?.kind === "session" && typeof session.token === "string") {
        bindAccessKeyOwnerSession(context, session.token);
    }
    if (options.accessKeyGrants) {
        Object.defineProperty(context, "__sporadesAccessKeyGrants", { value: Object.freeze([...options.accessKeyGrants]) });
    }
    const holder = createContextHolder(context);
    registerHandlerContextMapping(database, holder);
    context.db = createEndpointDatabaseApi(database, () => holder.current);
    context.files = createCurrentUserFileApi(database, () => holder.current, {
        requireLiveActor: options.requireLiveFileActor === true,
    });
    context.privileged = createContextPrivilegedApi(database, () => holder.current);
    context.jobs = createCurrentUserJobApi(database, () => holder.current);
    context.mail = {
        enabled: database.mail.enabled,
        send(input) {
            return database.mail.send(input, (event) => database.log?.emit(event));
        },
    };
    context.ai = createContextAiApi(database.ai, (event) => database.log?.emit(event), () => holder.current?.signal);
    context.teams = createCurrentUserTeamsApi(database, auth, () => holder.current);
    context.teamBilling = createCurrentUserTeamBillingErasureApi(database, auth, () => holder.current, (candidate) => handlerContextByDatabase.get(database)?.() === candidate);
    context.accessKeys = createCurrentUserAccessKeysApi(database, () => holder.current);
    context.serviceUsers = createServiceUsersApi(database, () => holder.current, credential?.kind === "session" && typeof session.token === "string" ? session.token : null, { mutationSurface: false });
    context.serverAuth = {
        revokeHumanSecurity(_userId) {
            throw commandError("Human security transition is unavailable.", "Run this operation inside an authenticated Capsule mutation.", "HUMAN_SECURITY_TRANSITION_UNAVAILABLE");
        },
        terminateHumanIdentity(_userId) {
            throw humanIdentityTerminationDenied();
        },
        reserveTerminateHumanIdentity(_userId) {
            throw humanIdentityTerminationDenied();
        },
        reserveChangeEmailPassword(_email, _currentPassword, _newPassword) {
            throw passwordChangeDenied();
        },
        async setEmailPassword(email, newPassword) {
            const result = await setEmailPassword(database, { auth }, email, newPassword);
            if (!result.ok)
                throw new Error(result.error?.message ?? "Could not set password.");
        },
        async sendEmailPasswordResetLink(email, options = {}) {
            const result = await sendEmailPasswordResetLink(database, { auth }, email, options);
            if (!result.ok)
                throw serverAuthError(result.error, "Could not send the password reset link.");
        },
        async createEmailPasswordResetLink(email) {
            const result = await createEmailPasswordResetLink(database, { auth }, email);
            if (!result.ok)
                throw serverAuthError(result.error, "Could not create a password reset link.");
            return { link: result.link, expiresAt: result.expiresAt };
        },
        async verifyPasswordResetCode(code) {
            const result = await verifyPasswordResetCode(database, { auth }, code);
            if (!result.ok)
                throw serverAuthError(result.error, "Could not verify the password reset code.");
            return { email: result.email };
        },
        async confirmPasswordReset(code, newPassword) {
            const result = await confirmPasswordReset(database, { auth }, code, newPassword);
            if (!result.ok)
                throw serverAuthError(result.error, "Could not complete the password reset.");
        },
    };
    return context;
}
function contextAuthIdentity(value) {
    const { userKind, clientAddress: _requestAddress, ...legacyIdentity } = value ?? {};
    return userKind === "service" ? { ...legacyIdentity, userKind } : legacyIdentity;
}
function protectContextIdentity(value) {
    const target = Object.freeze({ ...value });
    const tampered = () => {
        throw commandError("Invalid Capsule context middleware result.", "Runtime-owned Auth and Credential values are immutable.", "INVALID_CONTEXT_MIDDLEWARE_RESULT");
    };
    return new Proxy(target, {
        set: tampered,
        defineProperty: tampered,
        deleteProperty: tampered,
        setPrototypeOf: tampered,
    });
}
function createContextHolder(context) {
    if (context.app)
        bindAppContext(context, context.app);
    if (context.services)
        bindServicesContext(context, context.services);
    context.resources = unsupportedResources;
    const holder = { current: context };
    Object.defineProperty(context, "__sporadesContextHolder", {
        value: holder,
        enumerable: false,
        configurable: true,
    });
    return holder;
}
const handlerContextByDatabase = new WeakMap();
// Lexical runtime authority: Capsule input and context middleware can neither
// construct nor recover this exact identity.
const serviceUserMutationAuthority = Object.freeze({ kind: "service-user-mutation-authority" });
const MutationExecutionStorage = process.getBuiltinModule("node:async_hooks").AsyncLocalStorage;
const mutationExecution = new MutationExecutionStorage();
const validatedLifecycleReservations = new WeakMap();
const validatedLifecycleContinuations = new WeakMap();
function registerHandlerContextMapping(database, holder) {
    if (!database.__transactionActive)
        return;
    releaseHandlerContextMapping(database);
    const rootDatabase = database.__rootDatabase ?? database;
    handlerContextByDatabase.set(database, () => holder.current);
    rootDatabase.__handlerContextMappingCount += 1;
    database.__releaseHandlerContextMapping = () => {
        if (!handlerContextByDatabase.delete(database))
            return;
        rootDatabase.__handlerContextMappingCount -= 1;
    };
}
function releaseHandlerContextMapping(database) {
    database.__releaseHandlerContextMapping?.();
    delete database.__releaseHandlerContextMapping;
}
async function cleanupTransactionHandler(database, context, preservePrimaryError, clearCache = true) {
    let cleanupFailed = false;
    try {
        revokeCurrentUserFileApi(context);
        await drainCurrentUserFileOperations(context);
        if (context)
            await drainPendingAclWrites(context);
        await drainPendingLogWrites(database);
    }
    catch (error) {
        cleanupFailed = true;
        if (!preservePrimaryError)
            throw error;
    }
    finally {
        try {
            if (clearCache || cleanupFailed)
                database.rowCache.clear();
        }
        finally {
            revokeCurrentUserFileApi(context);
            releaseHandlerContextMapping(database);
        }
    }
}
async function runLifecycleHook(hook, context) {
    let hookFailed = false;
    try {
        await hook(context);
    }
    catch (error) {
        hookFailed = true;
        throw error;
    }
    finally {
        revokeCurrentUserFileApi(context);
        try {
            await drainCurrentUserFileOperations(context);
            await drainPendingAclWrites(context);
        }
        catch (error) {
            if (!hookFailed)
                throw error;
        }
    }
}
function trackMutationContextWork(context, promise, requiresConsumption = false) {
    const operation = Promise.resolve(promise);
    const tracked = requiresConsumption
        ? operation.then((value) => {
            const token = value?.token;
            if (typeof token !== "string" || token.length === 0) {
                throw Object.assign(new Error("One-time credential result was invalid."), {
                    code: "ACCESS_KEY_SECRET_NOT_CONSUMED",
                    hint: "Return the complete Service-User credential result from the Mutation.",
                });
            }
            mutationSecretState(context).tokens.push(token);
            return value;
        })
        : operation;
    // Registration happens before the handler necessarily yields back to the
    // mutation runtime. Observe rejection immediately so an early failure never
    // reaches Node's unhandled-rejection/fatal policy; the original tracked
    // promise remains in the drain ledger and still carries the exact reason.
    void tracked.then(undefined, () => undefined);
    const entry = { promise: tracked };
    trackPendingAclWrite(context, entry);
    return operation;
}
function trackObservedMutationContextWork(context, start) {
    let operation;
    const observed = () => operation ??= trackMutationContextWork(context, Promise.resolve().then(start));
    return Object.freeze({
        then(onFulfilled, onRejected) { return observed().then(onFulfilled, onRejected); },
        catch(onRejected) { return observed().catch(onRejected); },
        finally(onFinally) { return observed().finally(onFinally); },
        [Symbol.toStringTag]: "Promise",
    });
}
function resultContainsMutationSecret(value, token) {
    if (value === token)
        return true;
    if (!value || typeof value !== "object")
        return false;
    if (Array.isArray(value))
        return value.some((entry) => resultContainsMutationSecret(entry, token));
    return Object.values(value).some((entry) => resultContainsMutationSecret(entry, token));
}
function assertMutationSecretsReturned(context, result) {
    for (const token of mutationSecretState(context).tokens) {
        if (!resultContainsMutationSecret(result?.data, token)) {
            throw Object.assign(new Error("One-time credential result was not returned."), {
                code: "ACCESS_KEY_SECRET_NOT_CONSUMED",
                hint: "Return the complete Service-User credential result from the Mutation.",
            });
        }
    }
}
const mutationSecretsByContext = new WeakMap();
function bindMutationSecretState(context, sourceContext) {
    const shared = sourceContext ? mutationSecretsByContext.get(sourceContext) : undefined;
    if (sourceContext && !shared)
        return;
    mutationSecretsByContext.set(context, shared ?? { tokens: [] });
}
function mutationSecretState(context) {
    const state = mutationSecretsByContext.get(context);
    if (!state)
        throw new Error("Mutation secret state is unavailable.");
    return state;
}
async function drainPendingLogWrites(database) {
    const pending = database.__pendingLogWrites;
    while (pending?.length > 0) {
        const outcomes = await Promise.allSettled(pending.splice(0));
        const rejected = outcomes.find((outcome) => outcome.status === "rejected");
        if (rejected?.status === "rejected")
            throw rejected.reason;
    }
}
async function applyContextMiddleware(database, baseContext, kind) {
    const canonicalAuth = baseContext.auth;
    const canonicalCredential = baseContext.credential;
    let context = {
        ...baseContext,
        kind,
    };
    bindAppContext(context, database.app);
    bindServicesContext(context, database.services);
    bindPendingAclWrites(context, baseContext);
    bindCurrentUserFileDeleteState(context, baseContext);
    bindMutationSecretState(context, baseContext);
    transferAccessKeyRuntimeState(baseContext, context);
    const holder = baseContext.__sporadesContextHolder ?? createContextHolder(context);
    holder.current = context;
    if (!context.__sporadesContextHolder) {
        Object.defineProperty(context, "__sporadesContextHolder", {
            value: holder,
            enumerable: false,
            configurable: true,
        });
    }
    for (const middlewareSource of database.contextMiddleware) {
        const previousContext = context;
        const result = await runContextMiddleware(middlewareSource, context);
        const middlewareContext = result ?? context;
        if (!middlewareContext || typeof middlewareContext !== "object" || middlewareContext.auth !== canonicalAuth || middlewareContext.credential !== canonicalCredential || (middlewareContext.app !== undefined && middlewareContext.app !== database.app) || (middlewareContext.services !== undefined && middlewareContext.services !== database.services)) {
            throw commandError("Invalid Capsule context middleware result.", "Context middleware must preserve the runtime-owned Auth, Credential, app and services values.", "INVALID_CONTEXT_MIDDLEWARE_RESULT");
        }
        context = { ...middlewareContext, auth: canonicalAuth };
        bindAppContext(context, database.app);
        bindServicesContext(context, database.services);
        if (Object.prototype.hasOwnProperty.call(baseContext, "credential")) {
            context.credential = canonicalCredential;
        }
        else {
            delete context.credential;
        }
        holder.current = context;
        if (!context.__sporadesContextHolder) {
            Object.defineProperty(context, "__sporadesContextHolder", {
                value: holder,
                enumerable: false,
                configurable: true,
            });
        }
        bindPendingAclWrites(context, previousContext);
        bindCurrentUserFileDeleteState(context, previousContext);
        bindMutationSecretState(context, previousContext);
        transferAccessKeyRuntimeState(previousContext, context);
    }
    return context;
}
function admitCredentialHandler(handler, context, kind) {
    return traceRuntimeOperation("sporades.auth.admit", () => admitCredentialHandlerOperation(handler, context, kind));
}
function admitCredentialHandlerOperation(handler, context, kind) {
    const requirements = readAuthRequirements(handler);
    if (!requirements) {
        return;
    }
    const auth = context?.auth;
    const credentialKind = context?.credential?.kind ?? "session";
    if (auth?.isAuthenticated !== true || (requirements.linked && auth?.isGuest === true)) {
        const error = commandError("Unauthenticated.", "Sign in and retry the request.", "UNAUTHENTICATED");
        error.sporadesAuthDenialLogData = createAuthDenialLogData({ auth, kind }, requirements.linked ? "linked" : "authenticated");
        if (requirements.credentials.includes("access-key"))
            error.sporadesAccessKeyFailure = "missing";
        throw error;
    }
    if (!requirements.credentials.includes(credentialKind)) {
        const error = commandError("Forbidden.", "The authenticated credential is not permitted for this operation.", "FORBIDDEN");
        error.sporadesAuthDenialLogData = createAuthDenialLogData({ auth, kind }, "credential");
        if (credentialKind === "access-key" || requirements.credentials.includes("access-key")) {
            error.sporadesAccessKeyFailure = "forbidden";
        }
        throw error;
    }
    if (credentialKind === "access-key"
        && !accessKeyGrantsSatisfyScopes(context.__sporadesAccessKeyGrants ?? [], requirements.scopes)) {
        const error = commandError("Forbidden.", "The authenticated credential is not permitted for this operation.", "FORBIDDEN");
        error.sporadesAuthDenialLogData = createAuthDenialLogData({ auth, kind }, "scope");
        error.sporadesAccessKeyFailure = "forbidden";
        throw error;
    }
}
function endpointHasAuthorization(request) {
    if (Array.isArray(request?.rawHeaders)) {
        return request.rawHeaders.some((value, index) => index % 2 === 0 && String(value).toLowerCase() === "authorization");
    }
    return request?.headers?.authorization !== undefined;
}
function runContextMiddleware(middlewareSource, context) {
    const createMiddleware = new Function(`return (${middlewareSource});`);
    const middleware = createMiddleware();
    return middleware(context);
}
function endpointQueryFromUrl(requestUrl) {
    const query = {};
    for (const [name, value] of requestUrl.searchParams.entries()) {
        if (name === "sessionToken") {
            continue;
        }
        query[name] = value;
    }
    return query;
}
export function createEndpointDatabaseApi(database, contextGetter = null) {
    return Object.fromEntries(database.schema.tables.map((table) => [table.name, createEndpointTableApi(database, table, {}, contextGetter)]));
}
function createEndpointReadOnlyDatabaseApi(database, contextGetter = null, assertActive = () => { }) {
    return Object.fromEntries(database.schema.tables.map((table) => [
        table.name,
        readOnlyEndpointTableApi(createEndpointTableApi(database, table, {}, contextGetter), assertActive),
    ]));
}
function readOnlyEndpointTableApi(tableApi, assertActive) {
    return {
        where(fieldName, value) {
            assertActive();
            return readOnlyEndpointTableApi(tableApi.where(fieldName, value), assertActive);
        },
        orderBy(fieldName, direction = "asc") {
            assertActive();
            return readOnlyEndpointTableApi(tableApi.orderBy(fieldName, direction), assertActive);
        },
        limit(count) {
            assertActive();
            return readOnlyEndpointTableApi(tableApi.limit(count), assertActive);
        },
        get() {
            assertActive();
            return trustedReadResult(tableApi.get(), assertActive);
        },
        all() {
            assertActive();
            return trustedReadResult(tableApi.all(), assertActive);
        },
    };
}
function trustedReadResult(value, assertActive) {
    return Promise.resolve(value).then((result) => {
        assertActive();
        return result;
    });
}
// Mark failed reads even when a policy catches the storage exception itself.
function trackTrustedPolicyReads(value, fail, pending) {
    return new Proxy(value, {
        get(target, key) {
            const member = target[key];
            if (typeof member === "function")
                return (...args) => {
                    try {
                        const result = member.apply(target, args);
                        if (isPromiseLike(result)) {
                            const tracked = Promise.resolve(result).catch(error => { fail(); throw error; });
                            pending.add(tracked);
                            void tracked.then(() => pending.delete(tracked), () => pending.delete(tracked));
                            return tracked;
                        }
                        return result && typeof result === "object" ? trackTrustedPolicyReads(result, fail, pending) : result;
                    }
                    catch (error) {
                        fail();
                        throw error;
                    }
                };
            return member && typeof member === "object" ? trackTrustedPolicyReads(member, fail, pending) : member;
        },
    });
}
async function runBoundedTeamPolicy(database, transactionAdapter, auth, input, signal, policy, purpose) {
    const root = database.__rootDatabase ?? database;
    const transaction = database[trustedReadTransactionAdapter] ?? transactionAdapter;
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (signal?.aborted)
        abort();
    else
        signal?.addEventListener("abort", abort, { once: true });
    const deadline = performance.now() + 5_000;
    const timer = root.clock.setTimer(abort, 5_000);
    let removeAbort = () => { };
    try {
        return await withTrustedRead(root, {
            transaction, purpose, subject: input, signal: controller.signal,
            failOnReadError: true,
        }, async (db, assertActive) => {
            const evaluation = Promise.resolve().then(() => policy(Object.freeze({
                app: root.app, ...(purpose === "team-billing.usage" ? {} : { auth: Object.freeze({ ...auth }) }), db, signal: controller.signal,
            }), input));
            const aborted = new Promise((_, reject) => {
                const fail = () => reject(commandError("Team operation denied.", "The Capsule policy could not authorize this Team operation.", "TEAM_POLICY_DENIED"));
                removeAbort = () => controller.signal.removeEventListener("abort", fail);
                controller.signal.addEventListener("abort", fail, { once: true });
                if (controller.signal.aborted)
                    fail();
            });
            const decision = await Promise.race([evaluation, aborted]);
            if (performance.now() >= deadline)
                controller.abort();
            assertActive();
            return decision;
        });
    }
    finally {
        removeAbort();
        root.clock.clearTimer(timer);
        signal?.removeEventListener("abort", abort);
    }
}
export async function withTrustedRead(database, options, callback) {
    if (!isActiveTransactionScopedAdapter(options?.transaction, database?.adapter)) {
        throw commandError("Trusted app-database reads require an active transaction.", "Start the trusted policy from the runtime-owned transition transaction.", "TRUSTED_READ_TRANSACTION_REQUIRED");
    }
    if (!trustedReadPurposes.has(options?.purpose)) {
        throw commandError("Trusted app-database read purpose is invalid.", "Use a runtime-owned trusted policy purpose.", "INVALID_TRUSTED_READ_PURPOSE");
    }
    const signal = options?.signal;
    const abortError = () => commandError("Trusted app-database read was aborted.", "Retry the runtime-owned trusted policy if cancellation was not intended.", "TRUSTED_READ_ABORTED");
    if (signal?.aborted)
        throw abortError();
    const transactionDatabase = createTransactionDatabase(database, options.transaction);
    let active = true;
    let readFailed = false;
    const assertActive = () => {
        if (!active) {
            throw commandError("Trusted app-database read access is no longer active.", "Start a new runtime-owned trusted policy callback before reading app data.", "TRUSTED_READ_ACCESS_INACTIVE");
        }
        if (readFailed)
            throw commandError("Trusted app-database read failed.", "The runtime-owned trusted policy could not be evaluated.", "TRUSTED_READ_FAILED");
        if (signal?.aborted)
            throw abortError();
    };
    const context = {
        subject: options.subject,
        purpose: options.purpose,
        signal,
    };
    grantPrivilegedDbAccess(context);
    const holder = createContextHolder(context);
    const pendingReads = new Set();
    const rawDb = createEndpointReadOnlyDatabaseApi(transactionDatabase, () => holder.current, assertActive);
    const db = options.failOnReadError ? trackTrustedPolicyReads(rawDb, () => { readFailed = true; }, pendingReads) : rawDb;
    try {
        try {
            const result = await callback(db, assertActive);
            if (pendingReads.size > 0)
                readFailed = true;
            assertActive();
            return result;
        }
        catch {
            if (signal?.aborted)
                throw abortError();
            throw commandError("Trusted app-database read failed.", "The runtime-owned trusted policy could not be evaluated.", "TRUSTED_READ_FAILED");
        }
    }
    finally {
        active = false;
        revokePrivilegedDbAccess(context);
    }
}
function runTableRead(contextGetter, read) {
    const activeContext = () => {
        const context = contextGetter?.();
        if (contextGetter && !context) {
            throw commandError("Denied.", "The current user is not allowed to perform this operation.", "DENIED");
        }
        return context;
    };
    activeContext();
    const result = thenIfPromise(read(activeContext), (value) => {
        // An async ACL can settle after its handler too. Never return rows under
        // expired authority, including tables with no explicit read ACL.
        activeContext();
        return value;
    });
    // SQLite reads can become asynchronous behind another transaction. Observe
    // rejection immediately even if Capsule code discards the result; callers
    // that await it still receive the original rejection.
    if (isPromiseLike(result))
        void result.then(undefined, () => undefined);
    return result;
}
function createEndpointTableApi(database, table, query = {}, contextGetter = null) {
    return {
        insert(values) {
            const now = new Date().toISOString();
            const row = {
                id: randomUUID(),
                createdAt: now,
                updatedAt: now,
            };
            const fieldValues = table.fields.map((field) => fieldValueForWrite(database, field, Object.hasOwn(values, String(field.name)) && values[String(field.name)] !== undefined ? values[String(field.name)] : field.defaultValue));
            const finish = (resolvedValues) => {
                for (const [index, field] of table.fields.entries()) {
                    row[field.name] = resolvedValues[index];
                }
                const columns = Object.keys(row);
                const next = deserializeRow(table, row);
                return runTableWriteWithAcl(database, table, "insert", null, next, contextGetter, () => {
                    const result = database.adapter.insertAppRow(table, Object.fromEntries(columns.map((column) => [column, row[column]])));
                    database.rowCache.clear();
                    return thenIfPromise(result, () => next);
                });
            };
            const operation = fieldValues.some(isPromiseLike) ? Promise.all(fieldValues).then(finish) : finish(fieldValues);
            if (isPromiseLike(operation)) {
                trackPendingAclWrite(contextGetter?.(), operation);
            }
            return operation;
        },
        insertOrIgnore(values, ...conflictFields) {
            if (conflictFields.length === 0 ||
                !table.uniqueConstraints?.some((constraint) => constraint.length === conflictFields.length && constraint.every((field, index) => field === conflictFields[index]))) {
                throw new Error(`insertOrIgnore requires an exactly matching declared unique constraint on ${table.name}.`);
            }
            const now = new Date().toISOString();
            const row = {
                id: randomUUID(),
                createdAt: now,
                updatedAt: now,
            };
            const fieldValues = table.fields.map((field) => fieldValueForWrite(database, field, Object.hasOwn(values, String(field.name)) && values[String(field.name)] !== undefined ? values[String(field.name)] : field.defaultValue));
            const finish = (resolvedValues) => {
                for (const [index, field] of table.fields.entries()) {
                    row[field.name] = resolvedValues[index];
                }
                const columns = Object.keys(row);
                const next = deserializeRow(table, row);
                return runTableWriteWithAcl(database, table, "insert", null, next, contextGetter, () => {
                    const result = database.adapter.insertAppRowOrIgnore(table, Object.fromEntries(columns.map((column) => [column, row[column]])), conflictFields);
                    return thenIfPromise(result, (writeResult) => {
                        if (writeResult.changes === 0) {
                            return null;
                        }
                        database.rowCache.clear();
                        return next;
                    });
                });
            };
            const operation = fieldValues.some(isPromiseLike) ? Promise.all(fieldValues).then(finish) : finish(fieldValues);
            if (isPromiseLike(operation)) {
                trackPendingAclWrite(contextGetter?.(), operation);
            }
            return operation;
        },
        update(id, values) {
            const finishExisting = (existing) => {
                if (!existing) {
                    return null;
                }
                const previous = deserializeRow(table, existing);
                const fieldsToUpdate = table.fields.filter((field) => Object.hasOwn(values, field.name));
                if (fieldsToUpdate.length === 0) {
                    return runTableWriteWithAcl(database, table, "update", previous, previous, contextGetter, () => previous);
                }
                const now = new Date().toISOString();
                const serializedValues = { updatedAt: now };
                const fieldValues = fieldsToUpdate.map((field) => fieldValueForWrite(database, field, values[field.name]));
                const finishValues = (resolvedValues) => {
                    for (const [index, field] of fieldsToUpdate.entries()) {
                        serializedValues[field.name] = resolvedValues[index];
                    }
                    const next = {
                        ...previous,
                        updatedAt: now,
                        ...Object.fromEntries(fieldsToUpdate.map((field) => [field.name, deserializeFieldValue(field, serializedValues[field.name])])),
                    };
                    return runTableWriteWithAcl(database, table, "update", previous, next, contextGetter, () => {
                        const result = database.adapter.updateAppRow(table, id, serializedValues);
                        database.rowCache.clear();
                        return thenIfPromise(result, (writeResult) => {
                            if (writeResult.changes === 0) {
                                return null;
                            }
                            return next;
                        });
                    });
                };
                return fieldValues.some(isPromiseLike) ? Promise.all(fieldValues).then(finishValues) : finishValues(fieldValues);
            };
            const selected = database.adapter.selectAppRowById(table, id);
            const operation = thenIfPromise(selected, finishExisting);
            if (isPromiseLike(operation)) {
                trackPendingAclWrite(contextGetter?.(), operation);
            }
            return operation;
        },
        delete(id) {
            const finish = (existing) => {
                if (!existing) {
                    return false;
                }
                const previous = deserializeRow(table, existing);
                return runTableWriteWithAcl(database, table, "delete", previous, null, contextGetter, () => {
                    const result = database.adapter.deleteAppRow(table, id);
                    database.rowCache.clear();
                    return thenIfPromise(result, (writeResult) => writeResult.changes > 0);
                });
            };
            const operation = thenIfPromise(database.adapter.selectAppRowById(table, id), finish);
            if (isPromiseLike(operation)) {
                trackPendingAclWrite(contextGetter?.(), operation);
            }
            return operation;
        },
        where(fieldName, value) {
            return createEndpointTableApi(database, table, { ...query, where: [...(query.where ?? []), { fieldName, value }] }, contextGetter);
        },
        orderBy(fieldName, direction = "asc") {
            return createEndpointTableApi(database, table, { ...query, orderBy: { fieldName, direction } }, contextGetter);
        },
        limit(count) {
            return createEndpointTableApi(database, table, { ...query, limit: count }, contextGetter);
        },
        get() {
            return runTableRead(contextGetter, (activeContext) => {
                const selected = database.adapter.selectAppRows(table, {
                    where: query.where?.map((clause) => ({
                        fieldName: clause.fieldName,
                        value: serializeFieldValue(table.fields.find((field) => field.name === clause.fieldName), clause.value),
                    })),
                    orderBy: query.orderBy,
                    limit: 1,
                });
                return thenIfPromise(selected, (rows) => {
                    const context = activeContext();
                    const row = rows[0] ?? null;
                    if (!row) {
                        return null;
                    }
                    const deserialized = deserializeRow(table, row);
                    const allowed = applyReadAcl(database, table, deserialized, context);
                    return thenIfPromise(allowed, (result) => (result ? deserialized : null));
                });
            });
        },
        all() {
            return runTableRead(contextGetter, (activeContext) => {
                const limit = Number.isInteger(query.limit) && query.limit >= 0 ? query.limit : null;
                const selected = database.adapter.selectAppRows(table, {
                    where: query.where?.map((clause) => ({
                        fieldName: clause.fieldName,
                        value: serializeFieldValue(table.fields.find((field) => field.name === clause.fieldName), clause.value),
                    })),
                    orderBy: query.orderBy,
                    limit,
                });
                return thenIfPromise(selected, (selectedRows) => {
                    const context = activeContext();
                    const rows = selectedRows.map((row) => deserializeRow(table, row));
                    return filterRowsByReadAcl(database, table, rows, context);
                });
            });
        },
    };
}
function fieldValueForWrite(database, field, value) {
    if (field.kind === "Reference" && value !== undefined && value !== null) {
        return thenIfPromise(referenceExists(database, field, value), (exists) => {
            if (!exists) {
                throw invalidReferenceError(field);
            }
            return serializeFieldValue(field, value);
        });
    }
    return serializeFieldValue(field, value);
}
function referenceExists(database, field, value) {
    return database.adapter.referenceExists(field, value);
}
// `serializeFieldValue`, `normalizeDateValue`, `toSqlNumber` and `dateValueError` stood here until
// batch 9 moved them to `stored-value-coding.ts`, beside the reading half they mirror.
// `invalidReferenceError` stood above `referenceExists` and is in `runtime-errors.js` now. The
// first two are imported back at the top of this file; the other three have no consumer here.
async function readEndpointPayload(request, headers, limitSource = null, parseJsonBody = true) {
    const raw = await readLimitedRequestBody(request, limitSource);
    const bodyBytes = immutableEndpointBodyBytes(raw);
    if (raw.byteLength === 0)
        return { body: null, bodyBytes };
    if (!parseJsonBody)
        return { body: null, bodyBytes };
    const text = raw.toString("utf8");
    if ((headers["content-type"] ?? "").toLowerCase().includes("application/json")) {
        try {
            return { body: JSON.parse(text), bodyBytes };
        }
        catch {
            throw commandError("Invalid JSON request body.", "Send a valid JSON request body.", "INVALID_JSON_REQUEST");
        }
    }
    return { body: text, bodyBytes };
}
function immutableEndpointBodyBytes(bytes) {
    return Object.freeze({
        byteLength: bytes.byteLength,
        length: bytes.byteLength,
        at(index) {
            return bytes.at(index);
        },
        toUint8Array() {
            return Uint8Array.from(bytes);
        },
        [Symbol.iterator]() {
            return bytes.values();
        },
    });
}
function createEndpointLogger(database, context = {}) {
    return createRuntimeLogger(database, {
        category: "app",
        event: "ctx.log",
        ...context,
    });
}
function parseFieldDefault(kind, rawDefault) {
    if (rawDefault === undefined) {
        return undefined;
    }
    if (kind === "Boolean") {
        return rawDefault.trim() === "true";
    }
    if (kind === "Number") {
        const value = Number(rawDefault.trim());
        if (!Number.isFinite(value)) {
            throw commandError("Invalid Number() default.", "Pass a finite JavaScript number to Number().default(...).");
        }
        return value;
    }
    const defaultValue = rawDefault.trim().replace(/^["']|["']$/g, "");
    if (kind === "Date") {
        return parseDateFieldDefault(rawDefault);
    }
    if (kind === "Json") {
        return parseJsonFieldDefault(rawDefault);
    }
    return defaultValue;
}
function parseJsonFieldDefault(rawDefault) {
    try {
        const createDefault = new Function(`return (${rawDefault});`);
        const value = createDefault();
        assertJsonCompatible(value);
        return value;
    }
    catch {
        throw commandError("Invalid JSON field default.", "Use a JSON-compatible default value for Json().default(...).");
    }
}
function parseDateFieldDefault(rawDefault) {
    try {
        const createDefault = new Function(`return (${rawDefault});`);
        return normalizeDateValue(createDefault(), "default");
    }
    catch {
        throw commandError("Invalid Date() default.", "Pass an ISO 8601 date string or JavaScript Date value to Date().default(...).");
    }
}
// The internal log-index guard used to be four functions here — `targetsInternalLogIndexTable`,
// `readSqlTableReference`, `readSqlIdentifier` and `isInternalLogIndexMetadataRow`. It is
// `./log-index-guard.js` now, and `runReadOnlyInspectionQuery` above calls it through the import at
// the top of this file. ADR-0038 is why it is a module beside the inspection gate rather than part
// of it, and that module's header states the reasoning.
export function normalizeJourneyPolicy(value) {
    if (value == null)
        return null;
    if (!value || typeof value !== "object" || Array.isArray(value) || value.enabled !== true)
        throw commandError("Invalid Journey declaration.", "Declare journey: { enabled: true } on capsule().");
    const ttlSeconds = value.ttlSeconds ?? 30;
    if (!Number.isInteger(ttlSeconds) || ttlSeconds < 1 || ttlSeconds > 300)
        throw commandError("Invalid Journey TTL.", "Set journey.ttlSeconds to an integer from 1 through 300.");
    const capture = {};
    if (value.capture !== undefined && (value.capture === null || typeof value.capture !== "object" || Array.isArray(value.capture) || Object.getPrototypeOf(value.capture) !== Object.prototype))
        throw commandError("Invalid Journey capture policy.", "Set journey.capture to a plain object of boolean source settings.");
    for (const key of ["navigation", "focus", "interactions"]) {
        const setting = value.capture?.[key];
        if (setting !== undefined && typeof setting !== "boolean")
            throw commandError("Invalid Journey capture policy.", `Set journey.capture.${key} to true or false.`);
        capture[key] = setting ?? true;
    }
    return { ttlSeconds, capture };
}
export function normalizeJourneyState(value, defaultTtlSeconds) {
    if (!value || typeof value !== "object" || Array.isArray(value))
        throw { code: "INVALID_JOURNEY_STATE", message: "Journey state must be an object.", hint: "Pass status, optional metadata, and optional ttlSeconds to journey.set()." };
    const status = typeof value.status === "string" ? value.status.trim() : "";
    if (!status || Buffer.byteLength(status, "utf8") > 256 || status === "inactive")
        throw { code: "INVALID_JOURNEY_STATUS", message: "Journey status is invalid.", hint: "Use a trimmed status from 1 through 256 UTF-8 characters other than inactive." };
    const ttlSeconds = value.ttlSeconds ?? defaultTtlSeconds;
    if (!Number.isInteger(ttlSeconds) || ttlSeconds < 1 || ttlSeconds > 300)
        throw { code: "INVALID_JOURNEY_TTL", message: "Journey TTL is invalid.", hint: "Use an integer from 1 through 300." };
    if (value.metadata !== undefined && (value.metadata === null || typeof value.metadata !== "object" || Array.isArray(value.metadata) || Object.getPrototypeOf(value.metadata) !== Object.prototype))
        throw { code: "INVALID_JOURNEY_METADATA", message: "Journey metadata must be a plain JSON object.", hint: "Pass a plain JSON object as metadata." };
    if (value.metadata !== undefined)
        validateJourneyJson(value.metadata, 0, new Set());
    if (value.metadata !== undefined && Buffer.byteLength(JSON.stringify(value.metadata), "utf8") > 8192)
        throw { code: "INVALID_JOURNEY_METADATA", message: "Journey metadata is too large.", hint: "Keep serialized metadata at or below 8 KiB." };
    return { status, metadata: value.metadata, ttlSeconds };
}
function validateJourneyJson(value, depth, seen) {
    if (value === null || typeof value === "string" || typeof value === "boolean")
        return;
    if (typeof value === "number") {
        if (Number.isFinite(value))
            return;
        throw { code: "INVALID_JOURNEY_METADATA", message: "Journey metadata contains a non-finite number.", hint: "Use finite JSON numbers." };
    }
    if (typeof value !== "object" || depth >= 8 || seen.has(value))
        throw { code: "INVALID_JOURNEY_METADATA", message: "Journey metadata is not JSON-safe.", hint: "Use bounded plain JSON values without cycles, binary values, or custom prototypes." };
    if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype)
        throw { code: "INVALID_JOURNEY_METADATA", message: "Journey metadata is not a plain JSON object.", hint: "Use plain JSON objects and arrays." };
    if (!Array.isArray(value) && Reflect.ownKeys(value).some((key) => typeof key === "symbol"))
        throw { code: "INVALID_JOURNEY_METADATA", message: "Journey metadata contains symbol keys.", hint: "Use string-keyed plain JSON objects." };
    const entries = Array.isArray(value) ? value : Object.values(value);
    if (entries.length > 64)
        throw { code: "INVALID_JOURNEY_METADATA", message: "Journey metadata has too many entries.", hint: "Keep each object or array at 64 entries or fewer." };
    seen.add(value);
    try {
        for (const item of entries)
            validateJourneyJson(item, depth + 1, seen);
    }
    finally {
        seen.delete(value);
    }
}
function journeyError(id, code = "JOURNEY_NOT_ENABLED", message = "User journey tracking is not enabled for this Capsule.", hint = "Declare journey: { enabled: true } on capsule().") {
    return { id: id ?? null, type: "error", data: null, error: { code, message, hint } };
}
export async function runClientAccessKeyOperation(database, auth, message, sessionToken) {
    const context = { kind: "message", auth, credential: { kind: "session" } };
    bindAccessKeyOwnerSession(context, sessionToken);
    const accessKeys = createCurrentUserAccessKeysApi(database, () => context);
    const operation = message.type.slice("accessKeys.".length);
    try {
        const data = operation === "list"
            ? await accessKeys.list(message.options)
            : operation === "issue"
                ? await accessKeys.issue(message.input)
                : operation === "rotate"
                    ? await accessKeys.rotate(message.accessKeyId, message.options)
                    : operation === "revoke"
                        ? await accessKeys.revoke(message.accessKeyId)
                        : await accessKeys.delete(message.accessKeyId);
        return { data, error: null };
    }
    catch (error) {
        if (error?.sporadesAuthDenialLogData)
            emitAuthDeniedLog(database, { data: error.sporadesAuthDenialLogData });
        const publicError = publicAccessKeyManagementError(error);
        if (publicError)
            return { data: null, error: publicError };
        try {
            await database.log?.emit?.({
                category: "platform",
                event: "access-key.management.failed",
                level: "error",
                message: "Access-key browser management failed internally.",
                data: { operation: `accessKeys.${operation}`, outcome: "failed" },
            });
        }
        catch { }
        return {
            data: null,
            error: {
                message: "Could not manage Access keys.",
                hint: "Retry the Access-key operation.",
            },
        };
    }
}
// Proxies such as Cloudflare close WebSockets that carry no frames for 100
// seconds. Ping well inside that window so idle pages keep their socket; a
// ping still unanswered at the next heartbeat marks the peer gone.
const WEBSOCKET_HEARTBEAT_MS = 30_000;
const untracedWebSocketOperation = { run: withoutRuntimeRequestIdentity, end: () => { } };
export function createWebSocketHub(getDatabase, trustedRefresh = null, options = {}) {
    const heartbeatMs = options.heartbeatMs ?? WEBSOCKET_HEARTBEAT_MS;
    const clients = new Set();
    const journeys = new Map();
    const connectionTokens = new Map();
    let nextClientId = 1;
    const connectionTokenTtlMs = 4 * 60 * 60 * 1000;
    const maxConnectionTokens = 4_096;
    let journeyExpiryTimer = null;
    let journeyDisableRequests = 0;
    const queryOperations = new WeakMap();
    const queryRefreshes = new WeakMap();
    let dispatchedWriteGeneration = liveQueryWriteGeneration();
    function operationOutcome(error) {
        if (!error)
            return "success";
        return ["UNAUTHENTICATED", "FORBIDDEN", "DENIED", "REAUTHENTICATION_REQUIRED"].includes(error.code) ? "denied" : "error";
    }
    function startOperation(client, type, name, traceparent) {
        if (!options.telemetry || client.socket.destroyed || client.closing)
            return untracedWebSocketOperation;
        const database = getDatabase();
        const declared = (type === "query" ? database.queries : database.mutations)?.some((handler) => handler.name === name)
            || (type === "query" && database.schema?.tables?.some((table) => table.name === name))
            || (type === "mutation" && typeof name === "string" && (resolveTableForAddMutation(database.schema, name) || resolveTableForUpdateMutation(database.schema, name)));
        let operation;
        try {
            operation = options.telemetry.startOperation(type, name, Boolean(declared), traceparent);
        }
        catch {
            return untracedWebSocketOperation;
        }
        client.telemetryOperations.add(operation);
        return { run: operation.run, end(outcome) {
                client.telemetryOperations.delete(operation);
                try {
                    operation.end(outcome);
                }
                catch { /* Instrumentation cannot change dispatch. */ }
            } };
    }
    return {
        createConnectionToken(currentToken) {
            // Checking a healthy gate neither rotates it nor extends its original TTL.
            if (currentToken && validateConnectionToken(currentToken))
                return currentToken;
            while (connectionTokens.size >= maxConnectionTokens) {
                const oldestToken = connectionTokens.keys().next().value;
                if (typeof oldestToken !== "string")
                    break;
                connectionTokens.delete(oldestToken);
            }
            const token = randomBytes(32).toString("base64url");
            connectionTokens.set(token, Date.now() + connectionTokenTtlMs);
            return token;
        },
        async accept(request, socket) {
            const key = request.headers["sec-websocket-key"];
            if (!key) {
                socket.destroy();
                return;
            }
            let requestUrl;
            try {
                requestUrl = requestTarget(request).url;
            }
            catch {
                socket.destroy();
                return;
            }
            if (!validateConnectionToken(requestUrl.searchParams.get("connectionToken"))) {
                socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
                socket.destroy();
                return;
            }
            const database = getDatabase();
            const policy = database.securityPolicy ?? resolveRuntimeSecurityPolicy({});
            if (!websocketOriginAllowed(policy, request)) {
                socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
                socket.destroy();
                return;
            }
            socket.write([
                "HTTP/1.1 101 Switching Protocols",
                "Upgrade: websocket",
                "Connection: Upgrade",
                `Sec-WebSocket-Accept: ${createWebSocketAccept(key)}`,
                "",
                "",
            ].join("\r\n"));
            const teamOperationController = new AbortController();
            socket.once("close", () => teamOperationController.abort());
            const origin = resolveOAuthRequestOrigin(policy, request);
            const now = new Date().toISOString();
            const client = {
                id: `client-${(nextClientId++).toString(36)}`,
                teamOperationSignal: teamOperationController.signal,
                socket,
                buffer: Buffer.alloc(0),
                messageQueue: Promise.resolve(),
                subscriptions: new Map(),
                session: createPendingWebSocketSession(),
                origin,
                clientAddress: trustedClientAddress(database, request) ?? undefined,
                connectedAt: now,
                lastSeenAt: now,
                journey: null,
                journeySubscriptions: new Set(),
                lastFrameAt: Date.now(),
                pingSentAt: null,
                heartbeat: null,
                telemetryOperations: options.telemetry ? new Set() : null,
            };
            clients.add(client);
            let connectionClosed;
            try {
                connectionClosed = options.telemetry?.connectionOpened();
            }
            catch { }
            const unanswered = () => client.pingSentAt !== null && client.lastFrameAt < client.pingSentAt;
            client.heartbeat = setInterval(() => {
                if (client.closing || socket.destroyed)
                    return;
                if (unanswered()) {
                    // Timers run before pending socket reads after a stall, so let queued
                    // frames land before judging the peer gone.
                    setImmediate(() => { if (unanswered())
                        socket.destroy(); });
                    return;
                }
                client.pingSentAt = Date.now();
                socket.write(Buffer.from([0x89, 0x00]));
            }, heartbeatMs);
            client.heartbeat.unref?.();
            socket.on("data", (chunk) => {
                client.lastFrameAt = Date.now();
                client.lastSeenAt = new Date().toISOString();
                client.buffer = Buffer.concat([client.buffer, chunk]);
                drainWebSocketFrames(client, (message) => enqueueClientMessage(client, message));
            });
            let removed = false;
            const removeClient = () => {
                if (removed)
                    return;
                removed = true;
                for (const subscription of client.subscriptions.values())
                    cancelQueryRefresh(subscription);
                try {
                    connectionClosed?.();
                }
                catch { }
                if (client.telemetryOperations) {
                    for (const operation of client.telemetryOperations) {
                        try {
                            operation.end("cancelled");
                        }
                        catch { }
                    }
                    client.telemetryOperations.clear();
                }
                clearInterval(client.heartbeat);
                clients.delete(client);
                trustedRefresh?.disconnected(client.id);
                client.subscriptions.clear();
                client.journeySubscriptions.clear();
                client.journey = null;
            };
            client.remove = removeClient;
            socket.on("close", removeClient);
            socket.on("error", removeClient);
        },
        disconnectAll() {
            if (journeyExpiryTimer !== null)
                getDatabase().clock.clearTimer(journeyExpiryTimer);
            journeyExpiryTimer = null;
            for (const client of clients) {
                closeWebSocketClient(client);
                // Settle accounting before final export; socket close/error callbacks
                // can arrive after shutdown has already collected its metrics.
                client.remove();
            }
            clients.clear();
            journeys.clear();
        },
        listAuthClients() {
            return [...clients].map((client) => ({
                id: client.id,
                connectedAt: client.connectedAt,
                lastSeenAt: client.lastSeenAt,
                auth: summarizeAuthForClientList(client.session.auth),
            }));
        },
        journeyDiagnostics() { return { disableRequests: journeyDisableRequests, activeStates: journeys.size }; },
        notifyFileEvent(userId, event) {
            for (const client of clients) {
                if (client.session.auth.userId !== userId) {
                    continue;
                }
                sendJson(client, {
                    id: null,
                    type: "file.event",
                    data: event,
                    error: null,
                });
            }
        },
        deliverAuthSession(target, sessionData) {
            const recipients = authSessionRecipients(target);
            for (const client of recipients) {
                retireJourney(client);
                client.session = {
                    token: sessionData.localStorage.value,
                    auth: sessionData.auth,
                };
                sendJson(client, {
                    id: null,
                    type: "auth.session.replace",
                    data: {
                        sessionToken: sessionData.localStorage.value,
                        auth: sessionData.auth,
                    },
                    error: null,
                });
            }
            return {
                target,
                delivered: recipients.length > 0,
                clients: recipients.length,
            };
        },
    };
    function retireJourney(client) {
        if (!client.journey)
            return;
        const removed = [...(client.journey.sessionIds ?? [])].map((sessionId) => journeys.get(sessionId)).filter(Boolean);
        for (const sessionId of client.journey.sessionIds ?? [])
            journeys.delete(sessionId);
        client.journey = null;
        for (const state of removed)
            broadcastJourneyEvent({ type: "removed", state });
        scheduleJourneyExpiry();
    }
    function activeJourneys() {
        pruneExpiredJourneys();
        return [...journeys.values()].sort((a, b) => a.userId.localeCompare(b.userId) || a.sessionId.localeCompare(b.sessionId));
    }
    function pruneExpiredJourneys() {
        const now = getDatabase().clock.now().getTime();
        const expired = [...journeys.values()]
            .filter((record) => Date.parse(record.expiresAt) <= now)
            .sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt) || a.sessionId.localeCompare(b.sessionId));
        for (const record of expired) {
            if (journeys.get(record.sessionId) !== record)
                continue;
            journeys.delete(record.sessionId);
            broadcastJourneyEvent({ type: "removed", state: record });
        }
        return expired.length;
    }
    function scheduleJourneyExpiry() {
        const database = getDatabase();
        if (journeyExpiryTimer !== null)
            database.clock.clearTimer(journeyExpiryTimer);
        journeyExpiryTimer = null;
        let earliest = Infinity;
        for (const record of journeys.values())
            earliest = Math.min(earliest, Date.parse(record.expiresAt));
        if (!Number.isFinite(earliest))
            return;
        journeyExpiryTimer = database.clock.setTimer(() => {
            journeyExpiryTimer = null;
            pruneExpiredJourneys();
            scheduleJourneyExpiry();
        }, Math.max(0, earliest - database.clock.now().getTime()));
    }
    function broadcastJourneyEvent(event) {
        for (const recipient of clients) {
            for (const subscriptionId of recipient.journeySubscriptions) {
                sendJson(recipient, { id: subscriptionId, type: "journey.event", data: event, error: null });
            }
        }
    }
    function validateConnectionToken(token) {
        if (!token) {
            return false;
        }
        const expiresAt = connectionTokens.get(token);
        if (!expiresAt || expiresAt <= Date.now()) {
            connectionTokens.delete(token);
            return false;
        }
        return true;
    }
    function createPendingWebSocketSession() {
        return {
            token: null,
            auth: {
                userId: null,
                displayName: "Anonymous",
                email: null,
                picture: null,
                isAuthenticated: false,
                isGuest: true,
                provider: "anonymous",
            },
        };
    }
    function authSessionRecipients(target) {
        if (target === "all") {
            return [...clients];
        }
        if (target === "current") {
            return [...clients].slice(-1);
        }
        return [...clients].filter((client) => client.id === target);
    }
    function summarizeAuthForClientList(auth) {
        return {
            userId: auth?.userId ?? null,
            displayName: auth?.displayName ?? null,
            email: auth?.email ?? null,
            picture: auth?.picture ?? null,
            isAuthenticated: Boolean(auth?.isAuthenticated),
            isGuest: auth?.isGuest ?? true,
            provider: auth?.provider ?? "anonymous",
        };
    }
    function enqueueClientMessage(client, rawMessage) {
        client.messageQueue = client.messageQueue
            .then(() => handleClientMessage(client, rawMessage))
            .catch((error) => {
            sendUnhandledMessageError(client, rawMessage, error);
        });
    }
    function sendUnhandledMessageError(client, rawMessage, error, eventId) {
        let id = null;
        try {
            id = JSON.parse(rawMessage)?.id ?? null;
        }
        catch {
            id = null;
        }
        sendJson(client, {
            id,
            type: "error",
            error: {
                ...(eventId ? { eventId } : {}),
                message: error?.message || "WebSocket message failed.",
                hint: error?.hint ?? "Retry the request. If this keeps happening, restart the Sporades session.",
            },
        });
    }
    async function handleClientMessage(client, rawMessage) {
        let message;
        try {
            message = JSON.parse(rawMessage);
        }
        catch {
            sendJson(client, {
                id: null,
                type: "error",
                error: {
                    message: "Invalid WebSocket message.",
                    hint: "Send a JSON object with a supported Sporades message type.",
                },
            });
            return;
        }
        if (trustedRefresh && message.type === trustedRefresh.subscribeType) {
            const requestId = typeof message.id === "string" && message.id.length <= 128 ? message.id : null;
            await trustedRefresh.subscribe(client.id, requestId, (outgoing) => sendJsonWithCompletion(client, outgoing));
            return;
        }
        if (trustedRefresh && message.type === trustedRefresh.receivedType) {
            if (Number.isSafeInteger(message.sequence) && message.sequence >= 1)
                trustedRefresh.received(client.id, message.sequence);
            return;
        }
        const database = getDatabase();
        const messageSessionToken = typeof message.sessionToken === "string" && message.sessionToken.length > 0 ? message.sessionToken : client.session.token;
        const previousAuth = client.session.auth;
        const resolvedSession = await resolveAnonymousSession(database, messageSessionToken ?? null);
        if (previousAuth.userId && (previousAuth.userId !== resolvedSession.auth.userId ||
            previousAuth.provider !== resolvedSession.auth.provider ||
            Boolean(previousAuth.isAuthenticated) !== Boolean(resolvedSession.auth.isAuthenticated)))
            retireJourney(client);
        client.session = { ...resolvedSession, clientAddress: client.clientAddress };
        if (message.type === "auth.get") {
            await sendAuthResult(client, message.id ?? null);
            return;
        }
        if (["accessKeys.list", "accessKeys.issue", "accessKeys.rotate", "accessKeys.revoke", "accessKeys.delete"].includes(message.type)) {
            const result = await runClientAccessKeyOperation(database, client.session.auth, message, client.session.token);
            sendJson(client, {
                id: message.id ?? null,
                type: result.error ? "error" : `${message.type}.result`,
                data: result.data,
                error: result.error,
            });
            return;
        }
        if (message.type === "auth.signOut") {
            const result = await signOutSession(database, client);
            if (result.ok)
                retireJourney(client);
            sendJson(client, {
                id: message.id ?? null,
                type: result.ok ? "auth.signOut.result" : "error",
                data: result.ok ? { ok: true } : null,
                error: result.error ?? null,
            });
            return;
        }
        if (message.type === "auth.setPassword") {
            const ownerUserId = client.session.auth.userId;
            const result = await setOwnEmailPassword(database, client.session, message.email ?? "", message.currentPassword ?? "", message.newPassword ?? "");
            // The committed transition deleted the initiating and sibling Sessions.
            // Replace every live connection of the account with a fresh Anonymous
            // session before the result is sent, so no connection keeps using the
            // revoked blob as cached authority.
            if (result.ok)
                await retireRevokedHumanSessions(database, [ownerUserId]);
            sendJson(client, {
                id: message.id ?? null,
                type: result.ok ? "auth.setPassword.result" : "error",
                data: result.ok ? { ok: true } : null,
                error: result.error ?? null,
            });
            return;
        }
        // The browser sends intent and relays an opaque Reset code. Runtime auth
        // internals, and the code's stored form, never leave the server.
        if (message.type === "auth.sendPasswordResetLink") {
            const result = await sendEmailPasswordResetLink(database, client.session, message.email ?? "");
            // Undeliverable mail is a Capsule misconfiguration, not something the
            // browser can act on, and reporting it would leak Capsule configuration
            // state to an unauthenticated caller. Tell the operator, not the client.
            const misconfigured = result.error?.code === "MAIL_NOT_CONFIGURED";
            if (misconfigured) {
                database.log?.emit?.({
                    category: "platform",
                    event: "auth.password_reset.undeliverable",
                    level: "error",
                    message: result.error.message,
                    data: { code: result.error.code, hint: result.error.hint },
                });
            }
            const ok = result.ok || misconfigured;
            sendJson(client, {
                id: message.id ?? null,
                type: ok ? "auth.sendPasswordResetLink.result" : "error",
                data: ok ? { ok: true } : null,
                error: ok ? null : result.error ?? null,
            });
            return;
        }
        if (message.type === "auth.verifyPasswordResetCode") {
            const result = await verifyPasswordResetCode(database, client.session, message.code ?? "");
            sendJson(client, {
                id: message.id ?? null,
                type: result.ok ? "auth.verifyPasswordResetCode.result" : "error",
                data: result.ok ? { email: result.email } : null,
                error: result.error ?? null,
            });
            return;
        }
        // Completing a reset deliberately does not mint a Session: mailbox access
        // alone must not be enough without demonstrating the new credential.
        if (message.type === "auth.confirmPasswordReset") {
            const result = await confirmPasswordReset(database, client.session, message.code ?? "", message.newPassword ?? "");
            sendJson(client, {
                id: message.id ?? null,
                type: result.ok ? "auth.confirmPasswordReset.result" : "error",
                data: result.ok ? { ok: true } : null,
                error: result.error ?? null,
            });
            return;
        }
        if (message.type === "auth.signUp") {
            const result = await signUpWithEmail(database, client.session, message.provider, message.credentials ?? {}, message.registration?.admission);
            if (result.ok) {
                retireJourney(client);
                client.session = {
                    token: result.sessionToken,
                    auth: result.auth,
                };
            }
            sendJson(client, {
                id: message.id ?? null,
                type: result.ok ? "auth.signUp.result" : "error",
                data: result.ok ? { ok: true, sessionToken: result.sessionToken, auth: result.auth } : null,
                error: result.error ?? null,
            });
            return;
        }
        if (message.type === "auth.reauthenticate") {
            const purpose = message.purpose;
            const policy = database.reauthenticationPolicy?.[purpose];
            const normalized = normalizeEmailCredentials(message.credentials ?? {});
            let ok = false;
            let expiresAt = null;
            const authorized = Boolean(policy && client.session.auth?.isAuthenticated && !client.session.auth?.isGuest);
            const emailProviderEnabled = database.authConfig.providers.email?.enabled === true;
            if (authorized && message.provider === "email" && emailProviderEnabled && normalized.ok && typeof normalized.password === "string") {
                const reauthenticationThrottleKeys = [
                    `email:${createHash("sha256").update(normalized.email).digest("base64url")}`,
                    `session:${createHash("sha256").update(client.session.token).digest("base64url")}`,
                ];
                const throttleNow = database.clock.now();
                let reserved = false;
                try {
                    reserved = await database.adapter.withTransaction((tx) => tx.reserveEmailReauthenticationAttempt({ keys: reauthenticationThrottleKeys, now: throttleNow.toISOString(), resetAt: new Date(throttleNow.getTime() + EMAIL_SIGN_IN_THROTTLE_WINDOW_MS).toISOString(), limit: EMAIL_SIGN_IN_FAILURE_LIMIT, maxEntries: EMAIL_SIGN_IN_THROTTLE_MAX_ENTRIES }));
                }
                catch {
                    try {
                        await database.log?.emit?.({ category: "platform", event: "auth.reauthentication.throttle_failed", level: "error", message: "Reauthentication attempt reservation failed.", data: { provider: "email", purpose } });
                    }
                    catch { }
                }
                if (reserved) {
                    const now = database.clock.now();
                    expiresAt = new Date(now.getTime() + policy.maxAgeSeconds * 1000).toISOString();
                    try {
                        await database.adapter.withTransaction(async (tx) => {
                            const current = await tx.readAuthSessionWithUser(client.session.token);
                            const credential = await tx.findEmailCredentialWithUser(normalized.email);
                            if (!current || current.token !== client.session.token || current.userId !== client.session.auth.userId || !current.isAuthenticated || current.isGuest || Date.parse(current.expiresAt) <= now.getTime() || credential?.userId !== current.userId || !verifyEmailPassword(normalized.password, credential.passwordSalt, credential.passwordHash))
                                return;
                            const currentAuth = { userId: current.userId, displayName: current.displayName, email: current.email, picture: current.picture, isAuthenticated: Boolean(current.isAuthenticated), isGuest: Boolean(current.isGuest), provider: current.provider };
                            if (!await tx.claimEmailCredentialVersion(normalized.email, credential.passwordHash, credential.passwordSalt))
                                return;
                            if (!await database.authorizeReauthentication(tx, currentAuth, purpose))
                                return;
                            await tx.replaceReauthenticationProof({ id: randomUUID(), userId: current.userId, sessionToken: current.token, purpose, createdAt: now.toISOString(), expiresAt });
                            ok = true;
                            await tx.clearEmailReauthenticationAttempts(reauthenticationThrottleKeys);
                        });
                    }
                    catch {
                        try {
                            await database.log?.emit?.({ category: "platform", event: "auth.reauthentication.authorization_failed", level: "error", message: "Reauthentication authorization policy failed.", data: { provider: "email", purpose } });
                        }
                        catch { }
                        ok = false;
                    }
                }
            }
            if (!ok && authorized && message.provider !== "email" && oauthProviderAdapter(database, message.provider)?.enabled) {
                const started = await beginOAuthSignIn(database, client.session, message.provider, { origin: client.origin, returnTo: message.returnTo, reauthentication: { purpose, userId: client.session.auth.userId } });
                if (started.ok) {
                    sendJson(client, { id: message.id ?? null, type: "auth.redirect", data: { url: started.url }, error: null });
                    return;
                }
            }
            sendJson(client, { id: message.id ?? null, type: ok ? "auth.reauthenticate.result" : "error", data: ok ? { ok: true, purpose, expiresAt } : null, error: ok ? null : { code: "REAUTHENTICATION_FAILED", message: "Reauthentication failed.", hint: "Verify the current linked identity and retry." } });
            return;
        }
        if (message.type === "auth.signIn" || message.type === "auth.signInWithGoogle") {
            const provider = message.type === "auth.signInWithGoogle" ? "google" : message.provider;
            if (provider === "email") {
                const result = await signInWithEmail(database, client.session, message.credentials ?? {});
                if (result.ok) {
                    retireJourney(client);
                    client.session = {
                        token: result.sessionToken,
                        auth: result.auth,
                    };
                }
                sendJson(client, {
                    id: message.id ?? null,
                    type: result.ok ? "auth.signIn.result" : "error",
                    data: result.ok ? { ok: true, sessionToken: result.sessionToken, auth: result.auth } : null,
                    error: result.error ?? null,
                });
                return;
            }
            const providerAdapter = oauthProviderAdapter(database, provider);
            if (!providerAdapter?.enabled) {
                sendJson(client, {
                    id: message.id ?? null,
                    type: "error",
                    error: {
                        message: `Unsupported auth provider: ${provider ?? ""}`.trim(),
                        hint: "Use auth.signIn with a configured OAuth provider.",
                    },
                });
                return;
            }
            const result = await beginOAuthSignIn(database, client.session, provider, {
                origin: client.origin,
                returnTo: message.returnTo,
                registration: message.registration,
            });
            if (!result.ok) {
                sendJson(client, {
                    id: message.id ?? null,
                    type: "error",
                    error: result.error,
                });
                return;
            }
            sendJson(client, {
                id: message.id ?? null,
                type: "auth.redirect",
                data: { url: result.url },
                error: null,
            });
            return;
        }
        if (message.type === "query.subscribe") {
            const queryName = message.query ?? message.name;
            const operation = startOperation(client, "query", queryName, message.traceparent);
            const validId = (typeof message.id === "string" && message.id.length > 0) || (typeof message.id === "number" && Number.isFinite(message.id));
            if (!validId || typeof queryName !== "string" || queryName.length === 0) {
                sendJson(client, {
                    id: message.id ?? null,
                    type: "error",
                    data: null,
                    error: {
                        message: "Invalid query subscribe request.",
                        hint: "Use a string or numeric subscription ID and a non-empty query name.",
                    },
                });
                operation.end("error");
                return;
            }
            let args;
            try {
                args = normalizeQueryArguments(message.args ?? []);
            }
            catch {
                sendJson(client, {
                    id: message.id,
                    type: "query.result",
                    query: queryName,
                    data: null,
                    error: invalidQueryArgumentsError(),
                });
                operation.end("error");
                return;
            }
            if (!message.query && args.length > 0) {
                sendJson(client, {
                    id: message.id,
                    type: "query.result",
                    query: queryName,
                    data: null,
                    error: invalidQueryArgumentsError(),
                });
                operation.end("error");
                return;
            }
            const subscription = { id: message.id, name: queryName, args, style: message.query ? "direct" : "rows", generation: 0 };
            const previous = client.subscriptions.get(message.id);
            if (previous)
                cancelQueryRefresh(previous);
            client.subscriptions.set(message.id, subscription);
            database.__notifyJobStateQueries = refreshQueries;
            void runSubscriptionQueries(client, subscription, (error, eventId) => sendUnhandledMessageError(client, rawMessage, error, eventId), operation);
            return;
        }
        if (message.type === "query.unsubscribe") {
            const subscriptionId = message.subscriptionId;
            const validId = (typeof subscriptionId === "string" && subscriptionId.length > 0)
                || (typeof subscriptionId === "number" && Number.isFinite(subscriptionId));
            if (!validId) {
                sendJson(client, {
                    id: message.id ?? null,
                    type: "error",
                    data: null,
                    error: {
                        message: "Invalid query unsubscribe request.",
                        hint: "Use the string or numeric subscription ID returned by query.subscribe.",
                    },
                });
                return;
            }
            const subscription = client.subscriptions.get(subscriptionId);
            if (subscription)
                cancelQueryRefresh(subscription);
            const removed = client.subscriptions.delete(subscriptionId);
            sendJson(client, {
                id: message.id ?? null,
                type: "query.unsubscribe.result",
                data: { removed },
                error: null,
            });
            return;
        }
        if (message.type === "preferences.get") {
            const result = await readCurrentUserPreferences(database, client.session.auth);
            sendJson(client, {
                id: message.id ?? null,
                type: "preferences.result",
                data: result.data,
                error: result.error,
            });
            return;
        }
        if (message.type === "teams.list") {
            try {
                const data = await listCurrentUserTeams(database, client.session.auth);
                sendJson(client, { id: message.id ?? null, type: "teams.list.result", data, error: null });
            }
            catch (error) {
                if (error?.sporadesAuthDenialLogData)
                    emitAuthDeniedLog(database, { data: error.sporadesAuthDenialLogData });
                sendJson(client, {
                    id: message.id ?? null,
                    type: "error",
                    data: null,
                    error: {
                        ...(error?.code ? { code: error.code } : {}),
                        message: error?.message ?? "Could not list Teams.",
                        hint: error?.hint ?? "Sign in and retry the request.",
                    },
                });
            }
            return;
        }
        if (message.type === "teamBilling.get") {
            try {
                const data = await readCurrentUserTeamBilling(database, client.session.auth, message.teamId);
                sendJson(client, { id: message.id ?? null, type: "teamBilling.get.result", data, error: null });
            }
            catch (error) {
                sendJson(client, {
                    id: message.id ?? null,
                    type: "error",
                    data: null,
                    error: {
                        code: "TEAM_BILLING_DENIED",
                        message: "Team Billing is unavailable.",
                        hint: "Sign in as the current policy-approved billing administrator for this Team and retry.",
                    },
                });
            }
            return;
        }
        if (message.type === "teamBilling.startCheckout") {
            try {
                const input = message.input;
                const data = await startTeamBillingCheckout(database, client.session.auth, input?.teamId, input?.requestId, input?.productKey, input?.interval, input?.currency);
                sendJson(client, { id: message.id ?? null, type: "teamBilling.startCheckout.result", data, error: null });
            }
            catch (error) {
                sendJson(client, {
                    id: message.id ?? null,
                    type: "error",
                    data: null,
                    error: {
                        code: ["TEAM_BILLING_REQUEST_CONFLICT", "TEAM_BILLING_CHECKOUT_ACTIVE", "TEAM_BILLING_CHECKOUT_UNAVAILABLE", "TEAM_BILLING_SUBSCRIPTION_EXISTS", "TEAM_BILLING_CURRENCY_MISMATCH"].includes(error?.code)
                            ? error.code : "TEAM_BILLING_DENIED",
                        message: error?.code === "TEAM_BILLING_CURRENCY_MISMATCH" ? "The target Price does not support the existing billing currency."
                            : error?.code === "TEAM_BILLING_REQUEST_CONFLICT"
                                ? "Team Checkout request conflicts with existing work."
                                : error?.code === "TEAM_BILLING_CHECKOUT_ACTIVE" ? "A Team Checkout is already active." : error?.code === "TEAM_BILLING_SUBSCRIPTION_EXISTS" ? "The Team already has a subscription." : "Team Checkout is unavailable.",
                        hint: error?.code === "TEAM_BILLING_CURRENCY_MISMATCH" ? "Choose a Price supporting the existing subscription currency."
                            : error?.code === "TEAM_BILLING_REQUEST_CONFLICT"
                                ? "Use a new request identifier for a different product, interval, or currency."
                                : error?.code === "TEAM_BILLING_CHECKOUT_ACTIVE"
                                    ? "Finish, abandon, or allow the current Team Checkout to expire before starting another."
                                    : "Sign in as the current policy-approved billing administrator and retry.",
                    },
                });
            }
            return;
        }
        if (message.type === "teamBilling.openPortal") {
            try {
                const input = message.input;
                const data = await startTeamBillingPortal(database, client.session.auth, input?.teamId, input?.requestId);
                sendJson(client, { id: message.id ?? null, type: "teamBilling.openPortal.result", data, error: null });
            }
            catch (error) {
                sendJson(client, {
                    id: message.id ?? null,
                    type: "error",
                    data: null,
                    error: {
                        code: ["TEAM_BILLING_REQUEST_CONFLICT", "TEAM_BILLING_CHECKOUT_ACTIVE", "TEAM_BILLING_CHECKOUT_UNAVAILABLE"].includes(error?.code)
                            ? error.code : "TEAM_BILLING_DENIED",
                        message: error?.code === "TEAM_BILLING_REQUEST_CONFLICT" ? "Team billing request conflicts with existing work."
                            : error?.code === "TEAM_BILLING_CHECKOUT_ACTIVE" ? "A Team billing session is already active." : "Team Customer Portal is unavailable.",
                        hint: error?.code === "TEAM_BILLING_REQUEST_CONFLICT" ? "Use a new request identifier."
                            : error?.code === "TEAM_BILLING_CHECKOUT_ACTIVE" ? "Finish or allow the current session to expire before starting another."
                                : "Sign in as the current policy-approved billing administrator and retry.",
                    },
                });
            }
            return;
        }
        if (message.type === "teamBilling.startCurrencyHandover") {
            try {
                const data = await startTeamBillingCurrencyHandover(database, client.session.auth, message.input);
                sendJson(client, { id: message.id ?? null, type: "teamBilling.startCurrencyHandover.result", data, error: null });
            }
            catch (error) {
                const code = ["TEAM_BILLING_REQUEST_CONFLICT", "TEAM_BILLING_CURRENCY_HANDOVER_ACTIVE", "TEAM_BILLING_PROVIDER_STATE_AMBIGUOUS"].includes(error?.code) ? error.code : "TEAM_BILLING_DENIED";
                sendJson(client, { id: message.id ?? null, type: "error", data: null, error: { code, message: "Team currency handover is unavailable.", hint: "Retry as the current policy-approved Team billing administrator." } });
            }
            return;
        }
        if (["teamBilling.requestPlanTransition", "teamBilling.previewPlanTransition"].includes(message.type)) {
            try {
                const input = message.input;
                const data = message.type === "teamBilling.previewPlanTransition"
                    ? await previewTeamBillingPlanTransition(database, client.session.auth, input)
                    : await requestTeamBillingPlanTransition(database, client.session.auth, input?.teamId, input?.requestId, input?.productKey, input?.interval, input?.resume, input?.currency, input?.quoteId);
                sendJson(client, { id: message.id ?? null, type: `${message.type}.result`, data, error: null });
            }
            catch (error) {
                const code = ["TEAM_BILLING_QUOTE_INVALID", "TEAM_BILLING_REQUEST_CONFLICT", "TEAM_BILLING_MANAGED_TRANSITION_NOT_REQUIRED", "TEAM_BILLING_PROVIDER_STATE_AMBIGUOUS",
                    "TEAM_BILLING_SUBSCRIPTION_CANCELLING", "TEAM_BILLING_SUBSCRIPTION_PAST_DUE", "TEAM_BILLING_UNKNOWN_SCHEDULE", "TEAM_BILLING_CURRENCY_MISMATCH"].includes(error?.code)
                    ? error.code : "TEAM_BILLING_DENIED";
                sendJson(client, {
                    id: message.id ?? null,
                    type: "error",
                    data: null,
                    error: {
                        code,
                        message: code === "TEAM_BILLING_CURRENCY_MISMATCH" ? "The target Price does not support the subscription currency."
                            : code === "TEAM_BILLING_REQUEST_CONFLICT" ? "Team Plan request conflicts with existing work."
                                : code === "TEAM_BILLING_MANAGED_TRANSITION_NOT_REQUIRED" ? "This Plan switch belongs in the configured Customer Portal."
                                    : code === "TEAM_BILLING_PROVIDER_STATE_AMBIGUOUS" ? "Team billing state requires attention." : "Team Plan change is unavailable.",
                        hint: code === "TEAM_BILLING_CURRENCY_MISMATCH" ? "Choose a Price supporting the existing subscription currency."
                            : code === "TEAM_BILLING_MANAGED_TRANSITION_NOT_REQUIRED" ? "Open the configured Customer Portal for a compatible quantity-policy switch."
                                : "Sign in as the current policy-approved billing administrator and retry with a new request identifier.",
                    },
                });
            }
            return;
        }
        if (message.type === "teamBilling.cancelScheduledPlanTransition") {
            try {
                const input = message.input;
                const data = await cancelScheduledTeamBillingPlanTransition(database, client.session.auth, input?.teamId, input?.requestId);
                sendJson(client, { id: message.id ?? null, type: "teamBilling.cancelScheduledPlanTransition.result", data, error: null });
            }
            catch (error) {
                const code = ["TEAM_BILLING_REQUEST_CONFLICT", "TEAM_BILLING_PROVIDER_STATE_AMBIGUOUS", "TEAM_BILLING_UNKNOWN_SCHEDULE"].includes(error?.code)
                    ? error.code : "TEAM_BILLING_DENIED";
                sendJson(client, {
                    id: message.id ?? null,
                    type: "error",
                    data: null,
                    error: {
                        code,
                        message: "Team Billing scheduled plan change is unavailable.",
                        hint: code === "TEAM_BILLING_REQUEST_CONFLICT" ? "A plan change is not currently scheduled for this Team."
                            : "Sign in as the current policy-approved Team billing administrator and retry with a new request identifier.",
                    },
                });
            }
            return;
        }
        if (message.type === "teamBilling.prepareErasure") {
            try {
                const input = message.input;
                const data = await prepareTeamBillingErasure(database, client.session.auth, input?.teamId, input?.requestId);
                sendJson(client, { id: message.id ?? null, type: "teamBilling.prepareErasure.result", data, error: null });
            }
            catch (error) {
                sendJson(client, {
                    id: message.id ?? null,
                    type: "error",
                    data: null,
                    error: {
                        code: error?.code === "TEAM_BILLING_REQUEST_CONFLICT" ? error.code : "TEAM_BILLING_ERASURE_UNAVAILABLE",
                        message: "Team billing erasure is unavailable.",
                        hint: "Sign in as the current policy-approved Team administrator and retry.",
                    },
                });
            }
            return;
        }
        if (message.type === "teams.create") {
            try {
                const teamContext = { credential: { kind: "session" }, signal: client.teamOperationSignal };
                bindAccessKeyOwnerSession(teamContext, client.session.token);
                const data = await createAdditionalTeam(database, client.session.auth, message.name, teamContext);
                sendJson(client, { id: message.id ?? null, type: "teams.create.result", data, error: null });
            }
            catch (error) {
                if (error?.sporadesAuthDenialLogData)
                    emitAuthDeniedLog(database, { data: error.sporadesAuthDenialLogData });
                sendJson(client, {
                    id: message.id ?? null,
                    type: "error",
                    data: null,
                    error: {
                        ...(error?.code ? { code: error.code } : {}),
                        message: error?.message ?? "Could not create Team.",
                        hint: error?.hint ?? "Sign in and retry the request.",
                    },
                });
            }
            return;
        }
        if (message.type === "teams.rename") {
            try {
                const data = await renameCurrentUserTeam(database, client.session.auth, message.teamId, message.name);
                sendJson(client, { id: message.id ?? null, type: "teams.rename.result", data, error: null });
            }
            catch (error) {
                if (error?.sporadesAuthDenialLogData)
                    emitAuthDeniedLog(database, { data: error.sporadesAuthDenialLogData });
                sendJson(client, {
                    id: message.id ?? null,
                    type: "error",
                    data: null,
                    error: {
                        ...(error?.code ? { code: error.code } : {}),
                        message: error?.message ?? "Could not rename Team.",
                        hint: error?.hint ?? "Sign in and retry the request.",
                    },
                });
            }
            return;
        }
        if (message.type === "teams.listMembers") {
            try {
                const data = await listTeamMembers(database, client.session.auth, message.teamId, { cursor: message.cursor, limit: message.limit });
                sendJson(client, { id: message.id ?? null, type: "teams.listMembers.result", data, error: null });
            }
            catch (error) {
                if (error?.sporadesAuthDenialLogData)
                    emitAuthDeniedLog(database, { data: error.sporadesAuthDenialLogData });
                sendJson(client, {
                    id: message.id ?? null,
                    type: "error",
                    data: null,
                    error: {
                        ...(error?.code ? { code: error.code } : {}),
                        message: error?.message ?? "Could not list Team members.",
                        hint: error?.hint ?? "Sign in with a Team administrator account and retry.",
                    },
                });
            }
            return;
        }
        if (message.type === "teams.countMembers") {
            try {
                const data = await countTeamMembers(database, client.session.auth, message.teamId);
                sendJson(client, { id: message.id ?? null, type: "teams.countMembers.result", data, error: null });
            }
            catch (error) {
                if (error?.sporadesAuthDenialLogData)
                    emitAuthDeniedLog(database, { data: error.sporadesAuthDenialLogData });
                sendJson(client, {
                    id: message.id ?? null,
                    type: "error",
                    data: null,
                    error: {
                        ...(error?.code ? { code: error.code } : {}),
                        message: error?.message ?? "Could not read this Team's member count.",
                        hint: error?.hint ?? "Sign in as a current Team member and retry.",
                    },
                });
            }
            return;
        }
        if (message.type === "teams.updateApplicationRoles") {
            try {
                const data = await updateTeamMemberApplicationRoles(database, client.session.auth, message.teamId, message.userId, { add: message.add, remove: message.remove });
                sendJson(client, { id: message.id ?? null, type: "teams.updateApplicationRoles.result", data, error: null });
            }
            catch (error) {
                sendJson(client, { id: message.id ?? null, type: "error", data: null, error: { ...(error?.code ? { code: error.code } : {}), message: error?.message ?? "Could not update Team application roles.", hint: error?.hint ?? "Sign in with a Team administrator account and retry." } });
            }
            return;
        }
        if (message.type === "teams.createJoinLink") {
            try {
                const data = await createTeamJoinLink(database, client.session.auth, message.teamId, message.email, { ttlSeconds: message.ttlSeconds });
                sendJson(client, { id: message.id ?? null, type: "teams.createJoinLink.result", data, error: null });
            }
            catch (error) {
                sendJson(client, { id: message.id ?? null, type: "error", data: null, error: { ...(error?.code ? { code: error.code } : {}), message: error?.message ?? "Could not create Join link.", hint: error?.hint ?? "Sign in with a Team administrator account and retry." } });
            }
            return;
        }
        if (message.type === "teams.listJoinLinks") {
            try {
                const data = await listTeamJoinLinks(database, client.session.auth, message.teamId);
                sendJson(client, { id: message.id ?? null, type: "teams.listJoinLinks.result", data, error: null });
            }
            catch (error) {
                sendJson(client, { id: message.id ?? null, type: "error", data: null, error: { ...(error?.code ? { code: error.code } : {}), message: error?.message ?? "Could not list Join links.", hint: error?.hint ?? "Sign in with a Team administrator account and retry." } });
            }
            return;
        }
        if (message.type === "teams.revokeJoinLink") {
            try {
                const data = await revokeTeamJoinLink(database, client.session.auth, message.teamId, message.joinLinkId);
                sendJson(client, { id: message.id ?? null, type: "teams.revokeJoinLink.result", data, error: null });
            }
            catch (error) {
                sendJson(client, { id: message.id ?? null, type: "error", data: null, error: { ...(error?.code ? { code: error.code } : {}), message: error?.message ?? "Could not revoke Join link.", hint: error?.hint ?? "Sign in with a Team administrator account and retry." } });
            }
            return;
        }
        if (message.type === "teams.inspectJoinLink") {
            const data = await inspectTeamJoinLink(database, message.code);
            sendJson(client, { id: message.id ?? null, type: "teams.inspectJoinLink.result", data, error: null });
            return;
        }
        if (message.type === "teams.validateJoinLink") {
            const data = await validateTeamJoinLink(database, client.session.auth, message.code);
            sendJson(client, { id: message.id ?? null, type: "teams.validateJoinLink.result", data, error: null });
            return;
        }
        if (message.type === "teams.join") {
            try {
                const data = await joinCurrentUserTeam(database, client.session.auth, message.code);
                sendJson(client, { id: message.id ?? null, type: "teams.join.result", data, error: null });
            }
            catch (error) {
                sendJson(client, { id: message.id ?? null, type: "error", data: null, error: { ...(error?.code ? { code: error.code } : {}), message: error?.message ?? "Could not join this Team.", hint: error?.hint ?? "Use a current Join link for this linked account." } });
            }
            return;
        }
        if (message.type === "teams.promote" || message.type === "teams.demote" || message.type === "teams.removeMember" || message.type === "teams.leave" || message.type === "teams.delete") {
            try {
                const teamContext = { credential: { kind: "session" }, signal: client.teamOperationSignal };
                bindAccessKeyOwnerSession(teamContext, client.session.token);
                const data = message.type === "teams.promote"
                    ? await promoteTeamMember(database, client.session.auth, message.teamId, message.userId)
                    : message.type === "teams.demote"
                        ? await demoteTeamMember(database, client.session.auth, message.teamId, message.userId, teamContext)
                        : message.type === "teams.removeMember"
                            ? await removeTeamMember(database, client.session.auth, message.teamId, message.userId, teamContext)
                            : message.type === "teams.leave"
                                ? await leaveCurrentUserTeam(database, client.session.auth, message.teamId, teamContext)
                                : await deleteCurrentUserTeam(database, client.session.auth, message.teamId, teamContext);
                sendJson(client, { id: message.id ?? null, type: `${message.type}.result`, data, error: null });
            }
            catch (error) {
                sendJson(client, { id: message.id ?? null, type: "error", data: null, error: { ...(error?.code ? { code: error.code } : {}), message: error?.message ?? "Could not update Team membership.", hint: error?.hint ?? "Sign in with a Team administrator account and retry." } });
            }
            return;
        }
        if (message.type === "journey.enable") {
            const policy = database.journeyPolicy;
            if (!policy) {
                sendJson(client, journeyError(message.id));
                return;
            }
            if (!client.journey) {
                const requested = message.options?.capture;
                const capture = {};
                for (const key of ["navigation", "focus", "interactions"])
                    capture[key] = policy.capture[key] && requested?.[key] !== false;
                client.journey = { sessionId: null, sessionIds: new Set(), lastActivityAt: null, userId: client.session.auth.userId, capture };
            }
            sendJson(client, { id: message.id ?? null, type: "journey.enable.result", data: { enabled: true, userId: client.journey.userId, capture: client.journey.capture }, error: null });
            return;
        }
        if (message.type === "journey.set") {
            if (!database.journeyPolicy) {
                sendJson(client, journeyError(message.id));
                return;
            }
            if (!client.journey) {
                sendJson(client, journeyError(message.id, "JOURNEY_NOT_ENABLED", "Journey publication is not enabled for this page.", "Call journey.enable() before journey.set()."));
                return;
            }
            if (client.journey.userId !== client.session.auth.userId) {
                retireJourney(client);
                sendJson(client, journeyError(message.id, "JOURNEY_IDENTITY_CHANGED", "Journey session identity changed.", "Call journey.enable() again for the current authenticated user."));
                return;
            }
            try {
                const state = normalizeJourneyState(message.state, database.journeyPolicy.ttlSeconds);
                pruneExpiredJourneys();
                const nowDate = database.clock.now();
                const inactivityMs = database.journeySessionInactivityMinutes * 60_000;
                if (!client.journey.sessionId || (client.journey.lastActivityAt !== null && nowDate.getTime() - client.journey.lastActivityAt >= inactivityMs)) {
                    client.journey.sessionId = randomBytes(24).toString("base64url");
                    client.journey.sessionIds.add(client.journey.sessionId);
                }
                const previous = journeys.get(client.journey.sessionId);
                if (!previous) {
                    const userCount = [...journeys.values()].filter((record) => record.userId === client.session.auth.userId).length;
                    if (userCount >= 32)
                        throw { code: "JOURNEY_USER_CAPACITY", message: "Journey user capacity reached.", hint: "Wait for an existing Journey state to expire or disable one before publishing another." };
                    if (journeys.size >= 1000)
                        throw { code: "JOURNEY_CAPSULE_CAPACITY", message: "Journey Capsule capacity reached.", hint: "Wait for an existing Journey state to expire or be disabled before publishing another." };
                }
                const now = nowDate.toISOString();
                const record = { sessionId: client.journey.sessionId, userId: client.session.auth.userId, status: state.status, metadata: state.metadata ?? null, updatedAt: now, expiresAt: new Date(nowDate.getTime() + state.ttlSeconds * 1000).toISOString() };
                journeys.set(record.sessionId, record);
                client.journey.lastActivityAt = nowDate.getTime();
                scheduleJourneyExpiry();
                sendJson(client, { id: message.id ?? null, type: "journey.set.result", data: { journey: record }, error: null });
                broadcastJourneyEvent({ type: previous ? "updated" : "added", state: record });
            }
            catch (error) {
                sendJson(client, { id: message.id ?? null, type: "error", data: null, error });
            }
            return;
        }
        if (message.type === "journey.list") {
            if (!database.journeyPolicy) {
                sendJson(client, journeyError(message.id));
                return;
            }
            sendJson(client, { id: message.id ?? null, type: "journey.list.result", data: { journeys: activeJourneys() }, error: null });
            return;
        }
        if (message.type === "journey.subscribe") {
            if (!database.journeyPolicy) {
                sendJson(client, journeyError(message.id));
                return;
            }
            const snapshot = activeJourneys();
            client.journeySubscriptions.add(message.id);
            sendJson(client, { id: message.id, type: message.resume === true ? "journey.sync" : "journey.event", data: { type: "snapshot", states: snapshot }, error: null });
            return;
        }
        if (message.type === "journey.unsubscribe") {
            client.journeySubscriptions.delete(message.subscriptionId);
            sendJson(client, { id: message.id ?? null, type: "journey.unsubscribe.result", data: { ok: true }, error: null });
            return;
        }
        if (message.type === "journey.disable") {
            journeyDisableRequests += 1;
            if (!database.journeyPolicy) {
                sendJson(client, journeyError(message.id));
                return;
            }
            const removed = client.journey ? [...client.journey.sessionIds].map((sessionId) => journeys.get(sessionId)).filter(Boolean) : [];
            if (client.journey)
                for (const sessionId of client.journey.sessionIds)
                    journeys.delete(sessionId);
            client.journey = null;
            scheduleJourneyExpiry();
            sendJson(client, { id: message.id ?? null, type: "journey.disable.result", data: { ok: true }, error: null });
            for (const state of removed)
                broadcastJourneyEvent({ type: "removed", state });
            return;
        }
        if (message.type === "preferences.update") {
            const result = await updateCurrentUserPreferences(database, client.session.auth, message.patch);
            sendJson(client, {
                id: message.id ?? null,
                type: result.ok ? "preferences.result" : "error",
                data: result.data,
                error: result.error,
            });
            if (result.ok && result.data) {
                notifyPreferencesUpdated(client, {
                    preferences: result.data.preferences,
                    changes: result.changes,
                });
            }
            return;
        }
        if (message.type === "mutation.run") {
            const mutationName = message.mutation ?? message.name;
            const operation = startOperation(client, "mutation", mutationName, message.traceparent);
            return operation.run(async () => {
                try {
                    const result = await runMutation(database, client.session.auth, mutationName, message.args ?? [], {
                        sessionToken: client.session.token,
                        clientAddress: client.clientAddress,
                        signal: client.teamOperationSignal,
                    });
                    const terminatedUserIds = revokedHumanSessionsByMutationResult.get(result);
                    if (terminatedUserIds)
                        await retireRevokedHumanSessions(database, terminatedUserIds);
                    sendJson(client, formatMutationResult(message, mutationName, result));
                    if (result.ok && mutationResultsWithWrites.has(result)) {
                        setTimeout(refreshQueries, 0);
                    }
                    operation.end(operationOutcome(result.error));
                }
                catch (error) {
                    operation.end(operationOutcome(error));
                    throw error;
                }
            });
        }
        if (message.type === "app.send") {
            const messageName = message.message ?? message.name;
            const result = await runAppMessage(database, client.session.auth, messageName, message.data, {
                sendAppMessage,
                sessionToken: client.session.token,
            });
            sendJson(client, {
                id: message.id ?? null,
                type: "app.result",
                message: messageName,
                data: result.data ?? null,
                error: result.error,
            });
            return;
        }
        if (message.type === "file.uploadUrl") {
            const result = await createPendingFileUpload(database, client.session.auth, message);
            sendJson(client, {
                id: message.id ?? null,
                type: result.ok ? "file.uploadUrl.result" : "error",
                data: result.data ?? null,
                error: result.error,
            });
            return;
        }
        if (message.type === "file.url") {
            const result = await getPrivateFileUrl(database, client.session.auth, message.fileReference ?? message.fileId);
            sendJson(client, {
                id: message.id ?? null,
                type: result.ok ? "file.url.result" : "error",
                data: result.data ?? null,
                error: result.error,
            });
            return;
        }
        if (message.type === "file.publicUrl.create") {
            const result = await createPublicFileUrl(database, client.session.auth, message.fileReference ?? message.fileId, message.options ?? {});
            sendJson(client, {
                id: message.id ?? null,
                type: result.ok ? "file.publicUrl.result" : "error",
                data: result.data ?? null,
                error: result.error,
            });
            return;
        }
        if (message.type === "file.publicUrl.revoke") {
            const result = await revokePublicFileUrl(database, client.session.auth, message.publicUrlId);
            sendJson(client, {
                id: message.id ?? null,
                type: result.ok ? "file.publicUrl.revoke.result" : "error",
                data: result.data ?? null,
                error: result.error,
            });
            return;
        }
        if (message.type === "file.delete") {
            const result = await deletePrivateFile(database, client.session.auth, message.fileReference ?? message.fileId);
            sendJson(client, {
                id: message.id ?? null,
                type: result.ok ? "file.delete.result" : "error",
                data: result.data ?? null,
                error: result.error,
            });
            return;
        }
        sendJson(client, {
            id: message.id ?? null,
            type: "error",
            error: {
                message: `Unsupported WebSocket message: ${message.type ?? ""}`.trim(),
                hint: "Use auth.get, auth.signIn, auth.signOut, query.subscribe, query.unsubscribe, mutation.run, app messages, or files.* through the Sporades client SDK.",
            },
        });
    }
    async function sendQueryResult(client, subscription, onError, operation = startOperation(client, "query", subscription.name)) {
        if (client.replacingTerminatedSession) {
            operation.end("cancelled");
            return;
        }
        queryOperations.get(subscription)?.end("cancelled");
        queryOperations.set(subscription, operation);
        return operation.run(async () => {
            const generation = (subscription.generation ?? 0) + 1;
            subscription.generation = generation;
            let eventId;
            try {
                const database = getDatabase();
                const readTables = new Set();
                const result = await trackLiveQueryReads(readTables, () => runQuery(database, client.session.auth, subscription.name, subscription.args, {
                    sessionToken: client.session.token,
                    clientAddress: client.clientAddress,
                    onDiagnostic: (id) => { eventId = id; },
                }));
                // A failed run may not have read what a successful one would, so it re-runs on every refresh.
                if (subscription.generation === generation)
                    subscription.readTables = result?.error || readTables.has(LIVE_QUERY_ANY_TABLE) ? null : readTables;
                const data = subscription.style === "direct"
                    ? (result.data ?? result.rows)
                    : { rows: result.data ?? result.rows };
                if (client.subscriptions.get(subscription.id) !== subscription || subscription.generation !== generation) {
                    operation.end("cancelled");
                    return;
                }
                sendJson(client, {
                    id: subscription.id,
                    type: "query.result",
                    query: subscription.name,
                    data,
                    error: result.error,
                });
                operation.end(operationOutcome(result.error));
            }
            catch (error) {
                operation.end(operationOutcome(error));
                if (client.subscriptions.get(subscription.id) !== subscription || subscription.generation !== generation)
                    return;
                subscription.readTables = null;
                try {
                    onError(error, eventId);
                }
                catch { /* A closed transport already owns cleanup. */ }
            }
            finally {
                if (queryOperations.get(subscription) === operation)
                    queryOperations.delete(subscription);
            }
        });
    }
    function refreshQueries() {
        dispatchedWriteGeneration = liveQueryWriteGeneration();
        const dirty = takeLiveQueryDirtyTables();
        const scoped = getDatabase()?.adapter?.[liveQueryTablesTracked] === true;
        for (const client of clients) {
            if (client.closing || client.socket.destroyed || client.replacingTerminatedSession)
                continue;
            for (const subscription of client.subscriptions.values()) {
                const running = queryRefreshes.get(subscription);
                if (running) {
                    // The in-flight run can discover new dependencies. Keep the whole
                    // window, then filter against its completed read set before rerunning.
                    running.pending = true;
                    running.unscoped ||= !scoped;
                    for (const table of dirty)
                        running.dirty.add(table);
                }
                else if (!scoped || liveQueryNeedsRefresh(subscription.readTables, dirty)) {
                    void runSubscriptionQueries(client, subscription, (error, eventId) => sendUnhandledMessageError(client, JSON.stringify({ id: subscription.id }), error, eventId));
                }
            }
        }
    }
    function cancelQueryRefresh(subscription) {
        const running = queryRefreshes.get(subscription);
        if (running) {
            running.cancelled = true;
            running.dirty.clear();
            running.pending = false;
        }
        queryRefreshes.delete(subscription);
        queryOperations.get(subscription)?.end("cancelled");
        queryOperations.delete(subscription);
    }
    async function runSubscriptionQueries(client, subscription, onError, operation) {
        const running = { pending: false, unscoped: false, dirty: new Set(), cancelled: false };
        queryRefreshes.set(subscription, running);
        try {
            do {
                running.pending = false;
                running.unscoped = false;
                running.dirty.clear();
                const generation = liveQueryWriteGeneration();
                const initialRun = operation !== undefined;
                await sendQueryResult(client, subscription, onError, operation);
                operation = undefined;
                if (running.cancelled || client.closing || client.socket.destroyed || !clients.has(client)
                    || client.subscriptions.get(subscription.id) !== subscription)
                    break;
                // Publish writes that landed mid-query to every subscription without
                // awaiting other readers. Busy readers retain their own pending window.
                // A window already dispatched by another reader must not be sent twice.
                const latestGeneration = liveQueryWriteGeneration();
                // Initial subscriptions are not completion refreshes. They still retain
                // explicitly dispatched writes, without initiating new refresh windows.
                if (!initialRun && latestGeneration !== generation && latestGeneration !== dispatchedWriteGeneration)
                    refreshQueries();
                if (!running.pending || (!running.unscoped && !liveQueryNeedsRefresh(subscription.readTables, running.dirty)))
                    break;
            } while (true);
        }
        finally {
            if (queryRefreshes.get(subscription) === running)
                queryRefreshes.delete(subscription);
        }
    }
    // A committed owner-security revocation (human identity termination per ADR-0057,
    // or a browser password change) deleted every Session of the account. Live
    // connections of the affected user still hold the revoked blob as cached
    // authority, so the runtime replaces each one with a fresh Anonymous session
    // before the triggering operation's own result is sent, and refreshes
    // subscriptions without the old actor. A connection whose replacement cannot be
    // resolved is closed rather than left on the old actor.
    async function retireRevokedHumanSessions(database, userIds) {
        const terminated = new Set(userIds);
        const affected = [...clients].filter((client) => terminated.has(client.session?.auth?.userId));
        // Fence every affected reader before the first asynchronous replacement:
        // another client's old query can settle while Anonymous sessions are made.
        for (const client of affected) {
            client.replacingTerminatedSession = true;
            for (const subscription of client.subscriptions.values()) {
                subscription.generation = (subscription.generation ?? 0) + 1;
                cancelQueryRefresh(subscription);
                // Actor changes invalidate even auth-only queries and untouched tables.
                subscription.readTables = null;
            }
        }
        for (const client of affected) {
            retireJourney(client);
            try {
                const replacement = await resolveAnonymousSession(database, null);
                client.session = { ...replacement, clientAddress: client.clientAddress };
                sendJson(client, {
                    id: null,
                    type: "auth.session.replace",
                    data: {
                        sessionToken: replacement.token,
                        auth: replacement.auth,
                        providers: authProvidersForClient(database.authConfig, client.origin),
                    },
                    error: null,
                });
            }
            catch {
                client.session = { token: null, auth: { userId: null, isAuthenticated: false, isGuest: true }, clientAddress: client.clientAddress };
                try {
                    client.socket.destroy();
                }
                catch { /* already closed */ }
            }
            finally {
                client.replacingTerminatedSession = false;
            }
        }
        // Run after the Mutation response, independently of app-table dirtiness.
        if (affected.length)
            setTimeout(refreshQueries, 0);
    }
    async function sendAuthResult(client, id) {
        const database = getDatabase();
        client.session = await resolveAnonymousSession(database, client.session.token);
        sendJson(client, {
            id,
            type: "auth.result",
            data: {
                sessionToken: client.session.token,
                auth: client.session.auth,
                providers: authProvidersForClient(database.authConfig, client.origin),
                payments: {
                    stripe: {
                        enabled: database.paymentsConfig?.stripe.enabled === true,
                        livemode: database.paymentsConfig?.stripe.enabled === true ? database.paymentsConfig.stripe.livemode : null,
                        tax: { enabled: database.paymentsConfig?.stripe.enabled === true && database.paymentsConfig.stripe.tax.enabled },
                    },
                },
            },
            error: null,
        });
    }
    async function signOutSession(database, client) {
        try {
            await database.adapter.withTransaction((tx) => tx.deleteAuthSession(client.session.token));
            client.session = await resolveAnonymousSession(database, null);
            return { ok: true };
        }
        catch (error) {
            return {
                ok: false,
                error: {
                    message: "Could not sign out.",
                    hint: "Retry sign-out. If this keeps happening, restart the Sporades dev session.",
                },
            };
        }
    }
    function sendAppMessage(senderAuth, appMessage) {
        const scope = appMessage.scope ?? { scope: "user", userId: senderAuth.userId };
        const recipients = clientsForAppMessageScope(scope, senderAuth);
        for (const recipient of recipients) {
            sendJson(recipient, {
                type: "app.message",
                message: appMessage.type,
                data: appMessage.data ?? null,
            });
        }
        return recipients.length;
    }
    function clientsForAppMessageScope(scope, senderAuth) {
        if (scope === "all" || scope?.scope === "all") {
            return [...clients];
        }
        if (scope?.scope === "users") {
            const userIds = new Set((scope.userIds ?? []).map(String));
            return [...clients].filter((candidate) => userIds.has(candidate.session.auth.userId));
        }
        const userId = scope?.userId ?? senderAuth.userId;
        return [...clients].filter((candidate) => candidate.session.auth.userId === userId);
    }
    function notifyPreferencesUpdated(sender, data) {
        for (const client of clients) {
            if (client === sender || client.session.auth.userId !== sender.session.auth.userId) {
                continue;
            }
            sendJson(client, {
                id: null,
                type: "preferences.updated",
                data,
                error: null,
            });
        }
    }
}
// Enqueues a runtime-owned Job under the reserved privileged actor. The direct
// insert joins the handler transaction, while dispatch uses that transaction's
// live context so the worker is not woken until commit. Outside a handler
// transaction, runtime-owned Jobs retain ordinary immediate scheduling.
async function enqueueRuntimeJob(database, handlerName, payload, idempotencyKey, retry = undefined, deferDispatch = false, availableAt = undefined, persistDelayed = false) {
    const queueDatabase = database.__rootDatabase ?? database;
    const jobAdapter = database.adapter;
    const now = queueDatabase.clock.now().toISOString();
    const jobAvailableAt = availableAt ?? now;
    // Checkout and Portal expiry Jobs have historically remained future queued
    // rows. Provider-lane recovery and quote expiry opt into delayed storage
    // so the delayed Job timer owns their durable wake.
    const status = persistDelayed && jobAvailableAt > now ? "delayed" : "queued";
    const payloadJson = boundedJobJson(payload, 64 * 1024, "JOB_PAYLOAD_TOO_LARGE", "Job payload");
    await jobAdapter.prepare(jobAdapter.dialect.sql("INSERT INTO [sporades_jobs] ([id], [handler], [enqueuedByUserId], [actorUserId], [actorProvider], [payload], [status], " +
        "[availableAt], [attempts], [idempotencyKey], [createdAt], [retryJson], [attemptHistory], [scheduleName], [scheduledFor], [enqueueTraceContext]) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, '[]', NULL, NULL, ?)")).run(randomUUID(), handlerName, PRIVILEGED_AUTH_USER_ID, PRIVILEGED_AUTH_USER_ID, "privileged", payloadJson, status, jobAvailableAt, idempotencyKey, now, JSON.stringify(normalizeJobRetry(retry)), captureJobTraceContext());
    if (!deferDispatch)
        deferOrScheduleJobDispatch(database, queueDatabase);
}
// Runtime-owned delivery may transiently fail after the request response has returned. Keep retries
// bounded and private to this Job so Capsule Job defaults and API semantics remain unchanged.
const PASSWORD_RESET_REQUEST_RETRY = { maxAttempts: 3, delayMs: 1_000 };
// Resolves identically whether or not the email is registered: no error, count,
// or send distinguishes the two, so this cannot be used to enumerate accounts.
export async function sendEmailPasswordResetLink(database, session, email, options = {}) {
    if (!database.authConfig.providers.email.enabled) {
        return { ok: false, error: emailAuthDisabledError() };
    }
    if (!database.mail.enabled) {
        return { ok: false, error: mailNotConfiguredError() };
    }
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const throttle = currentEmailSignInThrottleState(database, cleanEmail, session, PASSWORD_RESET_THROTTLE_FIELD);
    if (throttle.throttled) {
        return { ok: true };
    }
    recordFailedEmailSignInAttempt(database, cleanEmail, session, PASSWORD_RESET_THROTTLE_FIELD);
    const code = `${randomBytes(16).toString("base64url")}.${randomBytes(32).toString("base64url")}`;
    const htmlBody = htmlString(options.htmlBody) ?? options.htmlBody;
    // Both paths stop after this one durable enqueue. The worker owns lookup, Reset-code creation,
    // and SMTP delivery, so no request-side database or Job sequence identifies a registered email.
    await enqueueRuntimeJob(database, PASSWORD_RESET_REQUEST_JOB, {
        email: cleanEmail,
        code,
        // Wall-clock, like the credential's own createdAt, so the delivery-time generation fence
        // compares two values from one clock.
        requestedAt: new Date().toISOString(),
        subject: typeof options.subject === "string" ? options.subject : "Reset your password",
        textBody: typeof options.textBody === "string" ? options.textBody : null,
        htmlBody: typeof htmlBody === "string" ? htmlBody : null,
    }, `password-reset-request:${code.split(".")[0]}`, PASSWORD_RESET_REQUEST_RETRY);
    const fields = ["textBody", "htmlBody"].filter(field => {
        const value = field === "htmlBody" ? htmlBody : options.textBody;
        return typeof value === "string" && !value.includes("{{link}}");
    });
    if (fields.length) {
        // Warn on the request path for known and unknown addresses alike. No copy or account data.
        try {
            await database.log?.emit?.({ category: "platform", event: "auth.password-reset.missing-link-placeholder",
                level: "warn", message: "Custom password-reset bodies should contain {{link}}.", data: { fields } });
        }
        catch { /* A diagnostic failure must not undo an accepted request. */ }
    }
    return { ok: true };
}
function createWebSocketAccept(key) {
    return createHash("sha1")
        .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
        .digest("base64");
}
function drainWebSocketFrames(client, onMessage) {
    while (client.buffer.length >= 2) {
        const firstByte = client.buffer[0];
        const secondByte = client.buffer[1];
        const opcode = firstByte & 0x0f;
        const masked = (secondByte & 0x80) !== 0;
        let length = secondByte & 0x7f;
        let offset = 2;
        if (length === 126) {
            if (client.buffer.length < offset + 2)
                return;
            length = client.buffer.readUInt16BE(offset);
            offset += 2;
        }
        else if (length === 127) {
            if (client.buffer.length < offset + 8)
                return;
            length = Number(client.buffer.readBigUInt64BE(offset));
            offset += 8;
        }
        const maskLength = masked ? 4 : 0;
        if (client.buffer.length < offset + maskLength + length)
            return;
        const mask = masked ? client.buffer.subarray(offset, offset + 4) : null;
        offset += maskLength;
        const payload = client.buffer.subarray(offset, offset + length);
        client.buffer = client.buffer.subarray(offset + length);
        if (opcode === 8) {
            closeWebSocketClient(client);
            return;
        }
        if (opcode === 9) {
            const pong = Buffer.alloc(payload.length);
            for (let index = 0; index < payload.length; index += 1) {
                pong[index] = mask ? payload[index] ^ mask[index % 4] : payload[index];
            }
            if (!client.closing && !client.socket.destroyed && pong.length < 126) {
                client.socket.write(Buffer.concat([Buffer.from([0x8a, pong.length]), pong]));
            }
            continue;
        }
        if (opcode !== 1) {
            continue;
        }
        const decoded = Buffer.alloc(payload.length);
        for (let index = 0; index < payload.length; index += 1) {
            decoded[index] = mask ? payload[index] ^ mask[index % 4] : payload[index];
        }
        onMessage(decoded.toString("utf8"));
    }
}
function closeWebSocketClient(client) {
    if (client.closing || client.socket.destroyed) {
        return;
    }
    client.closing = true;
    clearInterval(client.heartbeat);
    try {
        client.socket.write(Buffer.from([0x88, 0x00]), () => {
            client.socket.end();
        });
    }
    catch {
        client.socket.destroy();
    }
}
function encodeWebSocketJson(message) {
    const payload = Buffer.from(JSON.stringify(message));
    let header;
    if (payload.length < 126) {
        header = Buffer.from([0x81, payload.length]);
    }
    else if (payload.length < 65536) {
        header = Buffer.alloc(4);
        header[0] = 0x81;
        header[1] = 126;
        header.writeUInt16BE(payload.length, 2);
    }
    else {
        header = Buffer.alloc(10);
        header[0] = 0x81;
        header[1] = 127;
        header.writeBigUInt64BE(BigInt(payload.length), 2);
    }
    return Buffer.concat([header, payload]);
}
function sendJson(client, message) {
    client.socket.write(encodeWebSocketJson(message));
}
function sendJsonWithCompletion(client, message, timeoutMs = 250) {
    return new Promise((resolve) => {
        let settled = false;
        let backpressured = false;
        const finish = (status) => {
            if (settled)
                return;
            settled = true;
            clearTimeout(timer);
            resolve({ status, backpressured });
        };
        const timer = setTimeout(() => finish("write-timeout"), timeoutMs);
        try {
            backpressured = !client.socket.write(encodeWebSocketJson(message), (error) => finish(error ? "write-failed" : "written"));
        }
        catch {
            finish("write-failed");
        }
    });
}
export async function runQuery(database, auth, queryName, rawArgs = [], options = {}) {
    let args;
    try {
        args = normalizeQueryArguments(rawArgs);
    }
    catch {
        return { rows: null, data: null, error: invalidQueryArgumentsError() };
    }
    const customHandler = database.queries.find((candidate) => candidate.name === queryName);
    const queryHandler = customHandler ? materializeHandler(customHandler) : null;
    let context;
    let result;
    let primaryError;
    try {
        result = await (async () => {
            try {
                context = createMutationContext(database, auth, { sessionToken: options.sessionToken, clientAddress: options.clientAddress });
                if (queryHandler)
                    admitCredentialHandler(queryHandler, context, "query");
                context = await applyContextMiddleware(database, context, "query");
            }
            catch (error) {
                const eventId = database.observability?.capture(error, "query", undefined, { handler: customHandler?.name });
                if (error?.sporadesAuthDenialLogData) {
                    emitAuthDeniedLog(database, { data: error.sporadesAuthDenialLogData });
                }
                return {
                    rows: null,
                    error: {
                        ...(eventId ? { eventId } : {}),
                        ...(error?.code ? { code: error.code } : {}),
                        message: error.message,
                        hint: error.hint ?? "Check the Capsule context middleware and retry the query.",
                    },
                };
            }
            const customResult = await runCustomQuery(database, context, queryName, args, queryHandler);
            if (customResult) {
                return customResult;
            }
            const table = resolveTableForQuery(database.schema, queryName);
            if (!table) {
                return {
                    rows: null,
                    error: {
                        message: `Unknown query: ${queryName}`,
                        hint: "Use a query defined by the capsule.",
                    },
                };
            }
            if (args.length > 0)
                return { rows: null, data: null, error: invalidQueryArgumentsError() };
            const cacheKey = `${table.name}:${context.auth.userId}`;
            recordLiveQueryTableRead(table.name);
            if (!database.rowCache.has(cacheKey)) {
                const columns = ["id", "createdAt", "updatedAt", ...table.fields.map((field) => field.name)];
                const ownerScoped = table.fields.some((field) => field.name === "ownerId");
                const rows = (await database.adapter.selectAppRows(table, {
                    columns,
                    ownerId: ownerScoped ? context.auth.userId : undefined,
                    orderBy: { fieldName: "createdAt", direction: "desc" },
                })).map((row) => rowToApiValue(row, table));
                database.rowCache.set(cacheKey, rows);
            }
            const rows = await filterRowsByReadAcl(database, table, database.rowCache.get(cacheKey), context);
            return { rows, error: null };
        })();
    }
    catch (error) {
        const eventId = database.observability?.capture(error, "query", undefined, { handler: customHandler?.name });
        try {
            options.onDiagnostic?.(eventId);
        }
        catch { /* Diagnostics cannot replace the original failure. */ }
        primaryError = error;
        throw error;
    }
    finally {
        revokeCurrentUserFileApi(context);
        try {
            await drainCurrentUserFileOperations(context);
        }
        catch (error) {
            if (!primaryError && !result?.error) {
                if (error?.sporadesAuthDenialLogData) {
                    emitAuthDeniedLog(database, { data: error.sporadesAuthDenialLogData });
                }
                result = {
                    rows: null,
                    data: null,
                    error: {
                        ...(error?.code ? { code: error.code } : {}),
                        message: error?.message || "Query handler failed.",
                        hint: error?.hint ?? "Check the Capsule query handler and retry the query.",
                    },
                };
            }
        }
        finally {
            const finalContext = context;
            const holder = finalContext?.__sporadesContextHolder;
            if (holder?.current === finalContext)
                holder.current = null;
            revokeCurrentUserFileApi(finalContext);
        }
    }
    return result;
}
async function runCustomQuery(database, context, queryName, args, resolvedHandler = null) {
    const handler = database.queries.find((candidate) => candidate.name === queryName);
    if (!handler) {
        return null;
    }
    try {
        const queryHandler = resolvedHandler ?? materializeHandler(handler);
        const data = await queryHandler(context, ...args);
        assertJsonCompatible(data);
        return { data, error: null };
    }
    catch (error) {
        const eventId = database.observability?.capture(error, "query", undefined, { handler: handler.name });
        if (error?.sporadesAuthDenialLogData) {
            emitAuthDeniedLog(database, { data: error.sporadesAuthDenialLogData });
        }
        return {
            data: null,
            error: {
                ...(eventId ? { eventId } : {}),
                ...(error?.code ? { code: error.code } : {}),
                message: error?.message || "Query handler failed.",
                hint: error?.hint ?? "Check the Capsule query handler and retry the query.",
            },
        };
    }
}
const QUERY_ARGUMENT_LIMIT_BYTES = 65536;
function invalidQueryArgumentsError() {
    return {
        message: "Invalid query arguments.",
        hint: "Use a JSON-compatible argument array no larger than 65536 UTF-8 bytes.",
    };
}
function normalizeQueryArguments(value) {
    if (!Array.isArray(value))
        throw new Error("Query arguments must be an array.");
    const snapshot = normalizeQueryArgumentValue(value, new Set());
    const canonicalJson = JSON.stringify(snapshot);
    if (Buffer.byteLength(canonicalJson, "utf8") > QUERY_ARGUMENT_LIMIT_BYTES) {
        throw new Error("Query arguments are too large.");
    }
    return snapshot;
}
function normalizeQueryArgumentValue(value, ancestors) {
    if (value === null || typeof value === "string" || typeof value === "boolean")
        return value;
    if (typeof value === "number") {
        if (!Number.isFinite(value))
            throw new Error("Query arguments must contain finite numbers.");
        return value;
    }
    if (typeof value !== "object")
        throw new Error("Query arguments must be JSON-compatible.");
    if (Object.getOwnPropertySymbols(value).length > 0)
        throw new Error("Query arguments must not contain symbol keys.");
    if (ancestors.has(value))
        throw new Error("Query arguments must not contain cycles.");
    ancestors.add(value);
    try {
        if (Array.isArray(value)) {
            if (Object.getOwnPropertyNames(value).some((key) => key !== "length" && (!/^(0|[1-9]\d*)$/.test(key) || Number(key) >= value.length))) {
                throw new Error("Query arguments must not contain non-index array properties.");
            }
            const copy = [];
            for (let index = 0; index < value.length; index += 1) {
                if (!Object.hasOwn(value, index))
                    throw new Error("Query arguments must not contain sparse arrays.");
                copy.push(normalizeQueryArgumentValue(value[index], ancestors));
            }
            return Object.freeze(copy);
        }
        const prototype = Object.getPrototypeOf(value);
        if (prototype !== Object.prototype && prototype !== null) {
            throw new Error("Query arguments must contain plain objects only.");
        }
        const copy = Object.create(null);
        for (const key of Object.getOwnPropertyNames(value).sort()) {
            const descriptor = Object.getOwnPropertyDescriptor(value, key);
            if (!descriptor || !descriptor.enumerable || !("value" in descriptor))
                throw new Error("Query arguments must not contain accessors.");
            Object.defineProperty(copy, key, {
                value: normalizeQueryArgumentValue(descriptor.value, ancestors),
                enumerable: true,
                writable: false,
                configurable: false,
            });
        }
        return Object.freeze(copy);
    }
    finally {
        ancestors.delete(value);
    }
}
async function withMutationTransaction(adapter, passwordChange, callback) {
    if (!passwordChange)
        return await adapter.withTransaction(callback);
    let callbackFailure;
    try {
        return await adapter.withTransaction(async (transactionAdapter) => {
            try {
                return await callback(transactionAdapter);
            }
            catch (error) {
                callbackFailure = { error };
                throw error;
            }
        });
    }
    catch (error) {
        // Preserve the callback's exact denial or Capsule continuation error. Entry,
        // COMMIT and rollback failures originate outside it and may contain driver
        // diagnostics; normalize them before observability or public serialization.
        if (callbackFailure && error === callbackFailure.error)
            throw error;
        throw passwordChangeDenied();
    }
}
export async function runMutation(database, auth, mutationName, args, options = {}) {
    let context;
    let result;
    let committedResourceLogEvents = [];
    let outerCommitted = false;
    let resourceAttempted = false;
    let resourceLogPublicationError;
    const writeState = { didWrite: false };
    const lifecycleEffects = { retiredSessionUserIds: [] };
    try {
        const declaredHandler = database.mutations.find((candidate) => candidate.name === mutationName);
        const declaredMutationHandler = declaredHandler ? materializeHandler(declaredHandler) : null;
        // A Capsule's explicit `implicitMutations: false` bounds the mutation surface to declared
        // names: refuse before the transaction, middleware, mutation hooks or any fallback write.
        if (!declaredHandler && database.implicitMutations === false) {
            return unknownMutationResult(mutationName);
        }
        if (readAuthRequirements(declaredMutationHandler)?.reauthentication) {
            const maintenanceNow = database.clock.now().toISOString();
            try {
                await database.adapter.withTransaction((maintenanceAdapter) => maintenanceAdapter.deleteExpiredReauthenticationProofs(maintenanceNow));
            }
            catch (error) {
                if (readAuthRequirements(declaredMutationHandler)?.reauthentication === "change-password")
                    throw passwordChangeDenied();
                throw error;
            }
        }
        const outerStartedAt = database.clock.now().getTime();
        const committed = await withMutationTransaction(database.adapter, readAuthRequirements(declaredMutationHandler)?.reauthentication === "change-password", async (transactionAdapter) => {
            const transactionDatabase = createTransactionDatabase(database, transactionAdapter, writeState);
            const mutationInvocation = { active: true };
            lifecycleEffects.retiredSessionUserIds = [];
            return mutationExecution.run(mutationInvocation, async () => {
                let handlerFailed = false;
                let revokeOuterResources;
                try {
                    context = createMutationContext(transactionDatabase, auth, {
                        sessionToken: options.sessionToken,
                        clientAddress: options.clientAddress,
                        signal: options.signal,
                        serviceUserMutationAuthority,
                        mutationInvocation,
                        lifecycleEffects,
                    });
                    revokeOuterResources = bindOuterResources(transactionDatabase, context, {
                        startedAt: outerStartedAt,
                        resourceEntered() {
                            resourceAttempted = true;
                            transactionAdapter[Symbol.for("sporades.database.resourceOuterTransaction")] = true;
                            // An outer resource has its own bounded, payload-free diagnostics.
                            // Suppress ordinary ACL/app logging for its full attempted lifetime.
                            transactionDatabase.log = { emit() { } };
                        },
                        async authorize(_context, db, identity) {
                            const anchor = await db[identity.table].where("id", identity.id).get();
                            if (!anchor)
                                throw commandError("Denied.", "The current user is not allowed to perform this operation.", "DENIED");
                            await db[identity.table].update(identity.id, {});
                        },
                        drain: drainPendingAclWrites,
                        async stageLogs(levels) {
                            const events = levels.map((level) => uncappedLogEnvelope({ config: database.config, category: "resource", event: "resource.log", level, message: "Resource transaction committed.", data: null }));
                            for (const event of events)
                                await transactionDatabase.adapter.insertLogIndexEvent(event);
                            committedResourceLogEvents = events;
                        },
                    });
                    const customHandler = transactionDatabase.mutations.find((candidate) => candidate.name === mutationName);
                    const mutationHandler = customHandler ? materializeHandler(customHandler) : null;
                    if (mutationHandler)
                        admitCredentialHandler(mutationHandler, context, "mutation");
                    const reauthenticationPurpose = readAuthRequirements(mutationHandler)?.reauthentication;
                    if (reauthenticationPurpose) {
                        // Password changes, sign-in, reset and termination all lock identity before
                        // credential/Session/proof rows. Retain this fence through the outer commit.
                        let consumed;
                        try {
                            if (reauthenticationPurpose === "change-password")
                                await transactionAdapter.lockAuthUserFileAuthority(auth.userId);
                            consumed = typeof options.sessionToken === "string" && await transactionAdapter.consumeReauthenticationProof({ sessionToken: options.sessionToken, userId: auth.userId, purpose: reauthenticationPurpose, now: database.clock.now().toISOString() });
                        }
                        catch (error) {
                            if (reauthenticationPurpose === "change-password")
                                throw passwordChangeDenied();
                            throw error;
                        }
                        if (!consumed)
                            throw commandError("Reauthentication required.", "Verify the current Session for this purpose and retry.", "REAUTHENTICATION_REQUIRED");
                        mutationInvocation.reauthenticationPurpose = reauthenticationPurpose;
                    }
                    context = await revokeOuterResources.race(applyContextMiddleware(transactionDatabase, context, "mutation"));
                    for (const hookSource of database.mutationHooks.beforeMutation) {
                        await revokeOuterResources?.race(runMutationHookAndDrainPendingAclWrites(hookSource, { name: mutationName, args, ctx: context }, context));
                    }
                    const mutationRun = runCustomMutation(transactionDatabase, context, mutationName, args, mutationHandler);
                    const outerAbort = revokeOuterResources?.aborted();
                    result = await (outerAbort ? Promise.race([mutationRun, outerAbort]) : mutationRun);
                    if (!result) {
                        result = mutationName.startsWith("update")
                            ? await runUpdateMutation(transactionDatabase, context, mutationName, args)
                            : await runInsertMutation(transactionDatabase, context, mutationName, args);
                    }
                    await revokeOuterResources?.race(drainPendingAclWrites(context));
                    if (result.ok) {
                        for (const hookSource of database.mutationHooks.afterMutation) {
                            await revokeOuterResources?.race(runMutationHookAndDrainPendingAclWrites(hookSource, { name: mutationName, args, ctx: context, result }, context));
                        }
                        await revokeOuterResources?.race(drainPendingAclWrites(context));
                        assertMutationSecretsReturned(context, result);
                    }
                    revokeOuterResources?.assertOuterLive();
                    return result;
                }
                catch (error) {
                    handlerFailed = true;
                    throw error;
                }
                finally {
                    try {
                        await revokeOuterResources?.race(revokeOuterResources.drain());
                        await revokeOuterResources?.race(cleanupTransactionHandler(transactionDatabase, context, handlerFailed, handlerFailed));
                    }
                    finally {
                        revokeOuterResources?.();
                        mutationInvocation.active = false;
                    }
                }
            });
        });
        outerCommitted = resourceAttempted;
        try {
            if (database.log?.path)
                for (const event of committedResourceLogEvents)
                    appendFileSync(database.log.path, `${JSON.stringify(event)}\n`);
        }
        catch {
            resourceLogPublicationError = resourceError("RESOURCE_STORAGE_ERROR");
        }
        await commitPendingCurrentUserFileByteDeletes(context);
        commitPendingJobCancellationAborts(context);
        await flushAccessKeyLifecycleAuditEvents(database, context);
        flushTeamSecurityEvents(database, context);
        await dispatchPendingJobs(context);
        if (writeState.didWrite) {
            database.rowCache.clear();
            mutationResultsWithWrites.add(committed);
        }
        if (lifecycleEffects.retiredSessionUserIds.length > 0 && committed && typeof committed === "object") {
            revokedHumanSessionsByMutationResult.set(committed, [...new Set(lifecycleEffects.retiredSessionUserIds)]);
        }
        if (resourceLogPublicationError)
            throw resourceLogPublicationError;
        return committed;
    }
    catch (error) {
        const eventId = database.observability?.capture(error, "mutation", undefined, { handler: database.mutations.find((candidate) => candidate.name === mutationName)?.name });
        if (outerCommitted)
            return createHookErrorResult(error, eventId);
        dropPendingCurrentUserFileByteDeletes(context);
        dropPendingJobCancellationAborts(context);
        dropAccessKeyLifecycleAuditEvents(context);
        flushTeamSecurityEvents(database, context, { deniedOnly: true });
        dropPendingJobDispatch(context);
        database.rowCache.clear();
        await reindexPrivilegedAuditEventsAfterRollback(database, context);
        if (!resourceAttempted && error?.sporadesAclDenialLogData) {
            emitAclDeniedLog(database, { data: error.sporadesAclDenialLogData });
        }
        if (error?.sporadesAuthDenialLogData) {
            emitAuthDeniedLog(database, { data: error.sporadesAuthDenialLogData });
        }
        return createHookErrorResult(error, eventId);
    }
}
async function runCustomMutation(database, context, mutationName, args, resolvedHandler = null) {
    const handler = database.mutations.find((candidate) => candidate.name === mutationName);
    if (!handler) {
        return null;
    }
    const mutationHandler = resolvedHandler ?? materializeHandler(handler);
    let result;
    try {
        result = await invokeWithLifecycleInitiation(() => mutationHandler(context, ...args));
        result = await resolveValidatedLifecycleContinuation(result);
    }
    finally {
        await drainPendingAclWrites(context);
    }
    if (result !== undefined) {
        // This inert snapshot is the single source of truth for both one-time-secret
        // reachability and the value returned across the public boundary. Never read
        // Capsule-owned getters or proxies again after this point.
        result = assertJsonCompatible(result);
    }
    return { ok: true, data: result ?? null, error: null };
}
export async function runAppMessage(database, auth, messageName, data, options = {}) {
    if (!messageName) {
        return {
            data: null,
            error: {
                message: "Missing app message type.",
                hint: "Pass an unprefixed message name declared by the Capsule.",
            },
        };
    }
    let context;
    try {
        validateAppMessageType(messageName);
    }
    catch (error) {
        return {
            data: null,
            error: {
                message: error.message,
                hint: error.hint,
            },
        };
    }
    const handler = database.messages.find((candidate) => candidate.name === messageName);
    if (!handler) {
        return {
            data: null,
            error: {
                message: `Unknown app message: ${messageName}`,
                hint: "Use an app message declared by the Capsule.",
            },
        };
    }
    try {
        if (data !== undefined) {
            assertJsonCompatible(data);
        }
        const messageHandler = materializeHandler(handler);
        admitCredentialHandler(messageHandler, { auth, credential: { kind: "session" } }, "message");
        const response = await (database.adapter ?? database.adapter).withTransaction(async (transactionAdapter) => {
            const transactionDatabase = createTransactionDatabase(database, transactionAdapter);
            let handlerFailed = false;
            try {
                context = createMessageContext(transactionDatabase, auth, options.sendAppMessage, options.sessionToken);
                context = await applyContextMiddleware(transactionDatabase, context, "message");
                const result = await messageHandler(context, data);
                if (result !== undefined) {
                    assertJsonCompatible(result);
                }
                return { data: result ?? null, error: null };
            }
            catch (error) {
                handlerFailed = true;
                throw error;
            }
            finally {
                await cleanupTransactionHandler(transactionDatabase, context, handlerFailed);
            }
        });
        await commitPendingCurrentUserFileByteDeletes(context);
        commitPendingJobCancellationAborts(context);
        await flushAccessKeyLifecycleAuditEvents(database, context);
        flushTeamSecurityEvents(database, context);
        await dispatchPendingJobs(context);
        return response;
    }
    catch (error) {
        const eventId = database.observability?.capture(error, "message", undefined, { handler: handler.name });
        dropPendingCurrentUserFileByteDeletes(context);
        dropPendingJobCancellationAborts(context);
        dropAccessKeyLifecycleAuditEvents(context);
        flushTeamSecurityEvents(database, context, { deniedOnly: true });
        dropPendingJobDispatch(context);
        if (error?.sporadesAuthDenialLogData) {
            emitAuthDeniedLog(database, { data: error.sporadesAuthDenialLogData });
        }
        return {
            data: null,
            error: {
                ...(eventId ? { eventId } : {}),
                ...(error?.code ? { code: error.code } : {}),
                message: error?.message || "App message handler failed.",
                hint: error?.hint ?? "Check the Capsule message handler and retry the app message.",
            },
        };
    }
}
function validateAppMessageType(type) {
    const value = String(type ?? "");
    const reservedPrefixes = ["app.", "auth.", "query.", "mutation.", "file.", "files.", "runtime.", "teamBilling.", "upload."];
    const reservedExact = new Set(["error", "refresh"]);
    if (reservedExact.has(value) || reservedPrefixes.some((prefix) => value.startsWith(prefix))) {
        throw commandError(`Reserved app message type: ${value}`, "Use an unprefixed app message type that does not start with a Sporades platform namespace.");
    }
    if (!value || !/^[A-Za-z_][A-Za-z0-9_-]*$/.test(value)) {
        throw commandError(`Invalid app message type: ${value}`, "Use an unprefixed app message type containing letters, numbers, underscores, or hyphens.");
    }
}
function isAllAppMessageScope(scope) {
    return scope === "all" || scope?.scope === "all";
}
function createMessageContext(database, auth, sendAppMessage, sessionToken) {
    const context = createMutationContext(database, auth, { sessionToken });
    context.messages = {
        send(appMessage) {
            validateAppMessageType(appMessage?.type);
            if (isAllAppMessageScope(appMessage?.scope)) {
                throw commandError("Client-origin app messages cannot broadcast to all clients.", "Use the default current-user scope or an explicit users scope authorized by the message handler.");
            }
            if (appMessage?.data !== undefined) {
                assertJsonCompatible(appMessage.data);
            }
            return sendAppMessage?.(auth, appMessage) ?? 0;
        },
    };
    return context;
}
async function runMutationHook(hookSource, event) {
    const createHook = new Function(`return (${hookSource});`);
    const hook = createHook();
    return await invokeWithLifecycleInitiation(() => hook(event));
}
async function runMutationHookAndDrainPendingAclWrites(hookSource, event, context) {
    try {
        return await runMutationHook(hookSource, event);
    }
    finally {
        await drainPendingAclWrites(context);
    }
}
function createMutationContext(database, auth, options = {}) {
    auth = protectContextIdentity({ ...contextAuthIdentity(auth), ...(options.clientAddress ? { clientAddress: options.clientAddress } : {}) });
    const credential = options.ordinaryCredential === false
        ? null
        : protectContextIdentity(options.credential ?? { kind: "session" });
    const context = {
        auth,
        ...(credential ? { credential } : {}),
        app: database.app,
        signal: options.signal,
        env: database.serverEnv,
        services: database.services,
        payments: database.paymentsConfig,
        rateLimit: database.capsuleRateLimiter.consume,
        log: createEndpointLogger(database, credential ? {
            attribution: {
                actor: { userId: auth.userId },
                credential: credential.kind === "access-key"
                    ? { kind: credential.kind, id: credential.id, name: credential.name }
                    : { kind: "session" },
            },
        } : {}),
    };
    if (options.serviceUserMutationAuthority === serviceUserMutationAuthority) {
        bindPendingAclWrites(context);
        bindMutationSecretState(context);
    }
    if (typeof options.sessionToken === "string") {
        bindAccessKeyOwnerSession(context, options.sessionToken);
    }
    const holder = createContextHolder(context);
    registerHandlerContextMapping(database, holder);
    context.db = createEndpointDatabaseApi(database, () => holder.current);
    context.files = createCurrentUserFileApi(database, () => holder.current, {
        requireLiveActor: options.requireLiveFileActor === true,
    });
    context.privileged = createContextPrivilegedApi(database, () => holder.current);
    context.jobs = createCurrentUserJobApi(database, () => holder.current);
    context.mail = {
        enabled: database.mail.enabled,
        send(input) {
            return database.mail.send(input, (event) => database.log?.emit(event));
        },
    };
    context.ai = createContextAiApi(database.ai, (event) => database.log?.emit(event), () => holder.current?.signal);
    context.teams = createCurrentUserTeamsApi(database, auth, () => holder.current);
    context.teamBilling = createCurrentUserTeamBillingErasureApi(database, auth, () => holder.current, (candidate) => database.__transactionActive
        ? handlerContextByDatabase.get(database)?.() === candidate
        : holder.current === candidate, (operation) => trackObservedMutationContextWork(context, operation));
    context.accessKeys = createCurrentUserAccessKeysApi(database, () => holder.current);
    context.serviceUsers = createServiceUsersApi(database, () => holder.current, credential?.kind === "session" && typeof options.sessionToken === "string" ? options.sessionToken : null, {
        mutationSurface: options.serviceUserMutationAuthority === serviceUserMutationAuthority,
        ...(options.serviceUserMutationAuthority === serviceUserMutationAuthority
            ? {
                assertMutationInvocation: () => assertLiveMutationInvocation(options, "service-user"),
                trackMutationWork: (promise, requiresConsumption) => trackMutationContextWork(context, promise, requiresConsumption),
            }
            : {}),
    });
    const serviceUserExecutors = {};
    for (const operationName of ["create", "issueAccessKey", "listAccessKeys", "rotateAccessKey", "revokeAccessKey", "disable"]) {
        serviceUserExecutors[operationName] = context.serviceUsers[operationName].bind(context.serviceUsers);
    }
    for (const [reserveName, operationName] of [
        ["reserveCreate", "create"],
        ["reserveIssueAccessKey", "issueAccessKey"],
        ["reserveListAccessKeys", "listAccessKeys"],
        ["reserveRotateAccessKey", "rotateAccessKey"],
        ["reserveRevokeAccessKey", "revokeAccessKey"],
        ["reserveDisable", "disable"],
    ]) {
        context.serviceUsers[reserveName] = (...args) => {
            const snapshot = assertJsonCompatible(args);
            return reserveValidatedLifecycle(options, "service-user", () => serviceUserExecutors[operationName](...snapshot));
        };
    }
    context.serverAuth = {
        revokeHumanSecurity(userId) {
            assertLiveMutationInvocation(options);
            return trackMutationContextWork(context, (async () => {
                if (!database.__transactionActive || !auth?.isAuthenticated || auth?.isGuest || auth?.userKind === "service" || typeof options.sessionToken !== "string" || typeof userId !== "string" || !userId || userId === "__privileged__") {
                    throw commandError("Human security transition denied.", "Use an authenticated human Session inside a Capsule mutation.", "HUMAN_SECURITY_TRANSITION_DENIED");
                }
                const actorSession = await database.adapter.prepare(database.adapter.dialect.sql("SELECT [s].[token] FROM [sporades_auth_sessions] [s] JOIN [sporades_auth_users] [u] ON [u].[id] = [s].[userId] WHERE [s].[token] = ? AND [s].[userId] = ? AND [s].[expiresAt] > ? AND [u].[isAuthenticated] = 1 AND [u].[isGuest] = 0")).get(options.sessionToken, auth.userId, database.clock.now().toISOString());
                if (!actorSession)
                    throw commandError("Human security transition denied.", "Use an authenticated human Session inside a Capsule mutation.", "HUMAN_SECURITY_TRANSITION_DENIED");
                const target = await database.adapter.prepare(database.adapter.dialect.sql("SELECT [u].[id] FROM [sporades_auth_users] [u] WHERE [u].[id] = ? AND [u].[isAuthenticated] = 1 AND [u].[isGuest] = 0 AND (EXISTS (SELECT 1 FROM [sporades_auth_email_credentials] [c] WHERE [c].[userId] = [u].[id]) OR EXISTS (SELECT 1 FROM [sporades_auth_identities] [i] WHERE [i].[userId] = [u].[id]))")).get(userId);
                if (!target) {
                    throw commandError("Human security transition denied.", "Select one existing active human user.", "HUMAN_SECURITY_TRANSITION_DENIED");
                }
                const sessions = await database.adapter.prepare(database.adapter.dialect.sql("SELECT COUNT(*) AS [count] FROM [sporades_auth_sessions] WHERE [userId] = ?")).get(userId);
                await database.adapter.deleteAuthSessionsForUser(userId);
                const revoked = await database.adapter.bulkRevokeAccessKeysForOwner({
                    ownerUserId: userId,
                    revocationTime: () => database.clock.now().toISOString(),
                    revocationCause: "operator",
                });
                return { userId, revokedSessionCount: Number(sessions?.count ?? 0), revokedAccessKeyCount: Number(revoked?.records?.length ?? 0) };
            })());
        },
        async setEmailPassword(email, newPassword) {
            const result = await setEmailPassword(database, { auth }, email, newPassword);
            if (!result.ok)
                throw new Error(result.error?.message ?? "Could not set password.");
        },
        async sendEmailPasswordResetLink(email, options = {}) {
            const result = await sendEmailPasswordResetLink(database, { auth }, email, options);
            if (!result.ok)
                throw serverAuthError(result.error, "Could not send the password reset link.");
        },
        async createEmailPasswordResetLink(email) {
            const result = await createEmailPasswordResetLink(database, { auth }, email);
            if (!result.ok)
                throw serverAuthError(result.error, "Could not create a password reset link.");
            return { link: result.link, expiresAt: result.expiresAt };
        },
        async verifyPasswordResetCode(code) {
            const result = await verifyPasswordResetCode(database, { auth }, code);
            if (!result.ok)
                throw serverAuthError(result.error, "Could not verify the password reset code.");
            return { email: result.email };
        },
        async confirmPasswordReset(code, newPassword) {
            const result = await confirmPasswordReset(database, { auth }, code, newPassword);
            if (!result.ok)
                throw serverAuthError(result.error, "Could not complete the password reset.");
        },
    };
    const revokeHumanSecurityExecutor = context.serverAuth.revokeHumanSecurity.bind(context.serverAuth);
    context.serverAuth.reserveRevokeHumanSecurity = (userId) => {
        const [targetUserId] = assertJsonCompatible([userId]);
        return reserveValidatedLifecycle(options, "human-security", () => revokeHumanSecurityExecutor(targetUserId));
    };
    context.serverAuth.terminateHumanIdentity = (userId) => {
        assertLiveMutationInvocation(options, "human-identity");
        return trackMutationContextWork(context, terminateHumanIdentityInMutation(database, auth, credential, options, userId));
    };
    const terminateHumanIdentityExecutor = context.serverAuth.terminateHumanIdentity;
    context.serverAuth.reserveTerminateHumanIdentity = (userId) => {
        const [targetUserId] = assertJsonCompatible([userId]);
        return reserveValidatedLifecycle(options, "human-identity", () => terminateHumanIdentityExecutor(targetUserId));
    };
    context.serverAuth.reserveChangeEmailPassword = (email, currentPassword, newPassword) => {
        assertLiveMutationInvocation(options, "password-change");
        if (options.mutationInvocation.reauthenticationPurpose !== "change-password"
            || credential?.kind !== "session" || !auth?.isAuthenticated || auth?.isGuest || auth?.userKind === "service"
            || typeof email !== "string" || !email.trim() || email.length > 320
            || typeof currentPassword !== "string" || currentPassword.length > 1024
            || typeof newPassword !== "string" || newPassword.length < 8 || newPassword.length > 1024)
            throw passwordChangeDenied();
        return reserveValidatedLifecycle(options, "password-change", () => trackMutationContextWork(holder.current, changeEmailPasswordInMutation(database, holder.current, auth, options, email.trim().toLowerCase(), currentPassword, newPassword)));
    };
    context.lifecycle = {
        continue(operations, continuation) {
            const list = Array.isArray(operations) ? operations : [operations];
            if (list.length === 0 || typeof continuation !== "function") {
                throw commandError("Invalid lifecycle continuation.", "Return one or more reserved lifecycle operations with a continuation callback.", "INVALID_LIFECYCLE_CONTINUATION");
            }
            const states = list.map((operation) => validatedLifecycleReservations.get(operation));
            if (states.some((state) => !state)) {
                throw commandError("Invalid lifecycle continuation.", "Use reservations created by this Mutation context.", "INVALID_LIFECYCLE_CONTINUATION");
            }
            const invocation = mutationExecution.getStore();
            if (!invocation || invocation.active !== true || states.some((state) => state?.invocation !== invocation || state?.consumed)) {
                throw commandError("Lifecycle continuation denied.", "Return fresh reservations from the owning Mutation exactly once.", "LIFECYCLE_CONTINUATION_DENIED");
            }
            if (new Set(states).size !== states.length) {
                throw commandError("Lifecycle continuation denied.", "Each reserved lifecycle operation may appear exactly once.", "LIFECYCLE_CONTINUATION_DENIED");
            }
            const wrapper = Object.freeze({});
            validatedLifecycleContinuations.set(wrapper, { states, continuation });
            return wrapper;
        },
    };
    Object.freeze(context.serviceUsers);
    Object.freeze(context.serverAuth);
    Object.freeze(context.lifecycle);
    return context;
}
function reserveValidatedLifecycle(options, capability, execute) {
    assertLiveMutationInvocation(options, capability);
    const reservation = Object.freeze({});
    validatedLifecycleReservations.set(reservation, {
        invocation: options.mutationInvocation,
        execute,
        consumed: false,
    });
    return reservation;
}
async function resolveValidatedLifecycleContinuation(value) {
    const plan = value && typeof value === "object" ? validatedLifecycleContinuations.get(value) : undefined;
    if (!plan)
        return value;
    const invocation = mutationExecution.getStore();
    if (!invocation || invocation.active !== true || plan.states.some((state) => state.invocation !== invocation || state.consumed) || new Set(plan.states).size !== plan.states.length) {
        throw commandError("Lifecycle continuation denied.", "Return fresh reservations from the owning Mutation exactly once.", "LIFECYCLE_CONTINUATION_DENIED");
    }
    for (const state of plan.states)
        state.consumed = true;
    const outcomes = [];
    for (const state of plan.states) {
        const pending = invokeWithLifecycleInitiation(() => state.execute());
        outcomes.push(await pending);
    }
    return await plan.continuation(plan.states.length === 1 ? outcomes[0] : outcomes);
}
function assertLiveMutationInvocation(options, capability = "human-security") {
    if (options.serviceUserMutationAuthority !== serviceUserMutationAuthority
        || options.mutationInvocation?.active !== true
        || mutationExecution.getStore() !== options.mutationInvocation
        || options.mutationInvocation?.initiationOpen !== true) {
        if (capability === "service-user") {
            throw commandError("Service-User lifecycle changes require a Mutation.", "Call ctx.serviceUsers from the active Mutation invocation.", "SERVICE_USER_MUTATION_REQUIRED");
        }
        if (capability === "human-identity")
            throw humanIdentityTerminationDenied();
        if (capability === "password-change")
            throw passwordChangeDenied();
        throw commandError("Human security transition denied.", "Use an authenticated human Session inside a Capsule mutation.", "HUMAN_SECURITY_TRANSITION_DENIED");
    }
}
function passwordChangeDenied() {
    return commandError("Password change denied.", "Verify the current password for this human Session and retry the guarded change-password mutation.", "PASSWORD_CHANGE_DENIED");
}
// The reservation runs only in its owning Mutation. It never opens a nested transaction:
// credential, all authority retirement, app outbox and Job writes share the outer rollback.
async function changeEmailPasswordInMutation(database, context, auth, options, email, currentPassword, newPassword) {
    try {
        if (!database.__transactionActive || !database.authConfig.providers.email.enabled || typeof options.sessionToken !== "string")
            throw passwordChangeDenied();
        const tx = database.adapter;
        const owner = await tx.lockAuthUserFileAuthority(auth.userId);
        const session = await tx.prepare(tx.dialect.sql("SELECT [s].[token], [s].[userId], [s].[expiresAt], [u].[isAuthenticated], [u].[isGuest] " +
            "FROM [sporades_auth_sessions] [s] JOIN [sporades_auth_users] [u] ON [u].[id] = [s].[userId] " +
            "WHERE [s].[token] = ?" + (tx.dialect.name === "postgres" ? " FOR UPDATE OF [s]" : ""))).get(options.sessionToken);
        if (!owner || (owner.userKind ?? "human") !== "human" || owner.lifecycleStatus !== "active"
            || !session || session.token !== options.sessionToken || session.userId !== auth.userId
            || !session.isAuthenticated || session.isGuest || !Number.isFinite(Date.parse(session.expiresAt))
            || Date.parse(session.expiresAt) <= database.clock.now().getTime())
            throw passwordChangeDenied();
        const credential = await tx.findEmailCredentialWithUser(email);
        if (!credential || credential.userId !== auth.userId
            || !verifyEmailPassword(currentPassword, credential.passwordSalt, credential.passwordHash)
            || !await tx.claimEmailCredentialVersion(email, credential.passwordHash, credential.passwordSalt))
            throw passwordChangeDenied();
        const password = hashEmailPassword(newPassword);
        await tx.updateEmailCredentialPassword(email, password.hash, password.salt);
        await tx.deletePasswordResetCodesForUser(auth.userId);
        await tx.deleteAuthSessionsForUser(auth.userId);
        const revoked = await tx.bulkRevokeAccessKeysForOwner({ ownerUserId: auth.userId,
            revocationTime: () => database.clock.now().toISOString(), revocationCause: "password-change" });
        await emitAccessKeyOwnerTransitionAudits(database, { operation: "serverAuth.reserveChangeEmailPassword",
            ownerUserId: auth.userId, actor: { userId: auth.userId }, credential: { kind: "session" },
            revocationCause: "password-change", records: revoked.records }, context);
        options.lifecycleEffects?.retiredSessionUserIds.push(auth.userId);
        return Object.freeze({ ok: true });
    }
    catch {
        // Adapter and credential failures share an opaque denial. In particular, never
        // return storage diagnostics or credential material through Mutation errors.
        throw passwordChangeDenied();
    }
}
function humanIdentityTerminationDenied() {
    return commandError("Human identity termination denied.", "Use a current authenticated human Session inside a Capsule mutation and select one existing linked human.", "HUMAN_IDENTITY_TERMINATION_DENIED");
}
function humanIdentityTerminationBlocked() {
    return commandError("Human identity termination is blocked.", "Transfer or remove the human's Team memberships, and resolve app-owned responsibilities, before terminating the identity.", "HUMAN_IDENTITY_TERMINATION_BLOCKED");
}
// ADR-0057. The caller's exact Session and live human actor are rechecked inside the Mutation's
// transaction; nothing read from the context object can supply that authority. The adapter then
// performs the whole transition, and the result is published only after the Mutation commits.
async function terminateHumanIdentityInMutation(database, auth, credential, options, userId) {
    if (!database.__transactionActive || !auth?.isAuthenticated || auth?.isGuest || auth?.userKind === "service"
        || credential?.kind !== "session" || typeof options.sessionToken !== "string"
        || typeof userId !== "string" || userId.length === 0 || userId.length > 256) {
        throw humanIdentityTerminationDenied();
    }
    // Retain both identities through commit, in the same order for opposing callers. Checking the
    // Session before these locks allows two humans to authorize each other's termination at once.
    for (const identityId of [...new Set([auth.userId, userId])].sort()) {
        await database.adapter.lockAuthUserFileAuthority(identityId);
    }
    const actorSession = await database.adapter.prepare(database.adapter.dialect.sql("SELECT [s].[token] FROM [sporades_auth_sessions] [s] JOIN [sporades_auth_users] [u] ON [u].[id] = [s].[userId] " +
        "WHERE [s].[token] = ? AND [s].[userId] = ? AND [s].[expiresAt] > ? AND [u].[isAuthenticated] = 1 AND [u].[isGuest] = 0 " +
        "AND [u].[userKind] = 'human' AND [u].[lifecycleStatus] = 'active'" +
        (database.adapter.dialect.name === "postgres" ? " FOR UPDATE OF [s]" : ""))).get(options.sessionToken, auth.userId, database.clock.now().toISOString());
    if (!actorSession)
        throw humanIdentityTerminationDenied();
    const outcome = await database.adapter.terminateHumanIdentity({
        userId,
        revocationTime: () => database.clock.now().toISOString(),
    });
    if (outcome?.status === "blocked")
        throw humanIdentityTerminationBlocked();
    if (outcome?.status === "already-terminated")
        return Object.freeze({ userId, status: "already-terminated" });
    if (outcome?.status !== "terminated")
        throw humanIdentityTerminationDenied();
    options.lifecycleEffects?.retiredSessionUserIds.push(userId);
    return Object.freeze({ userId, status: "terminated" });
}
function invokeWithLifecycleInitiation(operation) {
    const invocation = mutationExecution.getStore();
    if (!invocation)
        return operation();
    invocation.initiationOpen = true;
    try {
        return operation();
    }
    finally {
        invocation.initiationOpen = false;
    }
}
function createTeamJoinAdmissionContext(database, auth, trustedDb, teamId, assertActive) {
    const context = {
        auth: Object.freeze({ ...auth }),
        env: database.serverEnv,
        log: createEndpointLogger(database),
        db: trustedDb,
        teamBilling: Object.freeze({
            async get(requestedTeamId) {
                assertActive();
                if (requestedTeamId !== teamId)
                    throw commandError("Team Billing operation denied.", "Use verified Team Billing state only for the Team whose Join is being admitted.", "TEAM_BILLING_DENIED");
                const projection = database.teamBillingDefinition
                    ? await safeTeamBillingProjection(database.adapter, database.teamBillingDefinition, teamId)
                    : Object.freeze({ state: "inactive", teamId });
                assertActive();
                return projection;
            },
        }),
    };
    return bindAppContext(context, database.app);
}
function createTeamBillingAuthorityContext(database, auth, trustedDb, teamId, assertActive) {
    return bindAppContext({
        auth: Object.freeze({ ...auth }),
        env: database.serverEnv,
        log: createEndpointLogger(database),
        db: trustedDb,
        teams: Object.freeze({
            async countMembers(requestedTeamId) {
                assertActive();
                if (requestedTeamId !== teamId)
                    throw commandError("Team Billing operation denied.", "Count accepted members only for the Team whose billing authority is being evaluated.", "TEAM_BILLING_DENIED");
                const totalCount = await countAcceptedTeamMembers(database.adapter, teamId, () => commandError("Team Billing operation denied.", "Retry against the current Team state.", "TEAM_BILLING_DENIED"));
                const adminCount = await countTeamAdmins(database.adapter, teamId);
                assertActive();
                return Object.freeze({ totalCount, adminCount });
            },
        }),
    }, database.app);
}
function deferOrScheduleJobDispatch(database, queueDatabase, context = undefined) {
    const currentContext = context ?? handlerContextByDatabase.get(database)?.();
    if (database.__transactionActive && currentContext) {
        const pendingContext = currentContext.__jobParentContext ?? currentContext;
        pendingContext.__pendingJobDispatch = true;
        pendingContext.__jobQueueDatabase = queueDatabase;
        return;
    }
    scheduleCurrentUserJobWorker(queueDatabase);
}
function createCurrentUserJobApi(database, contextGetter) {
    return {
        async enqueue(handlerName, payload, options = {}) {
            const context = contextGetter();
            const queueDatabase = database.__rootDatabase ?? database;
            const jobAdapter = database.adapter;
            const scheduleProvenance = queueDatabase.jobScheduleProvenanceByContext?.get(context);
            if (typeof handlerName === "string"
                && handlerName.toLowerCase().startsWith(RESERVED_JOB_NAME_PREFIX)
                && Reflect.get(context, runtimeOwnedJobEnqueueHandler) !== handlerName) {
                throw jobError("RESERVED_JOB_NAME", "Runtime-owned Job handlers cannot be enqueued by Capsule code.", "Use a Capsule-declared Job handler name.");
            }
            const handler = database.jobs?.find((candidate) => candidate.name === handlerName);
            if (!handler) {
                throw jobError("UNKNOWN_JOB_HANDLER", `Unknown Job handler: ${String(handlerName)}`, "Declare the named handler in capsule({ jobs }) before enqueueing it.");
            }
            if (options === null || typeof options !== "object" || Array.isArray(options) || Object.keys(options).some((key) => !["idempotencyKey", "availableAt", "retry"].includes(key))) {
                throw jobError("INVALID_JOB_OPTIONS", "Invalid Job enqueue options.", "Only idempotencyKey is supported for current-user Jobs.");
            }
            const payloadJson = boundedJobJson(payload, 64 * 1024, "JOB_PAYLOAD_TOO_LARGE", "Job payload");
            const idempotencyKey = options.idempotencyKey;
            if (idempotencyKey !== undefined && (typeof idempotencyKey !== "string" || !idempotencyKey || idempotencyKey.length > 256)) {
                throw jobError("INVALID_JOB_OPTIONS", "Invalid Job idempotency key.", "Pass a non-empty idempotencyKey no longer than 256 characters.");
            }
            if (idempotencyKey) {
                const existing = await jobAdapter.prepare(jobAdapter.dialect.sql("SELECT * FROM [sporades_jobs] WHERE [handler] = ? AND [actorUserId] = ? AND [idempotencyKey] = ?")).get(handlerName, context.auth.userId, idempotencyKey);
                if (existing) {
                    assertJobScheduleProvenance(existing, scheduleProvenance);
                    return jobState(existing, true);
                }
            }
            const id = crypto.randomUUID();
            const nowInstant = queueDatabase.clock.now();
            const now = normalizeJobAvailableAt(nowInstant);
            const availableAt = options.availableAt === undefined ? now : normalizeJobAvailableAt(options.availableAt);
            const retry = normalizeJobRetry(options.retry);
            const firstAttemptInstant = availableAt > now ? new Date(availableAt) : nowInstant;
            if (jobTimestampAfter(firstAttemptInstant, RUNTIME_CLAIM_LEASE_MS) === null && !scheduleProvenance) {
                throw jobError("INVALID_JOB_OPTIONS", "Invalid Job availability time.", "Pass an availableAt value with room for a canonical runtime claim lease.");
            }
            if (!jobRetryHorizonFits(firstAttemptInstant, retry, retry.maxAttempts, Boolean(scheduleProvenance && retry.maxAttempts === 1))) {
                throw jobError("INVALID_JOB_OPTIONS", "Invalid Job retry policy.", "Pass retry.delayMs with room for every configured attempt and its canonical runtime claim lease.");
            }
            const provenanceContext = context.__jobParentContext?.credential ? context.__jobParentContext : context;
            const authSnapshotJson = scheduleProvenance || !provenanceContext?.credential
                ? null
                : JSON.stringify(captureJobAuthSnapshot(provenanceContext.auth));
            const credentialJson = scheduleProvenance || !provenanceContext?.credential
                ? null
                : JSON.stringify(canonicalJobCredentialProvenance(provenanceContext.credential));
            const enqueueTraceContext = captureJobTraceContext();
            const row = { enqueueTraceContext, id, handler: handlerName, enqueuedByUserId: context.__jobEnqueuedBy ?? context.auth.userId, actorUserId: context.auth.userId, actorProvider: jobActorProvider(context.auth), authSnapshotJson, credentialJson, payload: payloadJson, status: availableAt > now ? "delayed" : "queued", availableAt, attempts: 0, idempotencyKey: idempotencyKey ?? null, createdAt: now, retryJson: JSON.stringify(retry), attemptHistory: "[]", scheduleName: scheduleProvenance?.scheduleName ?? null, scheduledFor: scheduleProvenance?.scheduledFor ?? null };
            // Persistence belongs to the handler transaction. Only worker dispatch waits until commit, so
            // a rollback cannot leave a Job behind and a post-commit timer failure cannot undo or
            // misreport handler work that is already durable.
            try {
                const result = await jobAdapter.prepare(jobAdapter.dialect.sql("INSERT INTO [sporades_jobs] ([id], [handler], [enqueuedByUserId], [actorUserId], [actorProvider], [authSnapshotJson], [credentialJson], [payload], [status], [availableAt], [attempts], [idempotencyKey], [createdAt], [retryJson], [attemptHistory], [scheduleName], [scheduledFor], [enqueueTraceContext]) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)" +
                    (idempotencyKey ? " ON CONFLICT DO NOTHING" : ""))).run(id, handlerName, row.enqueuedByUserId, row.actorUserId, row.actorProvider, row.authSnapshotJson, row.credentialJson, payloadJson, row.status, availableAt, idempotencyKey ?? null, now, row.retryJson, row.attemptHistory, row.scheduleName, row.scheduledFor, enqueueTraceContext);
                if (idempotencyKey && Number(result?.changes ?? 0) === 0) {
                    const existing = await jobAdapter.prepare(jobAdapter.dialect.sql("SELECT * FROM [sporades_jobs] WHERE [handler] = ? AND [actorUserId] = ? AND [idempotencyKey] = ?")).get(handlerName, context.auth.userId, idempotencyKey);
                    if (existing) {
                        assertJobScheduleProvenance(existing, scheduleProvenance);
                        return jobState(existing, true);
                    }
                    throw jobError("JOB_ENQUEUE_CONFLICT", "Could not resolve the existing idempotent Job.", "Retry the Job enqueue.");
                }
            }
            catch (error) {
                if (idempotencyKey) {
                    const existing = await jobAdapter.prepare(jobAdapter.dialect.sql("SELECT * FROM [sporades_jobs] WHERE [handler] = ? AND [actorUserId] = ? AND [idempotencyKey] = ?")).get(handlerName, context.auth.userId, idempotencyKey);
                    if (existing) {
                        assertJobScheduleProvenance(existing, scheduleProvenance);
                        return jobState(existing, true);
                    }
                }
                throw error;
            }
            deferOrScheduleJobDispatch(database, queueDatabase, context);
            if (database.__transactionActive)
                return jobState(row, true);
            return jobState(await jobAdapter.prepare(jobAdapter.dialect.sql("SELECT * FROM [sporades_jobs] WHERE [id] = ?")).get(id), true);
        },
        async get(id) {
            const context = contextGetter();
            const jobAdapter = database.adapter;
            const row = await jobAdapter.prepare(jobAdapter.dialect.sql("SELECT * FROM [sporades_jobs] WHERE [id] = ? AND [actorUserId] = ?")).get(id, context.auth.userId);
            return row ? jobState(row, true) : null;
        },
        async cancel(id) { return await cancelJob(database, contextGetter(), id); },
        async list(options = {}) {
            const context = contextGetter();
            if (options === null || typeof options !== "object" || Array.isArray(options) || Object.keys(options).some((key) => !["limit", "cursor", "status", "handler", "createdAfter", "createdBefore"].includes(key)))
                throw jobError("INVALID_JOB_OPTIONS", "Invalid Job list options.", "Pass supported Job list filters only.");
            const limit = options.limit === undefined ? 50 : options.limit;
            if (!Number.isInteger(limit) || limit < 1 || limit > 100)
                throw jobError("INVALID_JOB_OPTIONS", "Invalid Job list limit.", "Pass a whole-number limit from 1 to 100.");
            const cursor = decodeJobCursor(options.cursor);
            const jobAdapter = database.adapter;
            const sql = jobAdapter.dialect.sql;
            const clauses = ["[actorUserId] = ?"];
            const params = [context.auth.userId];
            if (options.status) {
                clauses.push("[status] = ?");
                params.push(options.status);
            }
            if (options.handler) {
                clauses.push("[handler] = ?");
                params.push(options.handler);
            }
            if (options.createdAfter) {
                clauses.push("[createdAt] >= ?");
                params.push(options.createdAfter);
            }
            if (options.createdBefore) {
                clauses.push("[createdAt] <= ?");
                params.push(options.createdBefore);
            }
            if (cursor) {
                clauses.push("([createdAt] > ? OR ([createdAt] = ? AND [id] > ?))");
                params.push(cursor.createdAt, cursor.createdAt, cursor.id);
            }
            const rows = await jobAdapter.prepare(sql(`SELECT * FROM [sporades_jobs] WHERE ${clauses.join(" AND ")} ORDER BY [createdAt] ASC, [id] ASC LIMIT ?`)).all(...params, limit + 1);
            const page = rows.slice(0, limit);
            return { jobs: page.map((row) => jobSummary(row)), nextCursor: rows.length > limit ? encodeJobCursor(page.at(-1)) : null };
        },
    };
}
function createPrivilegedJobApi(database, contextGetter) {
    const current = createCurrentUserJobApi(database, contextGetter);
    return {
        async enqueue(handler, payload, options = {}) { assertActivePrivilegedJobAccess(contextGetter); return await current.enqueue(handler, payload, options); },
        async get(id) {
            assertActivePrivilegedJobAccess(contextGetter);
            const jobAdapter = database.adapter;
            const row = await jobAdapter.prepare(jobAdapter.dialect.sql("SELECT * FROM [sporades_jobs] WHERE [id] = ?")).get(id);
            return row ? jobState(row, true) : null;
        },
        async list(options = {}) {
            assertActivePrivilegedJobAccess(contextGetter);
            if (options === null || typeof options !== "object" || Array.isArray(options) || Object.keys(options).some((key) => !["limit", "cursor", "status", "handler", "createdAfter", "createdBefore"].includes(key)))
                throw jobError("INVALID_JOB_OPTIONS", "Invalid Job list options.", "Pass supported Job list filters only.");
            const limit = options.limit === undefined ? 50 : options.limit;
            if (!Number.isInteger(limit) || limit < 1 || limit > 100)
                throw jobError("INVALID_JOB_OPTIONS", "Invalid Job list limit.", "Pass a whole-number limit from 1 to 100.");
            const cursor = decodeJobCursor(options.cursor);
            const sqlite = database.adapter;
            const sql = sqlite.dialect.sql;
            const clauses = [];
            const params = [];
            if (options.status) {
                clauses.push("[status] = ?");
                params.push(options.status);
            }
            if (options.handler) {
                clauses.push("[handler] = ?");
                params.push(options.handler);
            }
            if (options.createdAfter) {
                clauses.push("[createdAt] >= ?");
                params.push(options.createdAfter);
            }
            if (options.createdBefore) {
                clauses.push("[createdAt] <= ?");
                params.push(options.createdBefore);
            }
            if (cursor) {
                clauses.push("([createdAt] > ? OR ([createdAt] = ? AND [id] > ?))");
                params.push(cursor.createdAt, cursor.createdAt, cursor.id);
            }
            const rows = await sqlite.prepare(sql(`SELECT * FROM [sporades_jobs]${clauses.length ? ` WHERE ${clauses.join(" AND ")}` : ""} ORDER BY [createdAt] ASC, [id] ASC LIMIT ?`)).all(...params, limit + 1);
            const page = rows.slice(0, limit);
            return { jobs: page.map((row) => jobSummary(row)), nextCursor: rows.length > limit ? encodeJobCursor(page.at(-1)) : null };
        },
        async cancel(id) {
            const context = contextGetter();
            assertActivePrivilegedJobAccess(() => context);
            return await cancelJob(database, Object.assign(Object.create(context), { __privilegedJobAccess: true }), id);
        },
    };
}
async function dispatchPendingJobs(context) {
    if (!context?.__pendingJobDispatch || context.__pendingJobsFlushed)
        return false;
    context.__pendingJobsFlushed = true;
    const queueDatabase = context.__jobQueueDatabase;
    context.__pendingJobDispatch = false;
    try {
        scheduleCurrentUserJobWorker(queueDatabase);
    }
    catch { }
    return false;
}
function dropPendingJobDispatch(context) {
    if (!context)
        return;
    context.__pendingJobDispatch = false;
    context.__pendingJobsFlushed = true;
    delete context.__jobQueueDatabase;
}
function stopCurrentUserJobWorker(database) {
    database.__jobStopped = true;
    database.__jobWorkerRerunRequested = false;
    if (database.__jobWorkerTimer) {
        database.clock.clearTimer(database.__jobWorkerTimer);
        database.__jobWorkerTimer = null;
    }
    database.__jobWorkerScheduled = false;
    if (database.__jobWakeTimer) {
        database.clock.clearTimer(database.__jobWakeTimer);
        database.__jobWakeTimer = null;
    }
    if (database.__jobLeaseRecoveryTimer) {
        database.clock.clearTimer(database.__jobLeaseRecoveryTimer);
        database.__jobLeaseRecoveryTimer = null;
    }
    database.__jobLeaseRecoveryDueAt = null;
    database.__jobLeaseRecoveryRequestedAt = null;
    for (const activeClaim of database.__jobAbortControllers?.values?.() ?? [])
        (activeClaim?.controller ?? activeClaim)?.abort?.();
    const payloadCleanupSettlement = stopStripeEventPayloadCleanup(database);
    const settlements = [database.__jobWorkerPromise, database.__jobLeaseRecoveryPromise, payloadCleanupSettlement]
        .filter(Boolean)
        .map((pending) => Promise.resolve(pending));
    if (settlements.length === 0)
        return undefined;
    if (settlements.length === 1)
        return settlements[0];
    return Promise.all(settlements).then(() => undefined);
}
function scheduleCurrentUserJobWorker(database, propagateSchedulingFailure = false) {
    if (database.__jobStopped)
        return;
    if (database.__jobWorkerRunning) {
        // A transaction may commit after the active worker's final queue read but
        // before that worker relinquishes ownership. Remember the dispatch so the
        // worker cannot clear its running state without arranging another scan.
        database.__jobWorkerRerunRequested = true;
        return;
    }
    if (database.__jobWorkerScheduled)
        return;
    database.__jobWorkerScheduled = true;
    try {
        database.__jobWorkerTimer = database.clock.setTimer(async () => {
            database.__jobWorkerTimer = null;
            database.__jobWorkerScheduled = false;
            if (database.__jobStopped)
                return;
            const worker = runCurrentUserJobWorker(database);
            database.__jobWorkerPromise = worker;
            try {
                await worker;
            }
            finally {
                if (database.__jobWorkerPromise === worker)
                    database.__jobWorkerPromise = null;
            }
        }, 0);
    }
    catch (error) {
        database.__jobWorkerScheduled = false;
        database.__jobWorkerTimer = null;
        if (propagateSchedulingFailure)
            throw error;
    }
}
function scheduleJobWorkerWake(database, delayMs) {
    if (database.__jobStopped)
        return;
    if (database.__jobWakeTimer)
        database.clock.clearTimer(database.__jobWakeTimer);
    database.__jobWakeTimer = database.clock.setTimer(() => {
        database.__jobWakeTimer = null;
        scheduleCurrentUserJobWorker(database);
    }, Math.min(MAX_NATIVE_TIMER_DELAY_MS, Math.max(0, delayMs)));
}
async function relinquishUnstartedJobClaim(database, jobId, claimToken) {
    const sql = database.adapter.dialect.sql;
    await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET " +
        "[status] = CASE WHEN [cancelRequestedAt] IS NULL THEN 'queued' ELSE 'cancelled' END, " +
        "[attempts] = CASE WHEN [attempts] > 0 THEN [attempts] - 1 ELSE 0 END, " +
        "[startedAt] = NULL, [leaseExpiresAt] = NULL, [claimToken] = NULL, " +
        "[completedAt] = CASE WHEN [cancelRequestedAt] IS NULL THEN [completedAt] ELSE [cancelRequestedAt] END " +
        "WHERE [id] = ? AND [status] = 'running' AND [claimToken] = ?")).run(jobId, claimToken);
}
async function deferAtomicStripeFenceContention(database, jobId, claimToken) {
    const sql = database.adapter.dialect.sql;
    const claimed = await database.adapter.prepare(sql("SELECT [cancelRequestedAt] FROM [sporades_jobs] WHERE [id]=? AND [status]='running' AND [claimToken]=?")).get(jobId, claimToken);
    if (!claimed)
        return "lost";
    if (claimed.cancelRequestedAt)
        return "cancelled";
    const availableAt = jobTimestampAfter(database.clock.now(), 25);
    if (availableAt === null)
        return "lost";
    const changed = await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET [status]='delayed', [availableAt]=?, " +
        "[attempts]=CASE WHEN [attempts] > 0 THEN [attempts] - 1 ELSE 0 END, " +
        "[startedAt]=NULL, [leaseExpiresAt]=NULL, [claimToken]=NULL " +
        "WHERE [id]=? AND [status]='running' AND [claimToken]=? AND [cancelRequestedAt] IS NULL")).run(availableAt, jobId, claimToken);
    if (Number(changed?.changes ?? 0) !== 1) {
        const currentClaim = await database.adapter.prepare(sql("SELECT [cancelRequestedAt] FROM [sporades_jobs] WHERE [id]=? AND [status]='running' AND [claimToken]=?")).get(jobId, claimToken);
        if (currentClaim?.cancelRequestedAt)
            return "cancelled";
        return "lost";
    }
    scheduleJobWorkerWake(database, 26);
    return "deferred";
}
async function scheduleNextDelayedJob(database) {
    while (true) {
        const row = await database.adapter.prepare(database.adapter.dialect.sql("SELECT * FROM [sporades_jobs] WHERE [status]='delayed' ORDER BY [availableAt] ASC, [id] ASC LIMIT 1")).get();
        if (!row)
            return;
        const failure = invalidStoredJobFailure(row, database.clock.now());
        if (failure) {
            await failInvalidQueuedJob(database, row, failure);
            continue;
        }
        scheduleJobWorkerWake(database, Math.max(0, Date.parse(row.availableAt) - database.clock.now().getTime()) + 1);
        return;
    }
}
export async function runCurrentUserJobWorker(database) {
    if (database.__jobStopped || database.__jobWorkerRunning)
        return;
    database.__jobWorkerRunning = true;
    const sql = database.adapter.dialect.sql;
    try {
        while (true) {
            if (database.__jobStopped)
                return;
            const workerNow = database.clock.now();
            const workerNowIso = workerNow.toISOString();
            await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET [status]='queued' WHERE [status]='delayed' AND [availableAt] <= ?")).run(workerNowIso);
            if (database.__jobStopped)
                return;
            const row = await database.adapter.prepare(sql("SELECT * FROM [sporades_jobs] WHERE [status] = 'queued' AND [availableAt] <= ? ORDER BY [availableAt] ASC, [id] ASC LIMIT 1")).get(workerNowIso);
            if (database.__jobStopped)
                return;
            if (!row) {
                await scheduleNextDelayedJob(database);
                return;
            }
            const storedFailure = invalidStoredJobFailure(row, workerNow);
            if (storedFailure) {
                await failInvalidQueuedJob(database, row, storedFailure);
                continue;
            }
            const startedAt = workerNowIso;
            // A Job created by the final representable Schedule occurrence may have
            // less than one full lease remaining. It gets the same canonical domain
            // clamp as its occurrence claim; ordinary Jobs still require full
            // headroom at enqueue and claim time.
            const fullLeaseExpiresAt = jobTimestampAfter(workerNow, RUNTIME_CLAIM_LEASE_MS);
            const storedRetry = parsePersistedJobRetry(row.retryJson);
            const leaseExpiresAt = fullLeaseExpiresAt ?? (row.scheduleName && row.scheduledFor && storedRetry?.maxAttempts === 1 && isCanonicalJobTimestamp(workerNowIso)
                ? new Date(MAX_JOB_TIMESTAMP_MS).toISOString()
                : null);
            if (leaseExpiresAt === null) {
                await failInvalidQueuedJob(database, row, { code: "JOB_AVAILABLE_AT_INVALID", message: "The Job cannot acquire a canonical claim lease." });
                continue;
            }
            const claimToken = randomUUID();
            const claimed = await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET [status] = 'running', [attempts] = [attempts] + 1, [startedAt] = ?, [leaseExpiresAt] = ?, [claimToken] = ? " +
                "WHERE [id] = ? AND [status] = 'queued' AND [availableAt] = ? AND COALESCE([retryJson], '') = COALESCE(?, '')")).run(startedAt, leaseExpiresAt, claimToken, row.id, row.availableAt, row.retryJson);
            if (!claimed?.changes)
                continue;
            if (database.__jobStopped) {
                // Shutdown can begin while the asynchronous claim statement is in
                // flight. The Job has not reached its handler boundary yet, so return
                // the claim without consuming an attempt. A cancellation that raced
                // the claim remains terminal instead of being resurrected as queued.
                await relinquishUnstartedJobClaim(database, row.id, claimToken);
                return;
            }
            const handler = database.jobs?.find((candidate) => candidate.name === row.handler);
            database.__jobAbortControllers ??= new Map();
            const abortController = new AbortController();
            database.__jobAbortControllers.set(row.id, { claimToken, controller: abortController });
            let handlerStarted = false;
            const attemptTelemetry = database.__jobTelemetry?.start(row);
            let telemetryOutcome = "claim_lost";
            try {
                const jobPayload = JSON.parse(row.payload);
                // Cancellation may commit after the durable claim but before its
                // in-memory controller is registered. Reconcile the exact owned claim
                // before crossing the handler boundary so that window cannot lose the
                // abort signal or affect a newer attempt.
                const claimedState = await database.adapter.prepare(sql("SELECT [cancelRequestedAt] FROM [sporades_jobs] WHERE [id]=? AND [status]='running' AND [claimToken]=?")).get(row.id, claimToken);
                if (!claimedState)
                    continue;
                if (database.__jobStopped) {
                    await relinquishUnstartedJobClaim(database, row.id, claimToken);
                    return;
                }
                if (claimedState?.cancelRequestedAt)
                    abortController.abort();
                if (!handler)
                    throw jobError("UNKNOWN_JOB_HANDLER", "Job handler is no longer declared.", "Restore the handler or inspect the retained Job state.");
                let result;
                if (row.actorUserId === privilegedAuthUserId()) {
                    const context = createMutationContext(database, { userId: row.enqueuedByUserId, displayName: "Job enqueuer", email: null, picture: null, isAuthenticated: false, isGuest: true, provider: "job" }, { ordinaryCredential: false });
                    result = await context.privileged.run({ operation: "jobs.execute", targetResourceKind: "job-queue", signal: abortController.signal, metadata: { jobId: row.id, handler: row.handler, attempt: Number(row.attempts) + 1, ...(row.scheduleName ? { scheduleName: String(row.scheduleName), scheduledFor: String(row.scheduledFor) } : {}) } }, async (privilegedCtx) => {
                        handlerStarted = true;
                        database.__runtimeJobAttempts.set(privilegedCtx, Number(row.attempts) + 1);
                        const releaseResources = bindOrdinaryJobResourceContext(database, privilegedCtx, { id: row.id, claimToken, leaseExpiresAt }, true);
                        try {
                            return await (attemptTelemetry ? attemptTelemetry.run(() => handler.handler(privilegedCtx, jobPayload)) : handler.handler(privilegedCtx, jobPayload));
                        }
                        finally {
                            releaseResources();
                            database.__runtimeJobAttempts.delete(privilegedCtx);
                        }
                    });
                }
                else {
                    const auth = readJobAuthSnapshot(row);
                    const credential = readJobCredentialProvenance(row);
                    // ADR-0057: captured provenance never restores authority to a terminated human.
                    const actorRow = await database.adapter.findAuthUserFileAuthority(String(row.actorUserId));
                    if (actorRow?.lifecycleStatus === "terminated") {
                        throw jobError("JOB_ACTOR_UNAVAILABLE", "The captured Job actor is unavailable.", "The Job's user identity was terminated; enqueue new work under a live actor.");
                    }
                    if (database.__jobStopped) {
                        await relinquishUnstartedJobClaim(database, row.id, claimToken);
                        return;
                    }
                    const context = createMutationContext(database, auth, {
                        credential,
                        requireLiveFileActor: true,
                    });
                    context.signal = abortController.signal;
                    handlerStarted = true;
                    database.__runtimeJobAttempts.set(context, Number(row.attempts) + 1);
                    let handlerFailed = false;
                    const releaseResources = bindOrdinaryJobResourceContext(database, context, { id: row.id, claimToken, leaseExpiresAt });
                    try {
                        result = await (attemptTelemetry ? attemptTelemetry.run(() => handler.handler(context, jobPayload)) : handler.handler(context, jobPayload));
                    }
                    catch (error) {
                        handlerFailed = true;
                        throw error;
                    }
                    finally {
                        releaseResources();
                        revokeCurrentUserFileApi(context);
                        try {
                            await drainCurrentUserFileOperations(context);
                        }
                        catch (error) {
                            if (!handlerFailed)
                                throw error;
                        }
                        finally {
                            database.__runtimeJobAttempts.delete(context);
                        }
                    }
                }
                const resultJson = boundedJobJson(result ?? null, 64 * 1024, "JOB_RESULT_TOO_LARGE", "Job result");
                const completedAt = database.clock.now().toISOString();
                const history = JSON.parse(row.attemptHistory || "[]");
                history.push({ attempt: Number(row.attempts) + 1, startedAt, outcome: "succeeded", completedAt });
                const payloadRetentionUntil = row.handler === STRIPE_EVENT_JOB
                    ? stripeEventPayloadRetentionStorageValue(completedAt)
                    : null;
                const settled = row.handler === STRIPE_EVENT_JOB
                    ? await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET [status] = 'succeeded', [result] = ?, [completedAt] = ?, [leaseExpiresAt] = NULL, [claimToken] = NULL, [attemptHistory] = ?, [payloadRetentionUntil] = ? " +
                        "WHERE [id] = ? AND [status] = 'running' AND [claimToken] = ?")).run(resultJson, completedAt, JSON.stringify(history), payloadRetentionUntil, row.id, claimToken)
                    : await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET [status] = 'succeeded', [result] = ?, [completedAt] = ?, [leaseExpiresAt] = NULL, [claimToken] = NULL, [attemptHistory] = ? " +
                        "WHERE [id] = ? AND [status] = 'running' AND [claimToken] = ?")).run(resultJson, completedAt, JSON.stringify(history), row.id, claimToken);
                if (Number(settled?.changes ?? 0) === 1)
                    telemetryOutcome = "succeeded";
                if (Number(settled?.changes ?? 0) === 0) {
                    const cancellation = await database.adapter.prepare(sql("SELECT [cancelRequestedAt] FROM [sporades_jobs] WHERE [id]=? AND [status]='running' AND [claimToken]=?")).get(row.id, claimToken);
                    if (cancellation?.cancelRequestedAt) {
                        const cancelledAt = database.clock.now().toISOString();
                        const cancellationHistory = JSON.parse(row.attemptHistory || "[]");
                        cancellationHistory.push({ attempt: Number(row.attempts) + 1, startedAt, outcome: "cancelled", code: "ABORTED", completedAt: cancelledAt });
                        const cancelled = await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET [status]='cancelled', [failure]=?, [failedAt]=?, [leaseExpiresAt]=NULL, [claimToken]=NULL, [attemptHistory]=? " +
                            "WHERE [id]=? AND [status]='running' AND [claimToken]=? AND [cancelRequestedAt] IS NOT NULL")).run(JSON.stringify({ code: "ABORTED", message: "Job aborted." }), cancelledAt, JSON.stringify(cancellationHistory), row.id, claimToken);
                        if (Number(cancelled?.changes ?? 0) === 1)
                            telemetryOutcome = "cancelled";
                    }
                }
                if (row.handler === STRIPE_EVENT_JOB && Number(settled?.changes ?? 0) === 1 && typeof payloadRetentionUntil === "string" && isCanonicalJobTimestamp(payloadRetentionUntil)) {
                    scheduleStripeEventPayloadCleanup(database, Date.parse(payloadRetentionUntil));
                }
            }
            catch (error) {
                if (database.__jobStopped && !handlerStarted) {
                    await relinquishUnstartedJobClaim(database, row.id, claimToken);
                    return;
                }
                const runtimeError = error?.cause ?? error;
                if (row.handler === STRIPE_EVENT_JOB && runtimeError?.[atomicStripeFenceContention] === true) {
                    const contention = await deferAtomicStripeFenceContention(database, row.id, claimToken);
                    if (contention === "deferred") {
                        telemetryOutcome = "deferred";
                        continue;
                    }
                    if (contention === "cancelled") {
                        abortController.abort();
                        error = atomicStripeAbortError();
                    }
                }
                if (handlerStarted)
                    database.observability?.capture(error, "job", undefined, { handler: row.handler });
                const handlerFailure = safeJobFailure(error);
                const permanentFailure = error?.retryable === false && handlerFailure.code !== "JOB_FAILED";
                const failedAt = database.clock.now().toISOString();
                const history = JSON.parse(row.attemptHistory || "[]");
                const retry = parsePersistedJobRetry(row.retryJson);
                const abortError = error?.cause ?? error;
                const abortShaped = (abortController.signal.aborted || isResourceAbortError(abortError))
                    && (abortError?.name === "AbortError" || abortError?.code === "ABORT_ERR");
                const cancellation = abortShaped
                    ? await database.adapter.prepare(sql("SELECT [cancelRequestedAt] FROM [sporades_jobs] WHERE [id]=? AND [status]='running' AND [claimToken]=?")).get(row.id, claimToken)
                    : null;
                const cancelled = Boolean(cancellation?.cancelRequestedAt);
                const retryEligible = !cancelled && !permanentFailure && handlerFailure.code !== "JOB_ACTOR_UNAVAILABLE"
                    && retry !== null && Number(row.attempts) + 1 < retry.maxAttempts;
                const retryAvailableAtCandidate = retryEligible ? jobTimestampAfter(database.clock.now(), retry.delayMs) : null;
                const remainingAttempts = retry === null ? 0 : retry.maxAttempts - (Number(row.attempts) + 1);
                const retryAvailableAt = retryAvailableAtCandidate !== null && retry !== null
                    && jobRetryHorizonFits(new Date(retryAvailableAtCandidate), retry, remainingAttempts)
                    ? retryAvailableAtCandidate
                    : null;
                const retryPolicyInvalid = !cancelled && handlerFailure.code !== "JOB_ACTOR_UNAVAILABLE"
                    && (retry === null || (retryEligible && retryAvailableAt === null));
                const failure = retryPolicyInvalid
                    ? invalidJobRetryPolicyFailure()
                    : handlerFailure;
                history.push({ attempt: Number(row.attempts) + 1, startedAt, outcome: cancelled ? "cancelled" : "failed", code: failure.code, completedAt: failedAt });
                if (cancelled) {
                    const changed = await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET [status]='cancelled', [failure]=?, [failedAt]=?, [leaseExpiresAt]=NULL, [claimToken]=NULL, [attemptHistory]=? " +
                        "WHERE [id]=? AND [status]='running' AND [claimToken]=?")).run(JSON.stringify(failure), failedAt, JSON.stringify(history), row.id, claimToken);
                    if (Number(changed?.changes ?? 0) === 1)
                        telemetryOutcome = "cancelled";
                }
                else if (retryAvailableAt !== null) {
                    const changed = await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET [status]='delayed', [availableAt]=?, [leaseExpiresAt]=NULL, [claimToken]=NULL, [attemptHistory]=? " +
                        "WHERE [id]=? AND [status]='running' AND [claimToken]=?")).run(retryAvailableAt, JSON.stringify(history), row.id, claimToken);
                    if (Number(changed?.changes ?? 0) === 1) {
                        telemetryOutcome = "retry";
                        scheduleJobWorkerWake(database, retry.delayMs + 1);
                    }
                }
                else {
                    const changed = await database.adapter.prepare(sql("UPDATE [sporades_jobs] SET [status] = 'failed', [failure] = ?, [failedAt] = ?, [leaseExpiresAt]=NULL, [claimToken]=NULL, [attemptHistory]=? " +
                        "WHERE [id] = ? AND [status]='running' AND [claimToken]=?")).run(boundedJobJson(failure, 8 * 1024, "JOB_FAILURE_TOO_LARGE", "Job failure metadata"), failedAt, JSON.stringify(history), row.id, claimToken);
                    if (Number(changed?.changes ?? 0) === 1)
                        telemetryOutcome = "failed";
                }
            }
            finally {
                attemptTelemetry?.end(telemetryOutcome);
                const activeClaim = database.__jobAbortControllers?.get(row.id);
                if (activeClaim?.claimToken === claimToken)
                    database.__jobAbortControllers.delete(row.id);
                database.__notifyJobStateQueries?.();
            }
        }
    }
    finally {
        database.__jobWorkerRunning = false;
        const rerunRequested = database.__jobWorkerRerunRequested === true;
        database.__jobWorkerRerunRequested = false;
        if (rerunRequested && !database.__jobStopped)
            scheduleCurrentUserJobWorker(database);
    }
}
function createHookErrorResult(error, eventId) {
    return {
        ok: false,
        error: {
            ...(eventId ? { eventId } : {}),
            ...(error?.code ? { code: error.code } : {}),
            message: error?.message || "Mutation hook failed.",
            hint: error?.hint ?? "Check the Capsule mutation hooks and retry the mutation.",
        },
    };
}
/** The bounded unknown-mutation denial every refused or unresolvable mutation name returns. */
function unknownMutationResult(mutationName) {
    return {
        ok: false,
        error: {
            message: `Unknown mutation: ${mutationName}`,
            hint: "Use a mutation defined by the capsule.",
        },
    };
}
async function runInsertMutation(database, context, mutationName, args) {
    const table = resolveTableForAddMutation(database.schema, mutationName);
    if (!table) {
        return unknownMutationResult(mutationName);
    }
    const now = new Date().toISOString();
    const values = {
        id: randomUUID(),
        createdAt: now,
        updatedAt: now,
    };
    try {
        for (const field of table.fields) {
            if (field.name === "ownerId") {
                values[field.name] = context.auth.userId;
                continue;
            }
            if (field.name === "text") {
                values[field.name] = String(args[0] ?? "");
                continue;
            }
            const positionalIndex = table.fields.filter((candidate) => candidate.name !== "ownerId").indexOf(field);
            if (args[positionalIndex] !== undefined) {
                values[field.name] = await fieldValueForWrite(database, field, args[positionalIndex]);
                continue;
            }
            if (field.defaultValue !== undefined) {
                values[field.name] = await fieldValueForWrite(database, field, field.defaultValue);
            }
            else {
                values[field.name] = null;
            }
        }
    }
    catch (error) {
        return { ok: false, error: { message: error.message, hint: error.hint } };
    }
    const missingField = table.fields.find((field) => values[field.name] === undefined);
    if (missingField) {
        return {
            ok: false,
            error: {
                message: `Missing value for field: ${missingField.name}`,
                hint: "Pass a value accepted by the capsule mutation.",
            },
        };
    }
    await runTableWriteWithAcl(database, table, "insert", null, deserializeRow(table, values), () => context, async () => {
        await database.adapter.insertAppRow(table, values);
        database.rowCache.clear();
    });
    return { ok: true, error: null };
}
async function runUpdateMutation(database, context, mutationName, args) {
    const resolved = resolveTableForUpdateMutation(database.schema, mutationName);
    if (!resolved) {
        return unknownMutationResult(mutationName);
    }
    const [id, value] = args;
    if (!id) {
        return {
            ok: false,
            error: {
                message: "Missing value for field: id",
                hint: "Pass a value accepted by the capsule mutation.",
            },
        };
    }
    if (value === undefined) {
        return {
            ok: false,
            error: {
                message: `Missing value for field: ${resolved.field.name}`,
                hint: "Pass a value accepted by the capsule mutation.",
            },
        };
    }
    const now = new Date().toISOString();
    const ownerScoped = resolved.table.fields.some((field) => field.name === "ownerId");
    const previousRow = (await database.adapter.selectAppRows(resolved.table, {
        ownerId: ownerScoped ? context.auth.userId : undefined,
        where: { fieldName: "id", value: String(id) },
        limit: 1,
    }))[0] ?? null;
    let nextValue;
    try {
        nextValue = await fieldValueForWrite(database, resolved.field, value);
    }
    catch (error) {
        return { ok: false, error: { message: error.message, hint: error.hint } };
    }
    const write = async () => {
        await database.adapter.updateAppRow(resolved.table, id, {
            [resolved.field.name]: nextValue,
            updatedAt: now,
        }, { ownerId: ownerScoped ? context.auth.userId : undefined });
        database.rowCache.clear();
    };
    if (previousRow) {
        const previous = deserializeRow(resolved.table, previousRow);
        const next = {
            ...previous,
            updatedAt: now,
            [resolved.field.name]: deserializeFieldValue(resolved.field, nextValue),
        };
        await runTableWriteWithAcl(database, resolved.table, "update", previous, next, () => context, write);
    }
    else {
        await write();
    }
    return { ok: true, error: null };
}
function formatMutationResult(message, mutationName, result) {
    const formatted = {
        id: message.id,
        type: "mutation.result",
        data: result.data ?? null,
        error: result.error,
    };
    if (message.mutation) {
        formatted.mutation = mutationName;
    }
    else if (message.name) {
        formatted.ok = result.ok;
    }
    return formatted;
}
function resolveTableForQuery(schema, queryName) {
    return schema.tables.find((table) => table.name === queryName) ?? null;
}
function resolveTableForAddMutation(schema, mutationName) {
    if (!mutationName.startsWith("add") || mutationName.length <= 3) {
        return null;
    }
    const tableName = tableNameForSingular(mutationName.slice(3));
    return schema.tables.find((table) => table.name === tableName) ?? null;
}
function resolveTableForUpdateMutation(schema, mutationName) {
    const match = mutationName.match(/^update([A-Z][A-Za-z0-9]*?)([A-Z][A-Za-z0-9]*)$/);
    if (!match) {
        return null;
    }
    const table = schema.tables.find((candidate) => candidate.name === tableNameForSingular(match[1]));
    if (!table) {
        return null;
    }
    const fieldName = `${match[2][0].toLowerCase()}${match[2].slice(1)}`;
    const field = table.fields.find((candidate) => candidate.name === fieldName);
    return field ? { table, field } : null;
}
function tableNameForSingular(singular) {
    return `${singular[0].toLowerCase()}${singular.slice(1)}s`;
}
function rowToApiValue(row, table) {
    const value = { ...row };
    for (const field of table.fields) {
        if (field.kind === "Boolean") {
            value[field.name] = value[field.name] === null ? null : Boolean(value[field.name]);
        }
        else if (field.kind === "Json") {
            value[field.name] = value[field.name] === null ? null : JSON.parse(value[field.name]);
        }
        if (field.kind === "Number") {
            value[field.name] = value[field.name] === null ? null : Number(value[field.name]);
        }
    }
    return value;
}
//# sourceMappingURL=server-runtime-source.js.map