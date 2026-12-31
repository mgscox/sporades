# Changes

## v0.9.56 - 2026-12-31

Changes since v0.9.55.

### 🚀 Features

- Add a Capsule file-read hook (#433) (31b03663).

### 🔧 Improvements

- Regenerate dist and bin [skip ci] (3bd70ea5).

### 📝 Documentation

- Serialize release preparation with publication (#432) (486d2678).
- Update documentation files in the working tree: docs/api/assets/navigation.js, docs/api/assets/search.js, docs/api/functions/server.Boolean.html, docs/api/functions/server.capsule.html, docs/api/functions/server.Date.html, docs/api/functions/server.emailEvent.html, docs/api/functions/server.endpoint.html, docs/api/functions/server.endpointError.html, docs/api/functions/server.endpointFor.html, docs/api/functions/server.job.html, docs/api/functions/server.Json.html, docs/api/functions/server.message.html, docs/api/functions/server.mutation.html, docs/api/functions/server.Number.html, docs/api/functions/server.query.html, docs/api/functions/server.Reference.html, docs/api/functions/server.requireAuth.html, docs/api/functions/server.requireUserAuth.html, docs/api/functions/server.schedule.html, docs/api/functions/server.String.html, docs/api/functions/server.stripeEvent.html, docs/api/functions/server.table.html, docs/api/modules/server.html, docs/api/types/server.AccessKeyCredentialProvenance.html, docs/api/types/server.AccessKeyRevocationCause.html, docs/api/types/server.AccessKeyStatus.html, docs/api/types/server.AccessKeySummary.html, docs/api/types/server.AiApi.html, docs/api/types/server.AiApiKind.html, docs/api/types/server.AiChatInput.html, docs/api/types/server.AiChatResult.html, docs/api/types/server.AiErrorCode.html, docs/api/types/server.AiMessage.html, docs/api/types/server.AiProviderOverride.html, docs/api/types/server.AiUsage.html, docs/api/types/server.AtomicStripeConsequenceContext.html, docs/api/types/server.AtomicStripeEventDefinition.html, docs/api/types/server.AtomicStripeEventHandler.html, docs/api/types/server.AuthContext.html, docs/api/types/server.AuthGuardedHandler.html, docs/api/types/server.AutoFields.html, docs/api/types/server.Capsule.html, docs/api/types/server.CapsuleContext.html, docs/api/types/server.CapsuleDefinition.html, docs/api/types/server.CapsuleFileAccessKeyPolicy.html, docs/api/types/server.CapsuleFilesDefinition.html, docs/api/types/server.CapsuleHooks.html, docs/api/types/server.CapsuleServices.html, docs/api/types/server.CapsuleTableDefinition.html, docs/api/types/server.ContextKind.html, docs/api/types/server.ContextMiddleware.html, docs/api/types/server.CreateServiceUserInput.html, docs/api/types/server.CredentialKind.html, docs/api/types/server.CredentialProvenance.html, docs/api/types/server.CurrentUserAccessKeysApi.html, docs/api/types/server.CurrentUserFilesApi.html, docs/api/types/server.CurrentUserTeamBillingApi.html, docs/api/types/server.CurrentUserTeamsApi.html, docs/api/types/server.DatabaseFromSchema.html, docs/api/types/server.DeclarativeRequireAuthOptions.html, docs/api/types/server.EmailEventDefinition.html, docs/api/types/server.EmailEventHandler.html, docs/api/types/server.EmailEventKind.html, docs/api/types/server.EndpointBodyBytes.html, docs/api/types/server.EndpointBuilder.html, docs/api/types/server.EndpointContext.html, docs/api/types/server.EndpointDefinition.html, docs/api/types/server.EndpointErrorHeaders.html, docs/api/types/server.EndpointFileAttachmentApi.html, docs/api/types/server.EndpointFileAttachmentContext.html, docs/api/types/server.EndpointFileAttachmentHandler.html, docs/api/types/server.EndpointFileAttachmentOptions.html, docs/api/types/server.EndpointFileAttachmentOptionsDeclaration.html, docs/api/types/server.EndpointFileAttachmentReference.html, docs/api/types/server.EndpointFileAttachmentResponse.html, docs/api/types/server.EndpointFileIngressApi.html, docs/api/types/server.EndpointFileIngressInspection.html, docs/api/types/server.EndpointFileIngressLease.html, docs/api/types/server.EndpointFileMetadata.html, docs/api/types/server.EndpointHandler.html, docs/api/types/server.EndpointOptions.html, docs/api/types/server.EndpointRequest.html, docs/api/types/server.FieldValue.html, docs/api/types/server.FileIngressOptions.html, docs/api/types/server.FileReadAccess.html, docs/api/types/server.FileReadEvent.html, docs/api/types/server.FileReadHook.html, docs/api/types/server.FileReadHookContext.html, docs/api/types/server.InsertValues.html, docs/api/types/server.IssueAccessKeyInput.html, docs/api/types/server.JobApi.html, docs/api/types/server.JobDefinition.html, docs/api/types/server.JobHandlerContext.html, docs/api/types/server.JobState.html, docs/api/types/server.JobStatus.html, docs/api/types/server.JobSummary.html, docs/api/types/server.LifecycleContinuationApi.html, docs/api/types/server.ListAccessKeysOptions.html, docs/api/types/server.Logger.html, docs/api/types/server.MailAddress.html, docs/api/types/server.MailApi.html, docs/api/types/server.MailSendInput.html, docs/api/types/server.MailSendResult.html, docs/api/types/server.MessageApi.html, docs/api/types/server.MessageDefinition.html, docs/api/types/server.MessageHandler.html, docs/api/types/server.MessageScope.html, docs/api/types/server.MiddlewareContext.html, docs/api/types/server.MutationDefinition.html, docs/api/types/server.MutationHandler.html, docs/api/types/server.MutationHook.html, docs/api/types/server.MutationHookEvent.html, docs/api/types/server.MutationResult.html, docs/api/types/server.OrderDirection.html, docs/api/types/server.PasswordResetLink.html, docs/api/types/server.PasswordResetMailOptions.html, docs/api/types/server.PrivilegedAccessKeysApi.html, docs/api/types/server.PrivilegedAccessKeySummary.html, docs/api/types/server.PrivilegedApi.html, docs/api/types/server.PrivilegedAuthContext.html, docs/api/types/server.PrivilegedContext.html, docs/api/types/server.PrivilegedFileApi.html, docs/api/types/server.PrivilegedFileError.html, docs/api/types/server.PrivilegedFileListOptions.html, docs/api/types/server.PrivilegedFileListPage.html, docs/api/types/server.PrivilegedFileMetadata.html, docs/api/types/server.PrivilegedListedFileMetadata.html, docs/api/types/server.PrivilegedOwnedFileMetadata.html, docs/api/types/server.PrivilegedPublicFileUrl.html, docs/api/types/server.PrivilegedResult.html, docs/api/types/server.PrivilegedRunOptions.html, docs/api/types/server.PrivilegedTeamBillingApi.html, docs/api/types/server.PrivilegedTeamBillingQuarantine.html, docs/api/types/server.PrivilegedTeamJoinLink.html, docs/api/types/server.PrivilegedTeamsApi.html, docs/api/types/server.QueryDefinition.html, docs/api/types/server.QueryHandler.html, docs/api/types/server.RateLimitOptions.html, docs/api/types/server.RateLimitResult.html, docs/api/types/server.ReadOnlyDatabaseFromSchema.html, docs/api/types/server.ReadOnlyTableApi.html, docs/api/types/server.RegistrationAdmission.html, docs/api/types/server.RegistrationEvidence.html, docs/api/types/server.RegistrationThrottleConfig.html, docs/api/types/server.RequireAuthOptions.html, docs/api/types/server.ResourceAdapterSupport.html, docs/api/types/server.ResourceIdentity.html, docs/api/types/server.ResourceNotification.html, docs/api/types/server.ResourceNotificationIntentStatus.html, docs/api/types/server.ResourceNotificationRecipientStatus.html, docs/api/types/server.ResourceRunOptions.html, docs/api/types/server.ResourcesApi.html, docs/api/types/server.ResourceScope.html, docs/api/types/server.ResourceStatus.html, docs/api/types/server.ResourceStatusOptions.html, docs/api/types/server.RotateAccessKeyOptions.html, docs/api/types/server.RowFromFields.html, docs/api/types/server.ScheduleContext.html, docs/api/types/server.ScheduleDefinition.html, docs/api/types/server.ScheduleInspectionApi.html, docs/api/types/server.ScheduleLatestOccurrence.html, docs/api/types/server.ScheduleOccurrence.html, docs/api/types/server.SchedulePayloadFactory.html, docs/api/types/server.ScheduleSummary.html, docs/api/types/server.SchemaDefinition.html, docs/api/types/server.SecurityConfig.html, docs/api/types/server.ServerAuthApi.html, docs/api/types/server.ServerEnvConfig.html, docs/api/types/server.ServerFileMetadata.html, docs/api/types/server.ServiceUsersApi.html, docs/api/types/server.ServiceUserStatus.html, docs/api/types/server.ServiceUserSummary.html, docs/api/types/server.SessionCredentialProvenance.html, docs/api/types/server.SessionlessEndpointContext.html, docs/api/types/server.SessionlessEndpointHandler.html, docs/api/types/server.SessionlessEndpointOptions.html, docs/api/types/server.StripeEventDefinition.html, docs/api/types/server.StripeEventHandler.html, docs/api/types/server.TableAclRules.html, docs/api/types/server.TableApi.html, docs/api/types/server.TableDefinition.html, docs/api/types/server.TeamApplicationRoleChanges.html, docs/api/types/server.TeamBillingAuthorityContext.html, docs/api/types/server.TeamBillingAuthorityDecision.html, docs/api/types/server.TeamBillingAuthorityInput.html, docs/api/types/server.TeamBillingCardIdentity.html, docs/api/types/server.TeamBillingDefinition.html, docs/api/types/server.TeamBillingInterval.html, docs/api/types/server.TeamBillingOperation.html, docs/api/types/server.TeamBillingPriceBinding.html, docs/api/types/server.TeamBillingProductDeclaration.html, docs/api/types/server.TeamBillingProjection.html, docs/api/types/server.TeamBillingQuantityPolicy.html, docs/api/types/server.TeamBillingStripeBinding.html, docs/api/types/server.TeamCreateAdmissionContext.html, docs/api/types/server.TeamCreateAdmissionDecision.html, docs/api/types/server.TeamCreateAdmissionInput.html, docs/api/types/server.TeamDestructivePolicyContext.html, docs/api/types/server.TeamDestructivePolicyDecision.html, docs/api/types/server.TeamDestructivePolicyInput.html, docs/api/types/server.TeamJoinAdmissionContext.html, docs/api/types/server.TeamJoinAdmissionDecision.html, docs/api/types/server.TeamJoinAdmissionInput.html, docs/api/types/server.TeamJoinLink.html, docs/api/types/server.TeamJoinLinkInspection.html, docs/api/types/server.TeamJoinLinkValidation.html, docs/api/types/server.TeamLifecycleSnapshot.html, docs/api/types/server.TeamMemberCountResult.html, docs/api/types/server.TeamMembersListOptions.html, docs/api/types/server.TeamMembersListResult.html, docs/api/types/server.TeamMemberSummary.html, docs/api/types/server.TeamSummary.html, docs/api/types/server.TerminateHumanIdentityResult.html, docs/api/types/server.UpdateValues.html, docs/api/types/server.ValidatedLifecycleOperation.html, docs/api/types/server.VerifiedEmailEvent.html, docs/api/variables/server.acl.html.

## Unreleased

- Add `files.afterRead`, a best-effort Capsule hook that receives metadata about
  each File read response after it ends, including range, bytes sent and completion.

## v0.9.55 - 2026-12-30

Changes since v0.9.54.

### 🐛 Bug Fixes

- Fix the tests blocking the npm release and reuse unpublished versions (#430) (2142a6a1).

### 🔧 Improvements

- Regenerate dist and bin [skip ci] (ec950aac).

### 📝 Documentation

- Serve File reads as streamed, seekable responses (#428) (b1aa5360).

## v0.9.54 - 2026-11-16

Changes since v0.9.53.

### 🐛 Bug Fixes

- Fix QA cancellation accounting for buffered results (#426) (2c80116e).

## v0.9.53 - 2026-11-16

Changes since v0.9.52.

### 🐛 Bug Fixes

- Require Caddy 2.9.1 and install it from the official repository (#424) (f83f017b).

## v0.9.52 - 2026-11-15

Changes since v0.9.51.

### 🚀 Features

- Add Capsule-owned MCP Todo pilot (#413) (e6f84d21).
- Add user-level Stripe trials with required card collection (#409) (58229869).
- Period-end Team Billing plan changes through Subscription Schedules (#393) (d30fa5be).

### 🐛 Bug Fixes

- Keep asset encoding compatible with Caddy 2.6 (69f69d66).
- Compress Hosted Capsule static assets (413b05d4).
- Derive mail identity from effective sender domain (#416) (ff118aa3).
- Keep initial Todo key load silent (#418) (#420) (6591e8af).
- Disable Todo agent creation without selected scopes (#419) (f3aba0d6).

### 🔧 Improvements

- Regenerate dist and bin [skip ci] (beab80ef).
- Regenerate dist and bin [skip ci] (f75d5d4f).
- Regenerate dist and bin [skip ci] (3b2782cd).
- Regenerate dist and bin [skip ci] (aaf8c4d3).
- Use GLM 5.3 Flash exclusively for PR-Agent (#415) (5692cb6c).
- Regenerate dist and bin [skip ci] (c7afd7ae).
- Regenerate dist and bin [skip ci] (25a11d71).
- Install PR-Agent with OpenRouter for Sporades QA (#403) (515b2dc7).
- Regenerate dist and bin [skip ci] (4ff9c4bb).

### 📝 Documentation

- Expose server-only card identity tokens (#410) (1367df14).
- Require explicit Stripe Tax configuration for Checkout (#411) (c2dfbb13).
- GlitchTip WebSocket constructor failures (#405) (dc489d46).
- Add verification points for publishing a new Capsule (#402) (536f60c7).

## Unreleased

- Add server-only keyed card identity reads and durable Team Billing capture (#406).
- Durable Stripe event delivery removes only `fingerprint` keys from `raw`;
  PaymentMethod IDs, metadata and `objectId` remain available to Capsule handlers.
- Keep Team Billing card capture pending while payment-method evidence is absent;
  five automatic generations back off by 1, 5, 25 and 125 minutes, then stop as
  `unavailable`. The budget and due time survive restarts. Cancelled/replaced
  billing stops capture early; verified events may wake one bounded generation
  after exhaustion. Trial gates must deny pending/unavailable results and enforce
  their own deadline.

## v0.9.51 - 2026-11-11

Changes since v0.9.50.

### 🚀 Features

- Add durable Team Billing plan-change previews (#395) (486659c8).

### 🐛 Bug Fixes

- Drop node's aggregate counts once resource exhaustion is declared (#399) (f8701a78).

### 📦 Packaging

- Replace fake-pause timing windows with release gates (#398) (76c83b04).

## v0.9.50 - 2026-11-10

Changes since v0.9.49.

### 🔧 Improvements

- Regenerate dist and bin [skip ci] (5fcd6bf7).

### 🧪 Tests

- Prove read-only inspection with a lock gate, not a 300 ms budget (#396) (d2364b3b).

## v0.9.49 - 2026-11-10

Changes since v0.9.48.

### 🚀 Features

- Add durable Team Billing currency handover (#390) (3ff0098d).

### 🐛 Bug Fixes

- Accept a ClamAV readiness proof at the exact deadline regardless of timer order (#391) (981dc6b7).
- Fix flexible Team Billing interval upgrades and Portal attestation (#375) (b9ae863a).

### 🔧 Improvements

- Regenerate dist and bin [skip ci] (18618f11).
- Regenerate dist and bin [skip ci] (2a3acb23).
- Regenerate dist and bin [skip ci] (f54def91).

### 📝 Documentation

- Update documentation files in the working tree: docs/api/assets/navigation.js, docs/api/assets/search.js, docs/api/functions/client.createHooks.html, docs/api/functions/client.createInfernoAdapters.html, docs/api/functions/client.createLitControllers.html, docs/api/functions/client.createSolidPrimitives.html, docs/api/functions/client.createSvelteStores.html, docs/api/functions/client.createVueComposables.html, docs/api/functions/client.isAuthenticated.html, docs/api/functions/client.onMessage.html, docs/api/functions/client.sendMessage.html, docs/api/functions/server.Boolean.html, docs/api/functions/server.capsule.html, docs/api/functions/server.Date.html, docs/api/functions/server.emailEvent.html, docs/api/functions/server.endpoint.html, docs/api/functions/server.endpointError.html, docs/api/functions/server.endpointFor.html, docs/api/functions/server.job.html, docs/api/functions/server.Json.html, docs/api/functions/server.message.html, docs/api/functions/server.mutation.html, docs/api/functions/server.Number.html, docs/api/functions/server.query.html, docs/api/functions/server.Reference.html, docs/api/functions/server.requireAuth.html, docs/api/functions/server.requireUserAuth.html, docs/api/functions/server.schedule.html, docs/api/functions/server.String.html, docs/api/functions/server.stripeEvent.html, docs/api/functions/server.table.html, docs/api/interfaces/client.PrerenderApi.html, docs/api/interfaces/client.PrerenderBoundary.html, docs/api/modules/client.html, docs/api/types/client.AccessKeyError.html, docs/api/types/client.AccessKeyErrorCode.html, docs/api/types/client.AccessKeyListPage.html, docs/api/types/client.AccessKeyRevocationCause.html, docs/api/types/client.AccessKeysApi.html, docs/api/types/client.AccessKeySecretResult.html, docs/api/types/client.AccessKeyStatus.html, docs/api/types/client.AccessKeySummary.html, docs/api/types/client.HookPrimitives.html, docs/api/types/client.InfernoAdapterHost.html, docs/api/types/client.InfernoAuthAdapter.html, docs/api/types/client.InfernoMutationAdapter.html, docs/api/types/client.InfernoObservedAdapter.html, docs/api/types/client.InfernoQueryAdapter.html, docs/api/types/client.IssueAccessKeyInput.html, docs/api/types/client.ListAccessKeysOptions.html, docs/api/types/client.LitAuthController.html, docs/api/types/client.LitMutationController.html, docs/api/types/client.LitQueryController.html, docs/api/types/client.LitReactiveController.html, docs/api/types/client.LitReactiveControllerHost.html, docs/api/types/client.MutationsApi.html, docs/api/types/client.MutationState.html, docs/api/types/client.QueriesApi.html, docs/api/types/client.QueryState.html, docs/api/types/client.RotateAccessKeyOptions.html, docs/api/types/client.SolidAccessor.html, docs/api/types/client.SolidAuth.html, docs/api/types/client.SolidMutation.html, docs/api/types/client.SolidMutationState.html, docs/api/types/client.SolidPrimitiveInputs.html, docs/api/types/client.SolidSignalSetter.html, docs/api/types/client.SporadesHooks.html, docs/api/types/client.SporadesInfernoAdapters.html, docs/api/types/client.SporadesLitControllers.html, docs/api/types/client.SporadesSolidPrimitives.html, docs/api/types/client.SporadesSvelteStores.html, docs/api/types/client.SporadesVueComposables.html, docs/api/types/client.SvelteAuthStore.html, docs/api/types/client.SvelteMutationStore.html, docs/api/types/client.SvelteReadable.html, docs/api/types/client.TeamBillingApi.html, docs/api/types/client.TeamBillingCurrencyHandoverRequest.html, docs/api/types/client.TeamBillingCurrencyHandoverResult.html, docs/api/types/client.TeamBillingErasureRequest.html, docs/api/types/client.TeamBillingErasureResult.html, docs/api/types/client.TeamBillingPaymentAction.html, docs/api/types/client.TeamBillingPlanTransitionRequest.html, docs/api/types/client.TeamBillingPlanTransitionResult.html, docs/api/types/client.TeamBillingPortalRequest.html, docs/api/types/client.TeamBillingPortalResult.html, docs/api/types/client.UseAuthState.html, docs/api/types/client.VueComposablePrimitives.html, docs/api/types/client.VueMutationState.html, docs/api/types/server.AtomicStripeConsequenceContext.html, docs/api/types/server.AtomicStripeEventDefinition.html, docs/api/types/server.AtomicStripeEventHandler.html, docs/api/types/server.AuthGuardedHandler.html, docs/api/types/server.Capsule.html, docs/api/types/server.CapsuleContext.html, docs/api/types/server.CapsuleDefinition.html, docs/api/types/server.CapsuleFileAccessKeyPolicy.html, docs/api/types/server.CapsuleHooks.html, docs/api/types/server.CapsuleServices.html, docs/api/types/server.ContextKind.html, docs/api/types/server.ContextMiddleware.html, docs/api/types/server.CurrentUserFilesApi.html, docs/api/types/server.CurrentUserTeamBillingApi.html, docs/api/types/server.CurrentUserTeamsApi.html, docs/api/types/server.DeclarativeRequireAuthOptions.html, docs/api/types/server.EmailEventDefinition.html, docs/api/types/server.EmailEventHandler.html, docs/api/types/server.EmailEventKind.html, docs/api/types/server.EndpointBodyBytes.html, docs/api/types/server.EndpointBuilder.html, docs/api/types/server.EndpointContext.html, docs/api/types/server.EndpointDefinition.html, docs/api/types/server.EndpointErrorHeaders.html, docs/api/types/server.EndpointFileAttachmentApi.html, docs/api/types/server.EndpointFileAttachmentContext.html, docs/api/types/server.EndpointFileAttachmentHandler.html, docs/api/types/server.EndpointFileAttachmentOptions.html, docs/api/types/server.EndpointFileAttachmentOptionsDeclaration.html, docs/api/types/server.EndpointFileAttachmentReference.html, docs/api/types/server.EndpointFileAttachmentResponse.html, docs/api/types/server.EndpointFileIngressApi.html, docs/api/types/server.EndpointFileIngressInspection.html, docs/api/types/server.EndpointFileIngressLease.html, docs/api/types/server.EndpointFileMetadata.html, docs/api/types/server.EndpointHandler.html, docs/api/types/server.EndpointOptions.html, docs/api/types/server.EndpointRequest.html, docs/api/types/server.FileIngressOptions.html, docs/api/types/server.JobApi.html, docs/api/types/server.JobDefinition.html, docs/api/types/server.JobHandlerContext.html, docs/api/types/server.JobState.html, docs/api/types/server.JobStatus.html, docs/api/types/server.JobSummary.html, docs/api/types/server.MessageApi.html, docs/api/types/server.MessageDefinition.html, docs/api/types/server.MessageHandler.html, docs/api/types/server.MessageScope.html, docs/api/types/server.MiddlewareContext.html, docs/api/types/server.MutationDefinition.html, docs/api/types/server.MutationHandler.html, docs/api/types/server.MutationHook.html, docs/api/types/server.MutationHookEvent.html, docs/api/types/server.MutationResult.html, docs/api/types/server.PasswordResetLink.html, docs/api/types/server.PasswordResetMailOptions.html, docs/api/types/server.PrivilegedApi.html, docs/api/types/server.PrivilegedAuthContext.html, docs/api/types/server.PrivilegedContext.html, docs/api/types/server.PrivilegedFileApi.html, docs/api/types/server.PrivilegedFileError.html, docs/api/types/server.PrivilegedFileListOptions.html, docs/api/types/server.PrivilegedFileListPage.html, docs/api/types/server.PrivilegedFileMetadata.html, docs/api/types/server.PrivilegedListedFileMetadata.html, docs/api/types/server.PrivilegedOwnedFileMetadata.html, docs/api/types/server.PrivilegedPublicFileUrl.html, docs/api/types/server.PrivilegedResult.html, docs/api/types/server.PrivilegedRunOptions.html, docs/api/types/server.PrivilegedTeamBillingApi.html, docs/api/types/server.PrivilegedTeamBillingQuarantine.html, docs/api/types/server.PrivilegedTeamsApi.html, docs/api/types/server.QueryDefinition.html, docs/api/types/server.QueryHandler.html, docs/api/types/server.RateLimitOptions.html, docs/api/types/server.RateLimitResult.html, docs/api/types/server.RegistrationAdmission.html, docs/api/types/server.RegistrationEvidence.html, docs/api/types/server.RegistrationThrottleConfig.html, docs/api/types/server.ResourceAdapterSupport.html, docs/api/types/server.ResourceIdentity.html, docs/api/types/server.ResourceNotification.html, docs/api/types/server.ResourceNotificationIntentStatus.html, docs/api/types/server.ResourceNotificationRecipientStatus.html, docs/api/types/server.ResourceRunOptions.html, docs/api/types/server.ResourcesApi.html, docs/api/types/server.ResourceScope.html, docs/api/types/server.ResourceStatus.html, docs/api/types/server.ResourceStatusOptions.html, docs/api/types/server.ScheduleContext.html, docs/api/types/server.ScheduleDefinition.html, docs/api/types/server.ScheduleInspectionApi.html, docs/api/types/server.ScheduleLatestOccurrence.html, docs/api/types/server.ScheduleOccurrence.html, docs/api/types/server.SchedulePayloadFactory.html, docs/api/types/server.ScheduleSummary.html, docs/api/types/server.SecurityConfig.html, docs/api/types/server.ServerEnvConfig.html, docs/api/types/server.ServerFileMetadata.html, docs/api/types/server.SessionlessEndpointContext.html, docs/api/types/server.SessionlessEndpointHandler.html, docs/api/types/server.SessionlessEndpointOptions.html, docs/api/types/server.StripeEventDefinition.html, docs/api/types/server.StripeEventHandler.html, docs/api/types/server.TeamBillingAuthorityContext.html, docs/api/types/server.TeamBillingAuthorityDecision.html, docs/api/types/server.TeamBillingAuthorityInput.html, docs/api/types/server.TeamBillingDefinition.html, docs/api/types/server.TeamBillingOperation.html, docs/api/types/server.TeamBillingProjection.html, docs/api/types/server.VerifiedEmailEvent.html, docs/api/variables/client.accessKeys.html, docs/api/variables/client.auth.html, docs/api/variables/client.files.html, docs/api/variables/client.journey.html, docs/api/variables/client.mutations.html, docs/api/variables/client.preferences.html, docs/api/variables/client.prerender.html, docs/api/variables/client.queries.html, docs/api/variables/client.teamBilling.html, docs/api/variables/client.teams.html.

### 🧪 Tests

- Settle mutation rebroadcasts before later steps write (#392) (c705e063).

## v0.9.48 - 2026-11-10

Changes since v0.9.47.

### 🚀 Features

- Team Billing payment-action recovery and resume-and-switch (#384) (2d107232).
- Support Team Billing plan transitions during trials (1640a522).

### 🐛 Bug Fixes

- Pass the custom QA reporter as a file:// URL so the gate runs on Windows (#388) (7b637423).

### 🔧 Improvements

- Regenerate dist and bin [skip ci] (e744d91f).
- Regenerate dist and bin [skip ci] (0a87383d).
- Regenerate dist and bin [skip ci] (727bcf4a).
- Regenerate dist and bin [skip ci] (a5f590c2).

### 📝 Documentation

- Support regional currencies in Team Billing Prices (#373) (490b0d2f).
- Install the packed candidate in telemetry Capsule (e693d30a).
- Guard telemetry acceptance prerequisites and readiness (537a72a2).
- Update documentation files in the working tree: docs/api/assets/navigation.js, docs/api/assets/search.js, docs/api/functions/server.Boolean.html, docs/api/functions/server.capsule.html, docs/api/functions/server.Date.html, docs/api/functions/server.emailEvent.html, docs/api/functions/server.endpoint.html, docs/api/functions/server.endpointError.html, docs/api/functions/server.endpointFor.html, docs/api/functions/server.job.html, docs/api/functions/server.Json.html, docs/api/functions/server.message.html, docs/api/functions/server.mutation.html, docs/api/functions/server.Number.html, docs/api/functions/server.query.html, docs/api/functions/server.Reference.html, docs/api/functions/server.requireAuth.html, docs/api/functions/server.requireUserAuth.html, docs/api/functions/server.schedule.html, docs/api/functions/server.String.html, docs/api/functions/server.stripeEvent.html, docs/api/functions/server.table.html, docs/api/functions/stripe.validateTeamBillingPriceEvidence.html, docs/api/modules/server.html, docs/api/modules/stripe.html, docs/api/types/client.TeamBillingCheckoutRequest.html, docs/api/types/client.TeamBillingPlanTransitionRequest.html, docs/api/types/client.TeamBillingPlanTransitionResult.html, docs/api/types/client.TeamBillingProjection.html, docs/api/types/server.AtomicStripeConsequenceContext.html, docs/api/types/server.AtomicStripeEventDefinition.html, docs/api/types/server.AtomicStripeEventHandler.html, docs/api/types/server.AuthGuardedHandler.html, docs/api/types/server.Capsule.html, docs/api/types/server.CapsuleContext.html, docs/api/types/server.CapsuleDefinition.html, docs/api/types/server.CapsuleFileAccessKeyPolicy.html, docs/api/types/server.CapsuleHooks.html, docs/api/types/server.CapsuleServices.html, docs/api/types/server.ContextKind.html, docs/api/types/server.ContextMiddleware.html, docs/api/types/server.CurrentUserFilesApi.html, docs/api/types/server.CurrentUserTeamBillingApi.html, docs/api/types/server.CurrentUserTeamsApi.html, docs/api/types/server.DeclarativeRequireAuthOptions.html, docs/api/types/server.EmailEventDefinition.html, docs/api/types/server.EmailEventHandler.html, docs/api/types/server.EmailEventKind.html, docs/api/types/server.EndpointBodyBytes.html, docs/api/types/server.EndpointBuilder.html, docs/api/types/server.EndpointContext.html, docs/api/types/server.EndpointDefinition.html, docs/api/types/server.EndpointErrorHeaders.html, docs/api/types/server.EndpointFileAttachmentApi.html, docs/api/types/server.EndpointFileAttachmentContext.html, docs/api/types/server.EndpointFileAttachmentHandler.html, docs/api/types/server.EndpointFileAttachmentOptions.html, docs/api/types/server.EndpointFileAttachmentOptionsDeclaration.html, docs/api/types/server.EndpointFileAttachmentReference.html, docs/api/types/server.EndpointFileAttachmentResponse.html, docs/api/types/server.EndpointFileIngressApi.html, docs/api/types/server.EndpointFileIngressInspection.html, docs/api/types/server.EndpointFileIngressLease.html, docs/api/types/server.EndpointFileMetadata.html, docs/api/types/server.EndpointHandler.html, docs/api/types/server.EndpointOptions.html, docs/api/types/server.EndpointRequest.html, docs/api/types/server.FileIngressOptions.html, docs/api/types/server.JobApi.html, docs/api/types/server.JobDefinition.html, docs/api/types/server.JobHandlerContext.html, docs/api/types/server.JobState.html, docs/api/types/server.JobStatus.html, docs/api/types/server.JobSummary.html, docs/api/types/server.MessageApi.html, docs/api/types/server.MessageDefinition.html, docs/api/types/server.MessageHandler.html, docs/api/types/server.MessageScope.html, docs/api/types/server.MiddlewareContext.html, docs/api/types/server.MutationDefinition.html, docs/api/types/server.MutationHandler.html, docs/api/types/server.MutationHook.html, docs/api/types/server.MutationHookEvent.html, docs/api/types/server.MutationResult.html, docs/api/types/server.PasswordResetLink.html, docs/api/types/server.PasswordResetMailOptions.html, docs/api/types/server.PrivilegedApi.html, docs/api/types/server.PrivilegedAuthContext.html, docs/api/types/server.PrivilegedContext.html, docs/api/types/server.PrivilegedFileApi.html, docs/api/types/server.PrivilegedFileError.html, docs/api/types/server.PrivilegedFileListOptions.html, docs/api/types/server.PrivilegedFileListPage.html, docs/api/types/server.PrivilegedFileMetadata.html, docs/api/types/server.PrivilegedListedFileMetadata.html, docs/api/types/server.PrivilegedOwnedFileMetadata.html, docs/api/types/server.PrivilegedPublicFileUrl.html, docs/api/types/server.PrivilegedResult.html, docs/api/types/server.PrivilegedRunOptions.html, docs/api/types/server.PrivilegedTeamBillingApi.html, docs/api/types/server.PrivilegedTeamBillingQuarantine.html, docs/api/types/server.PrivilegedTeamsApi.html, docs/api/types/server.QueryDefinition.html, docs/api/types/server.QueryHandler.html, docs/api/types/server.RateLimitOptions.html, docs/api/types/server.RateLimitResult.html, docs/api/types/server.RegistrationAdmission.html, docs/api/types/server.RegistrationEvidence.html, docs/api/types/server.RegistrationThrottleConfig.html, docs/api/types/server.ResourceAdapterSupport.html, docs/api/types/server.ResourceIdentity.html, docs/api/types/server.ResourceNotification.html, docs/api/types/server.ResourceNotificationIntentStatus.html, docs/api/types/server.ResourceNotificationRecipientStatus.html, docs/api/types/server.ResourceRunOptions.html, docs/api/types/server.ResourcesApi.html, docs/api/types/server.ResourceScope.html, docs/api/types/server.ResourceStatus.html, docs/api/types/server.ResourceStatusOptions.html, docs/api/types/server.ScheduleContext.html, docs/api/types/server.ScheduleDefinition.html, docs/api/types/server.ScheduleInspectionApi.html, docs/api/types/server.ScheduleLatestOccurrence.html, docs/api/types/server.ScheduleOccurrence.html, docs/api/types/server.SchedulePayloadFactory.html, docs/api/types/server.ScheduleSummary.html, docs/api/types/server.SecurityConfig.html, docs/api/types/server.ServerEnvConfig.html, docs/api/types/server.ServerFileMetadata.html, docs/api/types/server.SessionlessEndpointContext.html, docs/api/types/server.SessionlessEndpointHandler.html, docs/api/types/server.SessionlessEndpointOptions.html, docs/api/types/server.StripeEventDefinition.html, docs/api/types/server.StripeEventHandler.html, docs/api/types/server.TeamBillingAuthorityContext.html, docs/api/types/server.TeamBillingAuthorityDecision.html, docs/api/types/server.TeamBillingAuthorityInput.html, docs/api/types/server.TeamBillingDefinition.html, docs/api/types/server.TeamBillingOperation.html, docs/api/types/server.TeamBillingPriceBinding.html, docs/api/types/server.TeamBillingProductDeclaration.html, docs/api/types/server.TeamBillingProjection.html, docs/api/types/server.TeamBillingStripeBinding.html, docs/api/types/server.VerifiedEmailEvent.html, docs/api/types/stripe.TeamBillingPriceEvidenceInput.html.

### 🧪 Tests

- Assert ingress deadline via counted poll sleeps, not wall clock (8a9b51a6).
- Make ai.test.js deterministic under QA-gate load (#380) (57c4a27b).

## Unreleased

- Add server-only keyed card identity reads for completed Checkout and durable
  Team Billing capture, with private storage, fake card controls and erasure
  cleanup. Capsules own post-Checkout trial deduplication (#406).

- Add provider-free Team Billing `previewPlanTransition` quotes. Durable previews
  bind confirmation to the same proration date and refuse expired, foreign or
  changed quotes safely. Public types and the Stripe fake include preview support
  (#367).

- Add Team Billing currency handover through setup Checkout, non-prorated
  cancellation and an anchored replacement Subscription. A durable paid-through
  latch survives restart; old-currency balances refuse safely (#371). Public
  types and the Stripe fake include the new operation and currency rules.
- Add period-end Team Billing plan changes through Stripe Subscription
  Schedules (#368). `authorize` may return `timing: "period-end"`; the durable
  desired state gains a `scheduled` status and a new
  `teamBilling.cancelScheduledPlanTransition` command releases the schedule.
  Seat and usage quantity writes route through `subscriptionSchedules.update`
  while a runtime-owned schedule is attached, including its remaining final
  phase after the target applies; foreign schedules block managed
  work with `TEAM_BILLING_UNKNOWN_SCHEDULE`; erasure releases every attached
  schedule before cancelling its Subscription. A trialling Subscription never
  rides a schedule: `timing: "period-end"` falls back to an immediate switch
  that keeps the trial, as documented. Explicit `resume: true` also switches
  immediately, with or without a scheduled cancellation, clearing cancellation
  in the same provider update. Schedule phases pin the Subscription's
  attested period dates; entering the final phase is not release, and
  cancelling after the boundary applied the target fails safely. The Stripe
  fake models the schedule subset with attested phase dates, phase transition
  on `clock.advance`, and release correlation.

- Team Billing plan switches during trials preserve the trial by default. Server-only
  `transitions.endTrial` can end it immediately; Portal configuration attestation
  requires matching trial behavior. Fake tests cover preservation and invoicing;
  real Stripe trial preservation awaits a manager test-clock check (#370).

## v0.9.47 - 2026-11-09

Changes since v0.9.46.

### 🚀 Features

- Allow guarded in-place Team Billing plan transitions (#374) (28f49612).
- Add per-product Team Billing trials (#372) (c6b192a7).
- Add usage-counted Team Billing quantities (#363) (d7bebcb1).
- Support per-interval Team Billing Prices (#361) (4a67d596).
- Export the container bundle API from sporades/build (#355) (#360) (a2dd4198).

### 🐛 Bug Fixes

- Support Team lifecycle locks in privileged Job resource scopes (#359) (c87ce35e).
- Compose chained where predicates with AND (#358) (35354f33).

### 🔧 Improvements

- Regenerate dist and bin [skip ci] (1e0076a9).
- Regenerate dist and bin [skip ci] (ecdcbd4f).
- Regenerate dist and bin [skip ci] (686ad80f).
- Regenerate dist and bin [skip ci] (b1049b8d).
- Regenerate dist and bin [skip ci] (87df5fa0).
- Regenerate dist and bin [skip ci] (de260363).
- Regenerate dist and bin [skip ci] (d663a78b).

### 📝 Documentation

- Remove duplicate and tautological regression blocks (6b3ca7a8).
- Run the memory lane two files wide and read macOS available memory (120e5c51).
- In-place Team Billing plan migration (#364) (b880685d).
- Update documentation files in the working tree: docs/api/assets/search.js, docs/api/functions/client.createHooks.html, docs/api/functions/client.createInfernoAdapters.html, docs/api/functions/client.createLitControllers.html, docs/api/functions/client.createSolidPrimitives.html, docs/api/functions/client.createSvelteStores.html, docs/api/functions/client.createVueComposables.html, docs/api/functions/client.isAuthenticated.html, docs/api/functions/client.onMessage.html, docs/api/functions/client.sendMessage.html, docs/api/functions/server.Boolean.html, docs/api/functions/server.capsule.html, docs/api/functions/server.Date.html, docs/api/functions/server.emailEvent.html, docs/api/functions/server.endpoint.html, docs/api/functions/server.endpointError.html, docs/api/functions/server.endpointFor.html, docs/api/functions/server.job.html, docs/api/functions/server.Json.html, docs/api/functions/server.message.html, docs/api/functions/server.mutation.html, docs/api/functions/server.Number.html, docs/api/functions/server.query.html, docs/api/functions/server.Reference.html, docs/api/functions/server.requireAuth.html, docs/api/functions/server.requireUserAuth.html, docs/api/functions/server.schedule.html, docs/api/functions/server.String.html, docs/api/functions/server.stripeEvent.html, docs/api/functions/server.table.html, docs/api/interfaces/client.PrerenderApi.html, docs/api/interfaces/client.PrerenderBoundary.html, docs/api/types/client.AccessKeyError.html, docs/api/types/client.AccessKeyErrorCode.html, docs/api/types/client.AccessKeyListPage.html, docs/api/types/client.AccessKeyRevocationCause.html, docs/api/types/client.AccessKeysApi.html, docs/api/types/client.AccessKeySecretResult.html, docs/api/types/client.AccessKeyStatus.html, docs/api/types/client.AccessKeySummary.html, docs/api/types/client.HookPrimitives.html, docs/api/types/client.InfernoAdapterHost.html, docs/api/types/client.InfernoAuthAdapter.html, docs/api/types/client.InfernoMutationAdapter.html, docs/api/types/client.InfernoObservedAdapter.html, docs/api/types/client.InfernoQueryAdapter.html, docs/api/types/client.IssueAccessKeyInput.html, docs/api/types/client.ListAccessKeysOptions.html, docs/api/types/client.LitAuthController.html, docs/api/types/client.LitMutationController.html, docs/api/types/client.LitQueryController.html, docs/api/types/client.LitReactiveController.html, docs/api/types/client.LitReactiveControllerHost.html, docs/api/types/client.MutationsApi.html, docs/api/types/client.MutationState.html, docs/api/types/client.QueriesApi.html, docs/api/types/client.QueryState.html, docs/api/types/client.RotateAccessKeyOptions.html, docs/api/types/client.SolidAccessor.html, docs/api/types/client.SolidAuth.html, docs/api/types/client.SolidMutation.html, docs/api/types/client.SolidMutationState.html, docs/api/types/client.SolidPrimitiveInputs.html, docs/api/types/client.SolidSignalSetter.html, docs/api/types/client.SporadesHooks.html, docs/api/types/client.SporadesInfernoAdapters.html, docs/api/types/client.SporadesLitControllers.html, docs/api/types/client.SporadesSolidPrimitives.html, docs/api/types/client.SporadesSvelteStores.html, docs/api/types/client.SporadesVueComposables.html, docs/api/types/client.SvelteAuthStore.html, docs/api/types/client.SvelteMutationStore.html, docs/api/types/client.SvelteReadable.html, docs/api/types/client.TeamBillingApi.html, docs/api/types/client.TeamBillingCheckoutRequest.html, docs/api/types/client.TeamBillingCheckoutResult.html, docs/api/types/client.TeamBillingErasureRequest.html, docs/api/types/client.TeamBillingErasureResult.html, docs/api/types/client.TeamBillingPlanTransitionRequest.html, docs/api/types/client.TeamBillingPlanTransitionResult.html, docs/api/types/client.TeamBillingPortalRequest.html, docs/api/types/client.TeamBillingPortalResult.html, docs/api/types/client.TeamBillingProjection.html, docs/api/types/client.UseAuthState.html, docs/api/types/client.VueComposablePrimitives.html, docs/api/types/client.VueMutationState.html, docs/api/types/server.AtomicStripeConsequenceContext.html, docs/api/types/server.AtomicStripeEventDefinition.html, docs/api/types/server.AtomicStripeEventHandler.html, docs/api/types/server.AuthGuardedHandler.html, docs/api/types/server.Capsule.html, docs/api/types/server.CapsuleContext.html, docs/api/types/server.CapsuleDefinition.html, docs/api/types/server.CapsuleFileAccessKeyPolicy.html, docs/api/types/server.CapsuleHooks.html, docs/api/types/server.CapsuleServices.html, docs/api/types/server.ContextKind.html, docs/api/types/server.ContextMiddleware.html, docs/api/types/server.CurrentUserFilesApi.html, docs/api/types/server.CurrentUserTeamBillingApi.html, docs/api/types/server.CurrentUserTeamsApi.html, docs/api/types/server.DeclarativeRequireAuthOptions.html, docs/api/types/server.EmailEventDefinition.html, docs/api/types/server.EmailEventHandler.html, docs/api/types/server.EmailEventKind.html, docs/api/types/server.EndpointBodyBytes.html, docs/api/types/server.EndpointBuilder.html, docs/api/types/server.EndpointContext.html, docs/api/types/server.EndpointDefinition.html, docs/api/types/server.EndpointErrorHeaders.html, docs/api/types/server.EndpointFileAttachmentApi.html, docs/api/types/server.EndpointFileAttachmentContext.html, docs/api/types/server.EndpointFileAttachmentHandler.html, docs/api/types/server.EndpointFileAttachmentOptions.html, docs/api/types/server.EndpointFileAttachmentOptionsDeclaration.html, docs/api/types/server.EndpointFileAttachmentReference.html, docs/api/types/server.EndpointFileAttachmentResponse.html, docs/api/types/server.EndpointFileIngressApi.html, docs/api/types/server.EndpointFileIngressInspection.html, docs/api/types/server.EndpointFileIngressLease.html, docs/api/types/server.EndpointFileMetadata.html, docs/api/types/server.EndpointHandler.html, docs/api/types/server.EndpointOptions.html, docs/api/types/server.EndpointRequest.html, docs/api/types/server.FileIngressOptions.html, docs/api/types/server.JobApi.html, docs/api/types/server.JobDefinition.html, docs/api/types/server.JobHandlerContext.html, docs/api/types/server.JobState.html, docs/api/types/server.JobStatus.html, docs/api/types/server.JobSummary.html, docs/api/types/server.MessageApi.html, docs/api/types/server.MessageDefinition.html, docs/api/types/server.MessageHandler.html, docs/api/types/server.MessageScope.html, docs/api/types/server.MiddlewareContext.html, docs/api/types/server.MutationDefinition.html, docs/api/types/server.MutationHandler.html, docs/api/types/server.MutationHook.html, docs/api/types/server.MutationHookEvent.html, docs/api/types/server.MutationResult.html, docs/api/types/server.PasswordResetLink.html, docs/api/types/server.PasswordResetMailOptions.html, docs/api/types/server.PrivilegedApi.html, docs/api/types/server.PrivilegedAuthContext.html, docs/api/types/server.PrivilegedContext.html, docs/api/types/server.PrivilegedFileApi.html, docs/api/types/server.PrivilegedFileError.html, docs/api/types/server.PrivilegedFileListOptions.html, docs/api/types/server.PrivilegedFileListPage.html, docs/api/types/server.PrivilegedFileMetadata.html, docs/api/types/server.PrivilegedListedFileMetadata.html, docs/api/types/server.PrivilegedOwnedFileMetadata.html, docs/api/types/server.PrivilegedPublicFileUrl.html, docs/api/types/server.PrivilegedResult.html, docs/api/types/server.PrivilegedRunOptions.html, docs/api/types/server.PrivilegedTeamBillingApi.html, docs/api/types/server.PrivilegedTeamBillingQuarantine.html, docs/api/types/server.PrivilegedTeamsApi.html, docs/api/types/server.QueryDefinition.html, docs/api/types/server.QueryHandler.html, docs/api/types/server.RateLimitOptions.html, docs/api/types/server.RateLimitResult.html, docs/api/types/server.RegistrationAdmission.html, docs/api/types/server.RegistrationEvidence.html, docs/api/types/server.RegistrationThrottleConfig.html, docs/api/types/server.ResourceAdapterSupport.html, docs/api/types/server.ResourceIdentity.html, docs/api/types/server.ResourceNotification.html, docs/api/types/server.ResourceNotificationIntentStatus.html, docs/api/types/server.ResourceNotificationRecipientStatus.html, docs/api/types/server.ResourceRunOptions.html, docs/api/types/server.ResourcesApi.html, docs/api/types/server.ResourceScope.html, docs/api/types/server.ResourceStatus.html, docs/api/types/server.ResourceStatusOptions.html, docs/api/types/server.ScheduleContext.html, docs/api/types/server.ScheduleDefinition.html, docs/api/types/server.ScheduleInspectionApi.html, docs/api/types/server.ScheduleLatestOccurrence.html, docs/api/types/server.ScheduleOccurrence.html, docs/api/types/server.SchedulePayloadFactory.html, docs/api/types/server.ScheduleSummary.html, docs/api/types/server.SecurityConfig.html, docs/api/types/server.ServerEnvConfig.html, docs/api/types/server.ServerFileMetadata.html, docs/api/types/server.SessionlessEndpointContext.html, docs/api/types/server.SessionlessEndpointHandler.html, docs/api/types/server.SessionlessEndpointOptions.html, docs/api/types/server.StripeEventDefinition.html, docs/api/types/server.StripeEventHandler.html, docs/api/types/server.TeamBillingAuthorityContext.html, docs/api/types/server.TeamBillingAuthorityDecision.html, docs/api/types/server.TeamBillingAuthorityInput.html, docs/api/types/server.TeamBillingDefinition.html, docs/api/types/server.TeamBillingOperation.html, docs/api/types/server.TeamBillingProductDeclaration.html, docs/api/types/server.TeamBillingProjection.html, docs/api/types/server.VerifiedEmailEvent.html, docs/api/variables/client.accessKeys.html, docs/api/variables/client.auth.html, docs/api/variables/client.files.html, docs/api/variables/client.journey.html, docs/api/variables/client.mutations.html, docs/api/variables/client.preferences.html, docs/api/variables/client.prerender.html, docs/api/variables/client.queries.html, docs/api/variables/client.teamBilling.html, docs/api/variables/client.teams.html.

### 🧪 Tests

- Make Stripe payment transactions deterministic (#379) (06e935d1).

## Unreleased

### Features

- Team Billing Prices can declare exact regional amounts through `currencyOptions`.
  Checkout selects a configured currency, verified billing truth records it, and
  plan/interval changes preserve it or return a currency mismatch. The Stripe
  fake models regional charges with provider-shaped Prices (regional amounts live
  in `currency_options`, as Stripe does), convergence resolves the subscription's
  charged amount from the selected currency, and the server-only
  `validateTeamBillingPriceEvidence`
  checks every configured amount in saved expanded Prices (#352).
- Team Billing plan transitions recover from payment actions and scheduled cancellation. An SCA-required switch fails safely with an expiring `paymentAction` capability carrying a validated `invoice.stripe.com` hosted-invoice URL (any other host is rejected); `customer.subscription.pending_update_applied` settles the operation as done and `_expired` as refused, with entitlement unchanged until applied. `requestPlanTransition({ resume: true })` switches a cancelling Subscription and clears `cancel_at_period_end` / `cancel_at` in the same update (#369).
- Payment-action recovery accepts Stripe's account/token invoice URLs and email-source query, with the same validation before storing or returning a capability. Resuming cancellation retains the other transition guards and survives member/usage quantity recalculation and repair (#369).
- Team Billing can opt into in-place same-policy plan switches with `transitions.allowSamePolicy`, including transitions from retained legacy catalogue entries. Authorization receives the source product and interval; cancelling, past-due, trialing and scheduled Subscriptions refuse with distinct safe codes. The Stripe fake supports trial and external-schedule guard tests (#365).

- Team Billing products can declare `trialDays: 1–90`. One trial Checkout is
  reserved per Team across products; verified `trialing` truth exposes the paid
  product and `trialEndsAt`. The stateful Stripe fake supports trial conversion
  and cancellation (#353).
- Team Billing supports exact `usage` quantities for venues, locations, and other Capsule resources, with a billable floor, growth maximum, prorated convergence and restart repair (#351).
- Team Billing products can offer several recurring Prices per environment, such as monthly and annual billing. Checkout and managed interval switches authorize the selected interval, verified billing truth reports it, and the Stripe test provider models interval changes. Existing single-Price bindings remain supported (#350).
- Export the typed container Bundle API as `sporades/build`, so build scripts can
  call `createBundle` without importing private `dist/` paths (#355).

### Bug Fixes

- Team Billing longer-interval upgrades explicitly reset the anchor and invoice immediately in flexible billing mode. Store observed billing mode, preserve attempted reset payloads through delayed callbacks and seat refreshes, encode dahlia/endive anchors correctly, and reject Portal proration, anchor or scheduling drift against declared policy. Existing Portal declarations now attest `create_prorations`, `unchanged`, and no scheduled conditions by default; review existing configurations when upgrading (#366).

- Team Billing Checkout refuses new purchases while a non-terminal Subscription exists, including a recheck before deferred provider creation (#365).

- Provide transaction-bound Team lifecycle locks in privileged Job resource scopes, including scheduled Jobs; keep ordinary nontransactional lock calls fail-closed (#356).
- Chained `.where()` calls now combine equality predicates with AND for `get()`
  and `all()` across SQLite, PostgreSQL, and libSQL, including live queries
  (#354). Previously each call silently replaced the previous clause. Audit
  queries containing multiple `.where()` calls, including calls added to saved
  builders: all earlier filters now apply. If code deliberately relied on
  replacement, start a new query from `ctx.db.<table>` for the replacement filter.
  Check previously returned data and app decisions for missing earlier filters.

## v0.9.46 - 2026-11-08

Changes since v0.9.45.

No changes detected.

## v0.9.45 - 2026-11-08

Changes since v0.9.44.

### 🚀 Features

- Create probe parity fixture parent on clean checkouts (798e4b59).

## v0.9.44 - 2026-11-08

Changes since v0.9.43.

### 🚀 Features

- Add gh-package command for npm releases (04883135).
- Add explicit observability acceptance workflow (#341) (014dcc69).
- Add protected SMTP configuration for managed GlitchTip (#336) (3a4d90e0).

### 🐛 Bug Fixes

- Expose exact administrator counts to Team Billing authority (#342) (c2d6ca9b).

### 🔧 Improvements

- Regenerate dist and bin [skip ci] (b161ca08).
- Regenerate dist and bin [skip ci] (f462b80e).
- Regenerate dist and bin [skip ci] (7168e369).
- Regenerate dist and bin [skip ci] (3051c57c).
- Regenerate dist and bin [skip ci] (fd16c275).
- Regenerate dist and bin [skip ci] (a94ce0fb).
- Regenerate dist and bin [skip ci] (003923bd).
- Regenerate dist and bin [skip ci] (2c237ed1).
- Regenerate dist and bin [skip ci] (e9ca983a).

### 📝 Documentation

- Preserve exception stacks and safe runtime context (#339) (d44389d9).
- Bound QA memory and report resource exhaustion (#347) (c9562897).
- Give QA a bounded full regression gate (#346) (04ef9751).
- Give managed GlitchTip projects readable names (#338) (0eb8dbb7).
- Keep retrying browser connections through Capsule outages (#343) (b944ab0f).
- Verify Capsule handler failures in pinned GlitchTip (#337) (0334b4eb).
- Route shared Umami through its configured public hostname (#330) (1c660646).
- Preserve Caddy service access to private Capsule routes (#329) (e6014874).
- Update documentation files in the working tree: docs/api/assets/navigation.js, docs/api/assets/search.js, docs/api/functions/client.createHooks.html, docs/api/functions/client.createInfernoAdapters.html, docs/api/functions/client.createLitControllers.html, docs/api/functions/client.createSolidPrimitives.html, docs/api/functions/client.createSvelteStores.html, docs/api/functions/client.createVueComposables.html, docs/api/functions/client.isAuthenticated.html, docs/api/functions/client.onMessage.html, docs/api/functions/client.sendMessage.html, docs/api/functions/server.Boolean.html, docs/api/functions/server.capsule.html, docs/api/functions/server.Date.html, docs/api/functions/server.emailEvent.html, docs/api/functions/server.endpoint.html, docs/api/functions/server.endpointError.html, docs/api/functions/server.endpointFor.html, docs/api/functions/server.job.html, docs/api/functions/server.Json.html, docs/api/functions/server.message.html, docs/api/functions/server.mutation.html, docs/api/functions/server.Number.html, docs/api/functions/server.query.html, docs/api/functions/server.Reference.html, docs/api/functions/server.requireAuth.html, docs/api/functions/server.requireUserAuth.html, docs/api/functions/server.schedule.html, docs/api/functions/server.String.html, docs/api/functions/server.stripeEvent.html, docs/api/functions/server.table.html, docs/api/interfaces/client.PrerenderApi.html, docs/api/interfaces/client.PrerenderBoundary.html, docs/api/modules/client.html, docs/api/types/client.AccessKeyError.html, docs/api/types/client.AccessKeyErrorCode.html, docs/api/types/client.AccessKeyListPage.html, docs/api/types/client.AccessKeyRevocationCause.html, docs/api/types/client.AccessKeysApi.html, docs/api/types/client.AccessKeySecretResult.html, docs/api/types/client.AccessKeyStatus.html, docs/api/types/client.AccessKeySummary.html, docs/api/types/client.AppMessage.html, docs/api/types/client.AppMessageStream.html, docs/api/types/client.AuthApi.html, docs/api/types/client.AuthObserverState.html, docs/api/types/client.AuthProviders.html, docs/api/types/client.AuthResult.html, docs/api/types/client.AuthState.html, docs/api/types/client.EmailCredentials.html, docs/api/types/client.FileMetadata.html, docs/api/types/client.FileReference.html, docs/api/types/client.FilesApi.html, docs/api/types/client.FileUploadError.html, docs/api/types/client.FileUploadErrorCode.html, docs/api/types/client.HookPrimitives.html, docs/api/types/client.InfernoAdapterHost.html, docs/api/types/client.InfernoAuthAdapter.html, docs/api/types/client.InfernoMutationAdapter.html, docs/api/types/client.InfernoObservedAdapter.html, docs/api/types/client.InfernoQueryAdapter.html, docs/api/types/client.IssueAccessKeyInput.html, docs/api/types/client.JourneyApi.html, docs/api/types/client.JourneyCapture.html, docs/api/types/client.JourneyEnableOptions.html, docs/api/types/client.JourneyEnableResult.html, docs/api/types/client.JourneyEvent.html, docs/api/types/client.JourneyRecord.html, docs/api/types/client.JourneySetInput.html, docs/api/types/client.JourneySubscription.html, docs/api/types/client.JsonObject.html, docs/api/types/client.JsonValue.html, docs/api/types/client.ListAccessKeysOptions.html, docs/api/types/client.LitAuthController.html, docs/api/types/client.LitMutationController.html, docs/api/types/client.LitQueryController.html, docs/api/types/client.LitReactiveController.html, docs/api/types/client.LitReactiveControllerHost.html, docs/api/types/client.MutationsApi.html, docs/api/types/client.MutationState.html, docs/api/types/client.PaymentsApi.html, docs/api/types/client.PaymentsState.html, docs/api/types/client.PreferencesApi.html, docs/api/types/client.PreferencesResult.html, docs/api/types/client.ProviderState.html, docs/api/types/client.PublicFileUrl.html, docs/api/types/client.PublicUrlOptions.html, docs/api/types/client.QueriesApi.html, docs/api/types/client.QueryState.html, docs/api/types/client.RegistrationOptions.html, docs/api/types/client.RotateAccessKeyOptions.html, docs/api/types/client.SolidAccessor.html, docs/api/types/client.SolidAuth.html, docs/api/types/client.SolidMutation.html, docs/api/types/client.SolidMutationState.html, docs/api/types/client.SolidPrimitiveInputs.html, docs/api/types/client.SolidSignalSetter.html, docs/api/types/client.SporadesError.html, docs/api/types/client.SporadesErrorEventDetail.html, docs/api/types/client.SporadesHooks.html, docs/api/types/client.SporadesInfernoAdapters.html, docs/api/types/client.SporadesLitControllers.html, docs/api/types/client.SporadesResult.html, docs/api/types/client.SporadesSolidPrimitives.html, docs/api/types/client.SporadesSvelteStores.html, docs/api/types/client.SporadesVueComposables.html, docs/api/types/client.Subscription.html, docs/api/types/client.SvelteAuthStore.html, docs/api/types/client.SvelteMutationStore.html, docs/api/types/client.SvelteReadable.html, docs/api/types/client.TeamApplicationRoleChanges.html, docs/api/types/client.TeamBillingApi.html, docs/api/types/client.TeamBillingCheckoutRequest.html, docs/api/types/client.TeamBillingCheckoutResult.html, docs/api/types/client.TeamBillingErasureRequest.html, docs/api/types/client.TeamBillingErasureResult.html, docs/api/types/client.TeamBillingPlanTransitionRequest.html, docs/api/types/client.TeamBillingPlanTransitionResult.html, docs/api/types/client.TeamBillingPortalRequest.html, docs/api/types/client.TeamBillingPortalResult.html, docs/api/types/client.TeamBillingProjection.html, docs/api/types/client.TeamJoinLink.html, docs/api/types/client.TeamJoinLinkCreateResult.html, docs/api/types/client.TeamJoinLinkInspection.html, docs/api/types/client.TeamJoinLinksListResult.html, docs/api/types/client.TeamJoinLinkValidation.html, docs/api/types/client.TeamMemberCountResult.html, docs/api/types/client.TeamMembersListOptions.html, docs/api/types/client.TeamMembersListResult.html, docs/api/types/client.TeamMemberSummary.html, docs/api/types/client.TeamMutationResult.html, docs/api/types/client.TeamsApi.html, docs/api/types/client.TeamsListResult.html, docs/api/types/client.TeamSummary.html, docs/api/types/client.UploadCompleteEvent.html, docs/api/types/client.UploadOptions.html, docs/api/types/client.UploadProgressEvent.html, docs/api/types/client.UseAuthState.html, docs/api/types/client.VueComposablePrimitives.html, docs/api/types/client.VueMutationState.html, docs/api/types/server.AnalyticsConfig.html, docs/api/types/server.AtomicStripeConsequenceContext.html, docs/api/types/server.AtomicStripeEventDefinition.html, docs/api/types/server.AtomicStripeEventHandler.html, docs/api/types/server.AuthGuardedHandler.html, docs/api/types/server.Capsule.html, docs/api/types/server.CapsuleContext.html, docs/api/types/server.CapsuleDefinition.html, docs/api/types/server.CapsuleFileAccessKeyPolicy.html, docs/api/types/server.CapsuleHooks.html, docs/api/types/server.CapsuleServices.html, docs/api/types/server.ContextKind.html, docs/api/types/server.ContextMiddleware.html, docs/api/types/server.CurrentUserFilesApi.html, docs/api/types/server.CurrentUserTeamsApi.html, docs/api/types/server.DeclarativeRequireAuthOptions.html, docs/api/types/server.EmailEventDefinition.html, docs/api/types/server.EmailEventHandler.html, docs/api/types/server.EmailEventKind.html, docs/api/types/server.EndpointBodyBytes.html, docs/api/types/server.EndpointBuilder.html, docs/api/types/server.EndpointContext.html, docs/api/types/server.EndpointDefinition.html, docs/api/types/server.EndpointErrorHeaders.html, docs/api/types/server.EndpointFileAttachmentApi.html, docs/api/types/server.EndpointFileAttachmentContext.html, docs/api/types/server.EndpointFileAttachmentHandler.html, docs/api/types/server.EndpointFileAttachmentOptions.html, docs/api/types/server.EndpointFileAttachmentOptionsDeclaration.html, docs/api/types/server.EndpointFileAttachmentReference.html, docs/api/types/server.EndpointFileAttachmentResponse.html, docs/api/types/server.EndpointFileIngressApi.html, docs/api/types/server.EndpointFileIngressInspection.html, docs/api/types/server.EndpointFileIngressLease.html, docs/api/types/server.EndpointFileMetadata.html, docs/api/types/server.EndpointHandler.html, docs/api/types/server.EndpointOptions.html, docs/api/types/server.EndpointRequest.html, docs/api/types/server.FileIngressOptions.html, docs/api/types/server.JobApi.html, docs/api/types/server.JobDefinition.html, docs/api/types/server.JobHandlerContext.html, docs/api/types/server.JobState.html, docs/api/types/server.JobStatus.html, docs/api/types/server.JobSummary.html, docs/api/types/server.MessageApi.html, docs/api/types/server.MessageDefinition.html, docs/api/types/server.MessageHandler.html, docs/api/types/server.MessageScope.html, docs/api/types/server.MiddlewareContext.html, docs/api/types/server.MutationDefinition.html, docs/api/types/server.MutationHandler.html, docs/api/types/server.MutationHook.html, docs/api/types/server.MutationHookEvent.html, docs/api/types/server.MutationResult.html, docs/api/types/server.ObservabilityConfig.html, docs/api/types/server.PasswordResetLink.html, docs/api/types/server.PasswordResetMailOptions.html, docs/api/types/server.PrivilegedApi.html, docs/api/types/server.PrivilegedAuthContext.html, docs/api/types/server.PrivilegedContext.html, docs/api/types/server.PrivilegedFileApi.html, docs/api/types/server.PrivilegedFileError.html, docs/api/types/server.PrivilegedFileListOptions.html, docs/api/types/server.PrivilegedFileListPage.html, docs/api/types/server.PrivilegedFileMetadata.html, docs/api/types/server.PrivilegedListedFileMetadata.html, docs/api/types/server.PrivilegedOwnedFileMetadata.html, docs/api/types/server.PrivilegedPublicFileUrl.html, docs/api/types/server.PrivilegedResult.html, docs/api/types/server.PrivilegedRunOptions.html, docs/api/types/server.PrivilegedTeamBillingApi.html, docs/api/types/server.PrivilegedTeamBillingQuarantine.html, docs/api/types/server.PrivilegedTeamsApi.html, docs/api/types/server.QueryDefinition.html, docs/api/types/server.QueryHandler.html, docs/api/types/server.RateLimitOptions.html, docs/api/types/server.RateLimitResult.html, docs/api/types/server.RegistrationAdmission.html, docs/api/types/server.RegistrationEvidence.html, docs/api/types/server.RegistrationThrottleConfig.html, docs/api/types/server.ResourceAdapterSupport.html, docs/api/types/server.ResourceIdentity.html, docs/api/types/server.ResourceNotification.html, docs/api/types/server.ResourceNotificationIntentStatus.html, docs/api/types/server.ResourceNotificationRecipientStatus.html, docs/api/types/server.ResourceRunOptions.html, docs/api/types/server.ResourcesApi.html, docs/api/types/server.ResourceScope.html, docs/api/types/server.ResourceStatus.html, docs/api/types/server.ResourceStatusOptions.html, docs/api/types/server.ScheduleContext.html, docs/api/types/server.ScheduleDefinition.html, docs/api/types/server.ScheduleInspectionApi.html, docs/api/types/server.ScheduleLatestOccurrence.html, docs/api/types/server.ScheduleOccurrence.html, docs/api/types/server.SchedulePayloadFactory.html, docs/api/types/server.ScheduleSummary.html, docs/api/types/server.SecurityConfig.html, docs/api/types/server.ServerEnvConfig.html, docs/api/types/server.ServerFileMetadata.html, docs/api/types/server.SessionlessEndpointContext.html, docs/api/types/server.SessionlessEndpointHandler.html, docs/api/types/server.SessionlessEndpointOptions.html, docs/api/types/server.StripeEventDefinition.html, docs/api/types/server.StripeEventHandler.html, docs/api/types/server.TeamBillingAuthorityContext.html, docs/api/types/server.TeamBillingDefinition.html, docs/api/types/server.VerifiedEmailEvent.html, docs/api/variables/client.accessKeys.html, docs/api/variables/client.auth.html, docs/api/variables/client.files.html, docs/api/variables/client.journey.html, docs/api/variables/client.mutations.html, docs/api/variables/client.payments.html, docs/api/variables/client.preferences.html, docs/api/variables/client.prerender.html, docs/api/variables/client.queries.html, docs/api/variables/client.teamBilling.html, docs/api/variables/client.teams.html.

## v0.9.43 - 2026-11-01

Changes since v0.9.42.

### 🚀 Features

- Allow registry propagation before verifying npm releases (#324) (15bdab53).

### 🐛 Bug Fixes

- Fix dependency audit vulnerabilities (#328) (cd70c8de).

### 🔧 Improvements

- Regenerate dist and bin [skip ci] (de2841c9).
- Regenerate dist and bin [skip ci] (57a49c25).

### 📝 Documentation

- Preserve endpoint security on rollback and record ingress refusals (#327) (1a7e2185).
- Trigger npm releases from labelled Release issues (#325) (83a9c292).

## v0.9.42 - 2026-10-30

Changes since v0.9.41.

### 🚀 Features

- Add atomic Capsule password-change reservations (#320) (94b959e7).
- Add declared local Capsule container services (#315) (56a08078).

### 🐛 Bug Fixes

- Fix Hosted route worker readiness timeout and record hosted acceptance (#321) (09f7e539).

### 🔧 Improvements

- Regenerate dist and bin [skip ci] (b936a834).
- Regenerate dist and bin [skip ci] (5ecc7466).
- Regenerate dist and bin [skip ci] (898582f5).
- Regenerate dist and bin [skip ci] (02920387).

### 📝 Documentation

- Automate npm releases with GitHub OIDC trusted publishing (#322) (31e6606c).
- Reconcile Hosted routes after dynamic Docker port changes (#317) (08ff36b8).

## v0.9.41 - 2026-10-24

Changes since v0.9.40.

### 🚀 Features

- Allow any script version (4a43c515).
- Add Capsule implicitMutations opt-out for the implicit table mutation surface (#304) (9692d63e).
- Add explicitly sessionless public endpoints (#308) (1b367744).
- Add atomic Capsule admission for additional Team creation (#305) (d74d7999).

### 🐛 Bug Fixes

- Prevent account-wide sign-in lockout with bounded verification (#299) (b73dc192).

### 🔧 Improvements

- Regenerate dist and bin [skip ci] (271b05d2).
- Regenerate dist and bin [skip ci] (9c3e3204).

### 📝 Documentation

- Build dist and bin on main with local CI (#314) (3f555768).
- Remove the runtime-owned ctx.env browser query (#289) (#301) (cde2b5cf).
- Reject email signup from linked identities (#300) (e6348a83).
- Make the full test suite pass in office worktrees (#309) (23d1663d).
- Expose shared rate limits during Capsule File ingress admission (#307) (2f57e950).
- Revoke all account authority atomically on a browser password change (#302) (32962832).
- Isolate public collection budgets from server error delivery (#303) (c1956ad0).

### 🧪 Tests

- Wait for exported durable Job metrics (#311) (48951c93).

## v0.9.40 - 2026-10-23

Changes since v0.9.39.

### 📝 Documentation

- Upgrade Capsule base to Node 24 LTS and normalize npm pack JSON (#288) (8f5ecc5b).

### 🧪 Tests

- Describe SQLite inspection columns without StatementSync#columns() (#287) (9b29b3d5).

## v0.9.39 - 2026-10-22

Changes since v0.9.38.

### 🚀 Features

- Add read-only sporades host db list|dump|query (#286) (c9f0d358).

## Unreleased

### 🔒 Security

- Remove the runtime-owned `ctx.env` browser query (#289). Query clients,
  including Anonymous Sessions, could subscribe to the undeclared `ctx.env`
  name and receive the entire server environment. That name now follows the
  ordinary unknown-query response and returns no environment data, while
  `ctx.env` stays available to trusted server handlers. A Capsule that declares
  its own query with that name keeps the normal declared-query contract.

### 📦 Packaging

- Upgrade the default Capsule Base image to `0.3.0-node24-alpine`, using Node
  24.22.1 LTS on Alpine 3.23 with a pinned upstream image digest. Upgrade the CLI
  and Host helper and redeploy to replace existing containers; restarting a
  release preserves its pinned image. Keep explicit image overrides unchanged.
- Normalize npm pack JSON metadata across flat and package-keyed formats in
  release verification and packaged compatibility checks, preserving artifact
  hashes and rejecting ambiguous output.

### 🚀 Features

- Let Capsules opt out of implicit table mutations (#292). Declaring
  `implicitMutations: false` bounds the mutation surface to explicitly declared
  names: every undeclared name answers the ordinary unknown-mutation refusal
  before context middleware, any fallback write, mutation hooks, or success
  effects such as the deferred query rebroadcast. Omitting the flag or passing
  `true` keeps 0.9.x behavior, where undeclared names that describe a table
  (`addNote`, `updateNoteText`) insert or update rows under their fallback
  semantics. Declared mutations, server `ctx.db`, implicit table queries and
  table ACLs keep their behavior, and a bundled declared mutation matching the
  generated scaffold `add…` body stops riding the implicit path while the
  surface is retired. Present non-boolean values are rejected at authoring and
  at Capsule startup (`INVALID_IMPLICIT_MUTATIONS`). The flag is not business
  quota enforcement; declare checks in mutations, ACL rules, or hooks.
- Add read-only `sporades host db list|dump|query` for running Hosted Capsules (#285).
  It runs the Host helper over the operator's existing SSH access and the
  generated Bundle's one-shot action seam, opens the Capsule SQLite file
  read-only and query-only without stopping the Capsule, and refuses mutating
  SQL both locally and in the runtime. `--json` output matches
  `sporades db list|dump|query --json` against a Dev session. `--subname`
  defaults to the project's Host binding. Requires `sporades host upgrade` and
  a redeploy with this CLI; no public route is added.

### 🐛 Bug Fixes

- Fix `sporades host db query` failing with "columns is not a function" on
  Hosted Capsules. The previous Base image ran Node 22.14, whose `node:sqlite` lacks
  `StatementSync#columns()` (added in 22.16). SQLite inspection queries now
  describe their columns without it, including zero-row results, so Hosted,
  Dev and MCP ops queries on Node 22.13–22.15 return the same
  `{ ok, data: { columns, rows }, error }` envelope. Requires a redeploy with
  this CLI.

## v0.9.38 - 2026-10-22

Changes since v0.9.37.

### 🐛 Bug Fixes

- Fix documentation CI by preserving published release notes (#283) (9ea3c2e5).

### 📦 Packaging

- Replace deprecated OpenTelemetry trace SDK (#284) (109fee6f).

## v0.9.37 - 2026-10-22

Changes since v0.9.36.

- Replace the deprecated OpenTelemetry trace SDK dependency with
  `@opentelemetry/sdk-trace` to remove its npm installation warning.

## v0.9.36 - 2026-10-22

Changes since v0.9.35.

### 🚀 Features

- Add opt-in Capsule MCP bridge (ADR 0059) (#279) (e277f5c1).
- Add a runtime-owned, server-only `ctx.ai` client for OpenAI-compatible endpoints (#276, #277).
  The opt-in `sporades.json` `ai` block selects Chat Completions or the Responses API
  (`store: false`), a base URL and model; the key lives in Sealed Server env under
  `keyEnv` (default `AI_API_KEY`) and an unset key leaves the client dormant without
  joining the required Server env set. `ctx.ai.chat(...)` never throws or retries and
  resolves closed `AI_*` result codes; prompt and response content is never logged.

### 🐛 Bug Fixes

- Fix ctx.ai key scoping, per-call override activation, and Node 24 endpoint signal (#281) (d73bb8af).

### 📦 Packaging

- Fail fast when npm registry calls error or hang in package script (#282) (57ed5f7d).

## v0.9.35 - 2026-10-20

Changes since v0.9.34.

### 🚀 Features

- Add atomic human identity termination (ADR 0057) (#273) (769df876).
- Add day-based Host backup retention (retentionDays / keep-within) (#275) (3724e2ad).
- Allow loopback Stripe API origins in Dev sessions (#270) (57a9aec3).

### 🐛 Bug Fixes

- Fix runtime injection on secondary HTML documents (#274) (91e06995).

### 🔧 Improvements

- Bump ignore (b2e1be97).

### 📝 Documentation

- Ship a stateful Stripe Team Billing fake (#269) (bceed0bc).
- Propose a supported Team Billing test-provider boundary (ADR 0058) (#268) (e62eaf87).
- Propose atomic human identity termination in ADR 0057 (#267) (29995233).
- Forbid Compose merge keys and value-bind Host elevation in ADR 0056 (#261) (edf701a6).

## v0.9.11 - 2026-09-02

Corrects the incomplete `0.9.10` npm package, which was published from a stale
local checkout before the merged release commit was pulled. This release
contains the reviewed Human Security, Service User, and lifecycle-continuation
runtime, generated artifacts, and documentation from merged `main`.

## v0.9.10 - 2026-08-31

Changes since v0.9.9.

### 🚀 Features

- Add purpose-bound reauthentication proofs (c4ddd032).
- Preserve provider-free headless Team Billing platform mechanics while Capsule UI remains app-owned.
- Add transaction-bound human Session and Access-key retirement for administrative security transitions.
- Add first-class Service Users and service-owned Access keys for named
  automation, with atomic Session-authorized lifecycle management and exact
  actor/credential provenance.

### 📝 Documentation

- Preserve the provider-free, headless Team Billing boundary: Sporades owns
  mechanics while Capsules render subscriber-visible product experience.
- Document when to use Service Users, their authority intersection, and the
  lifecycle and operational trade-offs.
- Request Google signed reauthentication time (2fa291dc).
- Verify OAuth reauthentication freshness (7a6c989a).
- Persist and serialize email reauthentication (74ef1c50).
- Harden email reauthentication contracts (a919df94).
- Sweep expired proofs before guarded mutations (c888d70c).
- Harden reauthentication lifecycle (c8189c58).
- Bind reauthentication to active sessions (e692028f).

### 🧪 Tests

- Cover Service-User rollback, lifecycle races, restart denial, provenance,
  compatibility, and secret redaction.
- Retire proofs during Session rotation (b1e25b48).
- Harden reauthentication failure and ordering proof (8f933b91).
- Require active User for proof consumption (465bf5a4).
- Recheck OAuth authorization at callback (19c4159c).

## Unreleased - 2026-08-26

Changes since v0.9.4.

### 🐛 Bug Fixes

- Dispatch Team billing after mutation commit (62482c15).
- Stage Team billing from mutation transactions (fd649a91).

## 0.8.5 - 2026-08-15

Changes since v0.8.1.

### 🚀 Features

- Add JSON-safe positional arguments to reactive Custom queries across the
  client transport and framework adapters (5b882f5).
- Add exact pagination and join admission (63f68a0).

### 🐛 Bug Fixes

- Resolve npm audit vulnerabilities (a6a4b51).

### 📝 Documentation

- Describe parameterized queries (287ef63).
- Plan reactive query arguments (4876db8).

## 0.8.1 - 2026-08-14

Corrects the incomplete `0.8.0` package release with the merged `main` runtime,
generated artifacts, and documentation.

### 📝 Documentation

- Require current password to change email credentials (bfba651).

### ✨ Built-in Teams

- Add runtime-owned Teams for Capsule collaboration: multi-Team memberships,
  admin lifecycle, email-bound Join links, membership application roles, and
  explicit Team decisions in table and File ACLs. Teams are built in but do
  not select a current Team or automatically partition Capsule data; Sporades
  never sends Join-link email. See the [Built-in Teams reference](https://mgscox.github.io/sporades/reference/teams).


















