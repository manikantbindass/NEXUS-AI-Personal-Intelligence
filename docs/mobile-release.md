# NEXUS web and Android beta

## First sign-in

The [web workspace](https://nexus-ai-manikant.vercel.app/login) requires an invitation for the first account. The Android companion shares this workspace. Installing it grants no account or access to data.

The operator generates a random 32-byte invitation as 64 lowercase hexadecimal characters and sets only the SHA-256 digest of that text in the API's `NEXUS_ENROLLMENT_HASH`. Open the private login URL with the fragment `#enroll=<invitation>` on a trusted device. Do not send it in chat or paste it into an issue. The login page clears the fragment and asks for a display name, email and password. The API serializes activation and refuses reuse once a user exists. Remove the hash from the API configuration after activation and redeploy the API. Use email and password for subsequent sign-ins. There is no email delivery or recovery service.

## Optional sign-in methods

Set up a confidential Auth0 web application with the callback `https://nexus-ai-manikant.vercel.app/v1/auth/identity/callback`. In the API project only, configure `AUTH0_DOMAIN` as the tenant hostname ending in .auth0.com, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET` and a comma-separated `AUTH0_CONNECTIONS` containing only working, tested connections. Leave the list empty until the provider apps and callback are configured. Redeploy the API after changes.

| Setting | Auth0 connection |
| --- | --- |
| google | google-oauth2 |
| github | github |
| facebook | facebook (Meta) |
| linkedin | linkedin |
| sms | sms (requires a delivery provider and may incur fees) |

Sign in by email, open Settings, confirm your password and link each identity you own. The authorization code flow uses [PKCE with a client secret](https://support.auth0.com/center/s/article/Combining-PKCE-and-a-Client-Secret-for-Auth0-Applications). Only the issuer and subject fingerprint is stored. No accounts are automatically created or linked by matching email. Removing a method invalidates other sessions. Workspace mail, calendar and GitHub grants are separate. The beta deployment has no external sign-in providers enabled.

## Hosting and recovery

- Keep API and Next.js projects separate. Configure the exact web hostname in `NEXUS_DOMAIN`, the API hostname in `NEXUS_API_HOST` and an independent high-entropy `NEXUS_GATEWAY_KEY` in both projects. Set `NEXT_PUBLIC_NEXUS_HOSTED=1` at web build time. Keep all credentials server-side.
- In the API set `NEXUS_SERVERLESS=1`, `NEXUS_ENV=production`, `COOKIE_SECURE=true`, `CRON_SECRET`, `INTEGRATION_KEY` and the isolated TLS PostgreSQL settings described in [operations](operations.md). Use a separate migration role to run `alembic upgrade head`, `alembic check` and `python -m app.privileges` from backend. The runtime role must have no ownership or RLS bypass. Revision 0011 adds login identities and owner/viewer roles. The API cannot grant roles.
- Use fresh linked staging directories under `.venv/release` matching the project names in `scripts/vercel-stage.ps1`. Run the script from the root with `api` or `web` and review each staged file list before an approved release. Never deploy the repository root or private configuration directory. Verify API health and readiness and test signed-out access through the web hostname.
- Vercel runs a [daily cron](https://vercel.com/docs/cron-jobs/usage-and-pricing) scheduled for 02:00 UTC. The active dashboard also requests bounded workflow and indexing work. Exact-time jobs and continuous background processing require the supervised worker profile. Readiness covers database availability and schema, not cron delivery. Request limits are per process. Database-backed usage budgets are separate. Keep model credentials unset to avoid paid model calls.
- The proxy caps bodies at 4 MiB within [function limits](https://vercel.com/docs/functions/limitations). Native OCR and local embedding weights are outside this deployment. Use the full local stack for those features.
- Before migrations, take an encrypted, access-controlled PostgreSQL backup with a role able to read all protected rows. Back up the encryption key separately. Restore into a new isolated database, apply the required migration and grants, verify policy isolation and encrypted record access, then switch the runtime connection after approval. Follow the [recovery procedure](operations.md) for the supervised stack. No automated off-site backup or production restore drill is implied.

## Android build

Android 8.0 or later and an HTTPS browser are required. The companion checks service availability and opens fixed workspace links via Custom Tabs or the default browser. It requests internet access only. Sign in once in that browser before using section shortcuts. The APK has no offline workspace.

On Windows, install a JDK, Android platform 36 and Build Tools 36.0.0. Keep a PKCS12 key with alias `nexus` outside the repository. Supply its password privately as `NEXUS_SIGN_PASS`. Run from the repository root.

```powershell
./android/build.ps1 -JavaHome $env:JAVA_HOME -BuildTools "$env:ANDROID_HOME/build-tools/36.0.0" -AndroidJar "$env:ANDROID_HOME/platforms/android-36/android.jar" -KeyStore $keystorePath
```

The script runs [apksigner](https://developer.android.com/tools/apksigner), checks alignment and writes the APK and SHA256SUMS.txt under android/build. Verify the download against the published checksum before installation. Keep an offline backup of the signing key and password to issue updates.
