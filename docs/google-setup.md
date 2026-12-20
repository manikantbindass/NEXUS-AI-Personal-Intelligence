# Connect Gmail and Google Calendar

For [hosted use](operations.md), register a different web client for each environment with the exact callback `https://<domain>/v1/google/callback`. Keep the ID, secret and matching redirect URI on the API host. Verify consent, expiry, denial and disconnect with synthetic accounts. Obtain separate approval for any test send or event creation. Loopback instructions below are for local development.

NEXUS starts disconnected. A Google account in ChatGPT or a signed-in browser does not grant this application access. Use a dedicated Google test account with non-sensitive mail and events. No Google credentials are required to run the rest of NEXUS or its automated tests.

## Configure Google Cloud

1. Create or select a development project in [Google Cloud Console](https://console.cloud.google.com/). Enable the [Gmail API](https://console.cloud.google.com/apis/library/gmail.googleapis.com) and [Google Calendar API](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com) in that project.
2. In **Google Auth Platform → Branding**, set the application name, support email and developer contact. In **Audience**, choose the appropriate audience. For a personal test, choose External, keep the app in Testing and add the exact test account to Test users. See [Google's consent instructions](https://developers.google.com/workspace/guides/configure-oauth-consent).
3. For the local callback, register the loopback URL on the client. Leave public website fields empty when optional. Authorized domains are for domains you control when adding a homepage, policy or terms. Do not enter an IP address, port or a GitHub repository as your domain. Public distribution would require a separate privacy and Google verification review.
4. In **Data Access**, add the two initial scopes below. Add the optional scopes only for actions you intend to test. Gmail read access is restricted. Review [Gmail permissions](https://developers.google.com/workspace/gmail/api/auth/scopes) and [Calendar permissions](https://developers.google.com/workspace/calendar/api/auth).
5. In **Clients**, create a **Web application** client. Use this exact authorized redirect URI with no trailing slash. No Google JavaScript origin is needed for this server-side flow. See [Google's web server guide](https://developers.google.com/identity/protocols/oauth2/web-server).

```text
http://127.0.0.1:8015/v1/google/callback
```

| Permission | When requested | Application use |
| --- | --- | --- |
| `https://www.googleapis.com/auth/gmail.readonly` | Initial | Read message text, metadata, thread labels and incremental history. Google grants broader mailbox read access than the cached Inbox subset. |
| `https://www.googleapis.com/auth/calendar.events.owned.readonly` | Initial | Read events on owned calendars. NEXUS queries only the primary calendar. |
| `https://www.googleapis.com/auth/gmail.send` | Pending email review | Send one approved plain-text email. |
| `https://www.googleapis.com/auth/calendar.events.owned` | Pending event review | Google grants write access to owned events. The application implements insert only. |

No Gmail compose, modify, Drive, contacts, forwarding, event update or deletion feature is enabled. The Google grant and each NEXUS decision are separate. A write grant may remain active for further reviews. Disconnect to request revocation.

## Configure the API

Keep the existing database and `INTEGRATION_KEY`. For a new checkout only, run `python scripts/init_env.py` from the repository root. Add or complete the following entries in the ignored root `.env`. Enter the ID and secret locally. Never paste them into chat, a frontend variable, an issue or a commit. Keep downloaded client files outside the checkout.

```dotenv
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://127.0.0.1:8015/v1/google/callback
```

- **Compose** — Run `docker compose up --build` in the repository root. Compose passes the three variables to the API only and applies migrations on startup.
- **Native** — Follow [local development](setup/local-development.md#apply-migrations). With PostgreSQL running and the virtual environment active, run `alembic upgrade head` in `backend`. Start the API with `python -m uvicorn app.main:app --host 127.0.0.1 --port 8015 --no-access-log --no-proxy-headers`. Run `npm ci` and `npm run dev` in `frontend`. Restart the API after editing the environment. Keep access logs disabled because Google redirects contain temporary codes.
- Open [Settings](http://127.0.0.1:3001/#settings) after signing in. Use the same loopback hostname throughout. Select **Connect Google**, choose the test account, review both initial permissions and return to Settings. Check the displayed account and select **Sync now**. A disabled button indicates missing configuration or a mismatched redirect.
- Choose **Manual only** or enable a 15, 30, 60 or 180 minute interval. Set your briefing time, IANA time zone and daily availability hours. The default is 07:00 in Asia/Kolkata with availability from 07:00 to 21:00. Keep the API running. The next successful sync after the briefing time creates the daily snapshot.

## Live verification checklist

Use a test mailbox and calendar you control. These checks require actual consent and are separate from the simulated Google tests.

1. Decline the first consent request and verify that no new account is linked. Retry and grant only the two read permissions. Confirm that the dashboard shows the same account and a successful sync timestamp.
2. Compare a known message and an upcoming event with Google. Verify the recipient, time zone, all-day boundaries and location. Sync twice at least five seconds apart. Check that no duplicate appears and that mail read status stays unchanged.
3. Add an overlapping appointment in Google's test calendar and sync. Check the conflict indicator and available hours. Ask the Assistant to find a two-hour GATE slot and prepare an interview plan from a known message.
4. Prepare a reply and an event, inspect every field and reject both. Confirm no outgoing mail or calendar changes. Only test an actual send or creation when expressly authorized, with an address and calendar you own. Review the additional permission, then return to Approvals. Permission alone must leave the action pending.
5. Test another sync after token expiry. Disconnect and confirm that cached data disappears. Check [Google account access](https://myaccount.google.com/connections) and remove the grant manually if revocation was unconfirmed. Never share raw callbacks, cookies, tokens or private messages in evidence.

## Troubleshooting

- **Redirect mismatch** — Match the exact scheme, address, port and path. Check the client belongs to the project with both APIs enabled.
- **Access denied** — Check the test-user list, account policies and required grants. Start again after login or a ten-minute authorization timeout. Reconnect the same account. To switch accounts, disconnect first.
- **Expired history** — NEXUS reloads a recent Inbox page. Use **Load older from Gmail** for earlier items. **Continue sync** advances another history page. See [Gmail synchronization](https://developers.google.com/workspace/gmail/api/guides/sync).
- **Unknown or claimed action** — Check Gmail Sent or the primary calendar before preparing another action. NEXUS never retries an ambiguous external write automatically.

[Desktop setup](google-setup-desktop.png) · [Phone setup](google-setup-phone.png) · [Security and retention](security/security-model.md) · [Phase 5 status](phase-5-completion.md)
