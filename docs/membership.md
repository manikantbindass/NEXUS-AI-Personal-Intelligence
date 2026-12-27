# Personal demo and subscription preview

On the [login page](https://nexus-ai-manikant.vercel.app/login), choose **Start free trial**. Registration creates a private workspace with 168 hours of access. No card, payment mandate or Razorpay request is involved. Sign in again with the same email and password. Open **Settings → Membership and trial details** to see the exact deadline.

| Preview | First paid period | Renewal |
| --- | --- | --- |
| Monthly | ₹99 for one month (list price ₹299) | ₹199 per month |
| Quarterly | ₹299 for three months | ₹429 every three months |
| Annual | ₹999 for twelve months | ₹999 every year |

The [Vercel Hobby](https://vercel.com/docs/plans/hobby) personal demo has checkout disabled. Expired trials retain their saved data and can sign in to check membership. Existing private accounts keep their access rules. Signing up does not use the operator invitation. The demo permits a trial per registered email. It does not verify mailbox ownership or enforce one trial per person.

## Data and access

- Hosted trial registration requires `NEXUS_TRIALS=1`. Turn it off to close new registrations without resetting deadlines. The ordinary hosted registration endpoint stays closed. Registration is rate limited by client and capped at 30 newly created accounts per rolling hour across hosted instances.
- The registration transaction writes one encrypted `razorpay.membership` integration under the account's row-level security policy. This is internal membership state, independent of gateway configuration. There is no new migration beyond revision 0012. Keep the integration encryption key with the database backup. A missing membership row denotes a legacy account. Never remove a membership record to suspend access.
- Authenticated workspace requests and scheduled owner scans check the later of the original trial deadline and verified paid period end. A 402 response opens the membership page. The account can still view membership, sign out, refresh its login or change its password. The sandbox keeps all payment endpoints disabled.
- Registration logs a trial event. The server audits checkout creation, cancellation and accepted subscription events without storing card data. Run `python -m pytest -q tests/test_billing.py tests/test_identity.py` from the configured backend against an isolated local database.

## Future Razorpay testing

Use a separate test environment with a Razorpay merchant account. Keep the public demo on `NEXUS_CHECKOUT=off`. Do not enable live billing until the hosting plan permits commercial use and a separate release review is complete.

1. Set backend-only `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and an independent `RAZORPAY_WEBHOOK_SECRET` of at least 24 random characters in the test secret store. Set `NEXUS_CHECKOUT=test`. Never put these values in browser variables.
2. Create INR recurring plans for 19900 paise monthly, 42900 paise every three months and 99900 paise yearly. Set their IDs in `RAZORPAY_PLAN_MONTHLY`, `RAZORPAY_PLAN_QUARTERLY` and `RAZORPAY_PLAN_ANNUAL`. The API checks amount, currency and interval before redirecting to [Razorpay hosted checkout](https://razorpay.com/docs/api/payments/subscriptions/create-subscription/).
3. Configure the API origin's `/hooks/razorpay` endpoint for `subscription.authenticated`, `subscription.charged`, `subscription.cancelled`, `subscription.completed` and `subscription.expired`. Preserve the raw request bytes and signature header. Test [webhook validation](https://razorpay.com/docs/webhooks/validate-test/) with valid, duplicate and invalid requests.
4. Only after the trial expires can a user choose a paid plan. The introductory monthly and quarterly prices use an upfront payment and a future recurring start. Annual billing starts immediately on purchase. New subscriptions after an earlier paid period use regular pricing. Links expire in 30 minutes. The recurring schedule is bounded to ten years of cycles. Cancellation stops renewal and retains verified paid access through its end.
5. Confirm the actual mandate, first payment, renewal amount, signed event fields and cancellation in Razorpay test mode for each plan. Checkout returns alone never unlock access. Refunds, disputes, payment reconciliation after provider outages, commercial policies, email verification and production merchant onboarding require separate work before accepting real money.
