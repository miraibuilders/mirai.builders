# Frontend Component Inventory — MIRAI Lab Lead Bot UI Kit

Source: `docs/prompt.txt` §7 (UI Surfaces) + Stage acceptance tests.

Hand this entire file to the frontend model. It codes + designs every component consistently using the shared design instructions. Do not ask the coding model to stop mid-list; everything below is required for a complete UI kit.

## Global constraints

- Next.js 15 App Router, React 19, Tailwind, hand-built components — **no UI component library**
- Reuse the existing dashboard layout, tokens and components
- i18n strings in `ja` and `en` (add one i18n mechanism if none exists)
- Role matrix: `viewer` reads only; `editor` reviews/confirms/drafts/approves/enrolls; `admin` additionally activates sources, scoring configs, sender identities, sequences, automation, kill switch, DNC, privacy requests
- All routes authenticated & role-checked except public routes (`/u`, `/r`, `/optin`, `/privacy/leadbot`, `/privacy/request`, `/bot`)
- Public routes: rate-limited (10/min/IP), no PII in URLs, CSRF-exempt only for signed `/u` POST

---

## A. Layout & shell

| Component | Route | Purpose |
|---|---|---|
| `LeadBotLayout` | `(dashboard)/leadbot/layout.tsx` | Sidebar nav + dashboard layout reuse; country switcher persists |
| `CountrySelector` | header / settings | Switch active country; choice persists across reloads |
| `PauseBanner` | global | Shows pause banners / kill switch status |
| `ReadinessChecklist` | `/leadbot` | Sources enabled, legal review present, sender identity complete, scoring config active, kill switch off |

---

## B. Overview — `/leadbot`

| Component | Purpose |
|---|---|
| `OverviewPage` | Active country, readiness checklist, queue counts, pause banners |
| `QueueCountCard` | Per-queue count tiles (discovery, review, sends, etc.) |

---

## C. Discovery queue — `/leadbot/discovery`

| Component | Purpose |
|---|---|
| `DiscoveryPage` | Runs per source (status, counts, errors); newly discovered prospects list |
| `SourceRunTable` | Source runs: status, created/updated counts, errors, circuit state |
| `StartRunForm` | Region × segment × source picker; queues `lb.discover` job |
| `PauseResumeControls` | Pause/resume a source run |
| `CsvImportDropzone` | Manual CSV import; requires `licence` + `provenance_note` |
| `ProspectCard` | Newly discovered prospect; click to open prospect detail |

---

## D. Review-and-confirm queue — `/leadbot/review`

| Component | Purpose |
|---|---|
| `ReviewPage` | Cards sorted by lane → tier → sort_key desc; keyset pagination |
| `ReviewCard` | Tier badge (A/B/C/D/X), confidence, top 3 reasons with evidence links, unknown→"how to verify" tasks, website status with deep link |
| `TierBadge` | A/B/C/D/X; provisional "A?" indicator |
| `DecisionActions` | Confirm (C), Reject (reason required), Snooze (date), Verify website manually, Merge duplicates, Edit field (locks it) |
| `QueueFilters` | Filter by tier, segment, region, confidence |
| `LaneIndicator` | `normal` vs `verify` lane |

---

## E. Lead detail — `/leadbot/prospects/[id]`

| Component | Purpose |
|---|---|
| `LeadDetailPage` | Tabbed detail view |
| `SummaryTab` | Core prospect facts, status, segment, region, score |
| `ProvenanceTab` | Each field's source, fetched_at, licence, terms snapshot; source records |
| `ScoreTab` | Dimension bars, rule list with reason/decay/evidence, unknowns with potential + resolve hints |
| `WebsiteTab` | Website checks and findings with evidence + timestamps |
| `ContactsTab` | Contacts with evidence excerpt/URL/consent basis; DNC state |
| `TimelineTab` | Activity log plus sends |
| `CrmLeadBotPanel` | "Lead Bot" panel on existing CRM lead: breakdown + provenance |
| `EditFieldInline` | Edit a prospect field; locks it so it won't be overwritten |
| `AddContactManualForm` | Add contact manually (role-based only; drops personal-name-like) |
| `VerifyWebsiteButton` | Operator records manual search check; updates `website_status` |
| `EnrollButton` | Enroll prospect into a sequence (blocked if DNC applies) |
| `ExportEvidenceButton` | Admin evidence-bundle export per prospect |

