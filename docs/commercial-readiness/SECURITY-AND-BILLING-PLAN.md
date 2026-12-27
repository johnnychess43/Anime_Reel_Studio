# Anime Reel Studio — Security and Commercial Billing Work Plan

**Branch:** `commercial/phase-1-security-billing-20261227`  
**Commercial owner:** Individual  
**Brand model:** Standalone product brand  
**Status:** Preparation only — no production deployment, live payment activation, or merge authorized.

## Product-specific direction
- **Product:** Anime Reel Studio
- **Commercial model:** AI video creation SaaS
- **Billing boundary:** Use a credit ledger and optional recurring plan. Every generation must have a unique job ID, an auditable credit debit/refund and provider-cost tracking; never grant credits solely from a client response.

## First implementation sequence
1. 1) Keep provider API keys server-side and validate all generation inputs
2. 2) Add per-user quotas, concurrency limits and spend ceilings
3. 3) Create a credit ledger with idempotency keys and generation job states
4. 4) Verify payment webhooks before granting credits
5. 5) Add cancellation/refund handling for failed jobs
6. 6) Review generated-content rights, user uploads, retention and export limits

## Shared payment safety contract
- Select and onboard a payment provider only after confirming merchant eligibility in Kenya, supported KES settlement, international card acceptance, M-Pesa availability, fees, recurring-payment behavior and refund/dispute handling.
- Keep provider secrets in server-side environment variables. Never store raw card data.
- Create payment attempts on the server with a unique merchant reference and expected amount/currency.
- Treat browser redirects and client success messages as untrusted. Verify webhook signatures and independently query provider transaction status before granting access or marking an order paid.
- Make webhook processing idempotent. A repeated notification must not grant duplicate subscription time, credits, orders or certificates.
- Persist provider, provider reference, merchant reference, amount, currency, status, customer/account ID, product/plan ID and relevant billing period or order ID.
- Define cancellation, failed renewal, grace period, refund, dispute, receipt and customer-support workflows before launch.
- Keep this product's customer records, business data and entitlements logically isolated from every other product.

## Release gates
- [ ] Automated tests cover authorization, tenant isolation and payment state transitions.
- [ ] Sandbox tests cover success, decline, timeout, duplicate webhook, invalid signature, refund and cancellation.
- [ ] Secrets and production configuration are validated at startup.
- [ ] Database migrations, backup and restore have been tested.
- [ ] Terms, privacy notice, pricing, support contact and refund policy are published.
- [ ] Owner approval is recorded before merge, live credentials or deployment.

## Explicit non-goals for this branch
- No live payment credentials or real-money transactions.
- No production database migration or provider onboarding.
- No deployment or merge without owner approval.
