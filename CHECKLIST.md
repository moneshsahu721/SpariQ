# SpareSetu product checklist

The 24 modules below follow the supplied 144-item scope. Checked items are covered at demo level. Pilot and later items remain open, even when a screen illustrates part of the behavior. See README.md for the demo boundaries.

- **N** covers the local demonstration.
- **P** covers a future pilot.
- **L** covers later expansion.

### 01. Organizations, users and permissions

- [x] **N** Create fictional factory, dealer and repair-shop profiles.
- [x] **N** Store organization type, contact and collection location.
- [x] **N** Let a factory act as both requester and supplier.
- [ ] **P** Add authentication, account recovery and team invitations.
- [ ] **P** Define maintenance, procurement, stores, dispatcher and administrator roles.
- [ ] **P** Enforce purchasing and stock-release permissions on the server.

### 02. Business onboarding and verification

- [ ] **P** Verify the organization and its authorized contact.
- [ ] **P** Record verification method, date and current status.
- [ ] **P** Capture opening hours and staffed emergency-response hours.
- [ ] **P** Record supplier categories, capabilities and service area.
- [ ] **P** Let owners control which information they share.
- [ ] **P** Support coordinator-assisted onboarding without a full inventory upload.

### 03. Paper, spreadsheet and quick inventory intake

- [x] **N** Provide manual quick-add and preserve the original description.
- [x] **N** Accept label or ledger photographs for human review.
- [ ] **P** Import CSV/Excel with column mapping and preview.
- [ ] **P** Use OCR to create editable drafts with source evidence.
- [ ] **P** Detect duplicates, normalize units and flag missing fields.
- [ ] **P** Let suppliers answer requests using previously unlisted stock.

### 04. Part identity and specification records

- [x] **N** Store manufacturer, full part number, category and quantity unit.
- [x] **N** Preserve meaningful suffixes and explicitly unknown values.
- [ ] **P** Capture category-specific dimensions, ratings and materials.
- [ ] **P** Attach datasheets, inspection records and provenance.
- [ ] **P** Maintain reviewed aliases without merging different specifications.
- [ ] **L** Build an approved cross-reference catalogue with evidence.

### 05. Stock availability and protected reserves

- [x] **N** Record on-hand, reserved and minimum-kept quantities.
- [x] **N** Calculate releasable quantity and protect the stock floor.
- [x] **N** Display last-confirmed time and stale/unknown availability.
- [ ] **P** Exclude damaged, rejected or quarantined units.
- [ ] **P** Support owner-defined release caps and private internal quantities.
- [ ] **P** Add stock reconciliation, corrections and freshness reminders.

### 06. Emergency SOS and triage

- [x] **N** Capture full identification or known specifications, quantity and destination.
- [x] **N** Distinguish stopped production, degraded production and planned maintenance.
- [x] **N** Capture required-by time and pickup preference.
- [x] **N** Allow photographs and descriptions when identification is incomplete.
- [ ] **P** Keep machine details and downtime-cost estimates private.
- [ ] **P** Support request editing, cancellation and duplicate detection.

### 07. Technical matching and suitability review

- [x] **N** Match complete manufacturer identifiers and explain matching fields.
- [x] **N** Separate exact identifiers, possible alternatives, mismatches and incomplete records.
- [x] **N** Prevent unapproved alternatives being treated as ready to use.
- [ ] **P** Compare category-specific requirements and show conflicts.
- [ ] **P** Record an authorized engineer’s approval of substitutions.
- [ ] **L** Add semantic candidate search while retaining technical checks.

### 08. Local discovery and arrival comparison

- [x] **N** Show candidate suppliers, condition, quantity, freshness and readiness.
- [x] **N** Rank acceptable confirmed offers by estimated arrival.
- [x] **N** Show unknown arrival estimates honestly.
- [ ] **P** Include opening hours, preparation and transport availability.
- [ ] **P** Compare total quoted cost and relevant fulfilment history.
- [ ] **P** Expand the radius or supplier group when local search fails.

### 09. Request routing, alerts and escalation

- [x] **N** Route relevant requests to the in-app supplier inbox.
- [x] **N** Record acknowledgement, decline and no response.
- [ ] **P** Contact capable suppliers even when they have no listed stock.
- [ ] **P** Add consented messaging integrations and notification status.
- [ ] **P** Implement response deadlines, retries and duplicate suppression.
- [ ] **P** Escalate unanswered emergencies to a coordinator.

### 10. Supplier confirmation and quotations

- [x] **N** Confirm actual code, condition, quantity and pickup readiness.
- [x] **N** Record confirmation time, expiry and an unavailable action.
- [x] **N** Capture purchase or replacement terms and quoted charges.
- [ ] **P** Attach actual-stock photographs and supporting documents.
- [ ] **P** Itemize part, coordination, transport and applicable invoice charges.
- [ ] **P** Require reconfirmation of expired offers.

### 11. Reservations and quantity protection

- [x] **N** Create a timed hold after technical acceptance and supplier confirmation.
- [x] **N** Update availability and block allocation of already-held units.
- [x] **N** Release held quantity after cancellation or expiry.
- [ ] **P** Perform stock checks and reservation creation atomically on the server.
- [ ] **P** Handle retries without creating duplicate reservations.
- [ ] **P** Maintain reservation history and partial-fulfilment handling.

### 12. Emergency procurement and approvals

- [x] **N** Show the order summary and obtain acceptance of terms.
- [ ] **P** Separate technical suitability approval from spending authorization.
- [ ] **P** Configure emergency spending limits and escalation.
- [ ] **P** Store purchase orders and cost-centre references.
- [ ] **P** Handle cancellation, rejection and procurement exceptions.
- [ ] **P** Identify the responsible buyer and supplier approver.