---

## F. Campaign builder — `/leadbot/campaigns`, `/new`, `/[id]`

| Component | Purpose |
|---|---|
| `CampaignList` | List of campaigns; pause/activate |
| `CampaignWizard` | 5-step wizard |
| `StepCountrySenderPreflight` | Country + sender; shows pre-flight blockers (legal review, sender auth, unapproved templates, no steps) |
| `StepAudienceFilter` | Audience filter with live count and "excluded by rule" breakdown |
| `StepStepsTemplates` | Steps and templates; token picker; live preview on 3 prospects; lint; footer preview |
| `StepRules` | Send window, caps, tracking, automation toggle (typed sequence name + acknowledgement) |
| `StepReviewActivate` | Review checklist; admin activates |
| `TokenPicker` | Insert `{{business.name}}`, `{{contact.salutation}}`, `{{observation.sentence}}`, `{{sender.*}}`, `{{optout_url}}`, etc. |
| `LivePreview` | Renders template on 3 sample prospects (JA/EN) |

---

## G. Send log — `/leadbot/sends`

| Component | Purpose |
|---|---|
| `SendsPage` | Tabs: Review (pending), Scheduled, Sent, Suppressed/Failed |
| `MessageTable` | Message list with status, scheduled_for, channel |
| `MessageDetailDrawer` | Rendered message, headers, gate decision JSON, consent record, events timeline |
| `ApproveAction` | Sets approver, time, `approval_mode='human'` |
| `EditAction` | Resets approval to `pending_review` |
| `RejectAction` | Rejects message |
| `MarkPostedButton` | For letter channel; operator marks "posted" |
| `ExportBundleButton` | Export evidence bundle (ZIP) |

---

## H. Source health — `/leadbot/sources`

| Component | Purpose |
|---|---|
| `SourceHealthPage` | Per source: status, last run, 7-day success rate, new/updated counts, freshness days, quota/budget used, error classes, circuit state, terms age, terms-changed flag, coverage probe |
| `SourceCard` | Status card with green "last run: just now" indicator |
| `TermsReviewModal` | Review/approve terms snapshot (admin only) |
| `EnablePauseControls` | Enable/pause a source (admin) |
| `RunNowButton` | Trigger a source run |
| `CoverageProbeView` | Coverage probe results |

---

## I. Settings — `/leadbot/settings`

| Component | Purpose |
|---|---|
| `SettingsPage` | Country selector + readiness; per-role sections |
| `ScoringConfigEditor` | Edit dimension caps (sum 100), rule points + on/off, tier thresholds (strictly descending), `min_confidence_for_AB`, freshness classes, regions/segments, queue boost |
| `PreviewImpact` | Re-score ≤2,000 sampled prospects; tier-movement matrix + 20 biggest movers |
| `ActivateScoringConfig` | Admin only; creates new version, enqueues re-score, keeps old scores |
| `EmailPolicyReadOnly` | Versioned country email policy (read-only) |
| `SenderIdentityEditor` | Legal name, postal address, contact phone, complaints contact, opt-out email, transport, SPF/DKIM/DMARC status |
| `DncManager` | Search DNC, import hashed values, export |
| `RetentionSettings` | Retention configuration |
| `KillSwitchToggle` | Global email kill switch (admin) |
| `PrivacyRequestsList` | List of `lb_privacy_requests` with overdue widget |

---

## J. Public routes (no auth, rate-limited)