### 13. Use-now-and-replenish exchange

- [x] **N** Offer purchase or replacement-in-kind as explicit choices.
- [x] **N** Record replacement specification, quantity, responsibility and deadline.
- [x] **N** Show pending, dealer-confirmed, ordered, received and accepted states.
- [ ] **P** Record dealer acceptance before presenting a replacement commitment.
- [ ] **P** Handle agreed deposits, overdue replacements and rejected replacements.
- [ ] **P** Separate reusable-asset returns from consumed-spare replenishment.

### 14. Collection, delivery and factory-gate access

- [x] **N** Offer self-pickup or arranged delivery with collection details.
- [x] **N** Track ready, collected and delivered states.
- [ ] **P** Record package size, handling requirements and transport suitability.
- [ ] **P** Capture gate contacts, access windows and pickup authorization.
- [ ] **P** Record dispatch acceptance and pickup/delivery evidence.
- [ ] **P** Handle delays, failed pickups and alternate transport.

### 15. Receipt, inspection and production restart

- [x] **N** Confirm received quantity and inspect before acceptance.
- [x] **N** Separate delivery, acceptance, installation and restart events.
- [x] **N** Reopen sourcing after wrong-part or damaged-part rejection.
- [ ] **P** Record installation responsibility and acceptance evidence.
- [ ] **P** Allow closure without inventing an unreported restart.
- [ ] **P** Preserve timestamps and reasons for unsuccessful rescues.

### 16. Payments, billing and settlement

- [ ] **P** Specify who pays for the spare, coordination, delivery and replenishment.
- [ ] **P** Prevent accidental double charging for replacement-in-kind transactions.
- [ ] **P** Integrate a suitable payment provider for real payments.
- [ ] **P** Store invoices, receipts, refunds and settlement references.
- [ ] **P** Track pending, paid, failed, refunded and disputed payments.
- [ ] **L** Add subscriptions and commercial account terms.

### 17. Repair, reconditioning and sourcing fallback

- [x] **N** Show “No confirmed match” with an escalation action.
- [ ] **P** Register repair-shop capabilities and service hours.
- [ ] **P** Request an assessment, quotation and turnaround estimate.
- [ ] **P** Route to wider-area dealers or new procurement.
- [ ] **P** Require technical acceptance of repaired alternatives.
- [ ] **L** Support repairable-core exchanges with tracking and return conditions.

### 18. Quality, trust and disputes

- [ ] **P** Distinguish new, unused-old-stock, used, repaired and refurbished condition.
- [ ] **P** Store actual-item photographs and relevant traceability evidence.
- [ ] **P** Explain what verification covers.
- [ ] **P** Handle mismatch, damage, counterfeit reports and disputes.
- [ ] **P** Base reliability indicators on completed interactions, showing sample size.
- [ ] **P** Require qualified review for unsupported critical-component substitutions.

### 19. Operational dashboards and impact

- [x] **N** Show requests, offers, reservations and open replacements.
- [x] **N** Measure confirmation, reservation, delivery and restart separately.
- [x] **N** Label assumptions used in downtime-savings estimates.
- [ ] **P** Track fulfilment, stock accuracy, rejection and replenishment completion.
- [ ] **P** Measure repeat use and contribution after failed-request costs.
- [ ] **L** Provide confidential, aggregated cluster reporting.

### 20. Coordinator and administrative operations

- [x] **N** Provide an unanswered-request and overdue-action queue.
- [ ] **P** Manage verification, stale stock, failed deliveries and disputes.
- [ ] **P** Assign a coordinator to unresolved emergencies.
- [ ] **P** Allow corrections with audit records.
- [ ] **P** Manage supplier suspension, categories and support availability.
- [ ] **P** Track manual workload and its operating cost.

### 21. Security, privacy and audit

- [ ] **P** Enforce organization isolation and role permissions.
- [ ] **P** Protect internal stock levels and downtime economics.
- [ ] **P** Restrict attachment access to authorized participants.
- [ ] **P** Audit stock changes, approvals, releases and acceptance.
- [ ] **P** Add validation, rate limits and secure secret handling.
- [ ] **P** Define retention, deletion, backups and recovery procedures.

### 22. Low-connectivity access and integrations

- [x] **N** Make core forms usable on mobile and preserve recoverable drafts.
- [ ] **P** Add Hindi, Marathi or English according to pilot needs.
- [ ] **P** Support offline drafts with a visible last-sync time.
- [ ] **P** Provide import/export and coordinator-assisted phone entry.
- [ ] **L** Add stores-software or ERP connectors with reconciliation.
- [ ] **L** Integrate mapping, messaging and logistics with failure monitoring.

### 23. Shared reserve planning and replenishment intelligence

- [ ] **L** Map machines to approved critical spare requirements.
- [ ] **L** Identify repeatedly requested parts and local supply gaps.
- [ ] **L** Recommend dealer restocking from observed demand.
- [ ] **L** Introduce opt-in shared-reserve agreements.
- [ ] **L** Consider managed spare lockers when utilization justifies them.
- [ ] **L** Evaluate forecasting only after collecting sufficient representative data.

### 24. Commercial management, reliability and expansion

- [x] **N** Provide resettable sample data and label simulated integrations.
- [ ] **P** Test pricing, supplier incentives and willingness to pay.
- [ ] **P** Monitor errors, failed notifications and overdue reservations.
- [ ] **P** Define staffed support hours and achievable response targets.
- [ ] **L** Manage multiple clusters, coordinators, contracts and subscriptions.
- [ ] **L** Expand when fulfilment quality and commercial contribution support it.