| Component | Route | Purpose |
|---|---|---|
| `BotPage` | `/bot` | Explains the crawler; opt-out adds domain-level DNC and blocks crawling |
| `UnsubscribePage` | `/u/[token]` | GET confirmation page (JA/EN, masked address); POST one-click with `List-Unsubscribe=One-Click`; tampered token → 404 without leaking details |
| `RedirectPage` | `/r/[token]` | Click tracking redirect; HMAC-signed token; allowlist only; flags prefetch `is_machine` |
| `OptInPage` | `/optin/[token]` | Public opt-in form |
| `PrivacyLeadBotPage` | `/privacy/leadbot` | Purposes, data sources, retention, contact (JA/EN) |
| `PrivacyRequestPage` | `/privacy/request` | Creates `lb_privacy_requests` with `due_at = received_at + 14d` |

---

## K. Shared reusable kit (design system — no component library exists yet)

| Component | Purpose |
|---|---|
| `DataTable` | Sort, filter, cursor/keyset pagination |
| `StatusBadge` | Source run status, message status, prospect status |
| `ConfidenceChip` | Score confidence 0–1 |
| `ReasonChip` | Rule reason with `en`/`ja` text |
| `EvidenceLink` | Link to evidence (website check, source record, signal, operator, consent) |
| `DecayIndicator` | Shows decay class, age days, multiplier |
| `FormField` | Zod-validated input with error display |
| `Modal` / `Drawer` | Reusable overlay primitives |
| `Toast` | Notifications (confirm toast, etc.) |
| `EmptyState` | No data illustrations |
| `Skeleton` | Loading states |
| `RoleGuard` / `PermissionWrapper` | Enforces viewer/editor/admin matrix on routes and actions |
| `ApiErrorDisplay` | Standardized error rendering |
| `I18nString` | Renders `ja`/`en` bilingual text |

---

## Out of scope for the frontend model (backend-owned)

Do NOT build these; they are handled by the coding model:

- All `/api/leadbot/*` route handlers (stable API listed in §7)
- Worker jobs (`lb.discover`, `lb.resolve`, `lb.identity`, `lb.domain`, `lb.sitecheck`, `lb.contacts`, `lb.signals`, `lb.score`, `lb.queue`, `lb.send`, `lb.imap`, `lb.retention`)
- Drizzle schema, migrations, triggers
- Scoring engine pure function, gate logic, transport adapters

---

## Verification checklist

Before declaring the UI kit complete, confirm every acceptance-test UI path in the spec can be exercised:

- [ ] Admin → `/leadbot/settings` → choose JP → readiness checklist shows sources 0 enabled, legal review missing, sender identity missing, scoring config none, kill switch off → switch to DE → banner "Email blocked until legal review" → reload and choice persists
- [ ] Admin → `/leadbot/sources` → open NTA source → "Review terms" → approve → Enable → "Run now" → `/leadbot/discovery` shows progress then `created=N` → click a prospect → Provenance drawer shows source, fetched_at, licence → source card shows green "last run: just now"
- [ ] Open a seeded prospect → Website tab shows status, findings with evidence and timestamps → Contacts tab shows an email with evidence excerpt, URL, consent basis `published_business_address` → Provenance tab lists sources with licences → click "Mark website verified manually" → status updates, field is locked, audit row appears
- [ ] Editor → `/leadbot/review` → top card shows A badge, confidence, 3 reasons with evidence links → press `C` → toast → CRM Kanban has a new card with tier badge → open lead → "Lead Bot" panel shows breakdown and provenance → admin → scoring settings → change N01 40→36 → "Preview impact" shows tier movements → save draft → activate → prospects re-score and breakdowns show config version 2
- [ ] Editor opens a confirmed prospect → "Add to campaign" → pick sequence → draft appears in Sends → Review → open to see rendered Japanese email, lint result, gate panel all green → Approve → admin runs dry-run send → status `sent` with .eml preview → open unsubscribe link in fresh browser context → confirm → prospect shows "Do not contact (unsubscribed)" and enrollment is stopped → re-enrolling is blocked with reason shown
