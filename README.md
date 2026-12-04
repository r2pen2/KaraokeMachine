# Karaoke Machine

Managing 3D print orders from Facebook Marketplace: filaments, products and orders.
Next.js (app router) + Mantine.

Live at **https://karaoke.joed.dev**, on glados (the joed.dev stack).

## How it fits together

- **Sign-in:** joed.dev SSO. Traefik's `sso@file` lets in only people Lumos gives the `karaoke` app
  ([r2pen2/it](https://github.com/r2pen2/it) `lumos/lumos.json`, or the admin tab on access.joed.dev), and passes
  their email as `X-Auth-Request-Email`.
- **Data:** Firestore in the app's Firebase project, read and written only on the server
  (`app/api/db/route.ts`, `lib/server/`) with a service account. The browser calls `/api/db`
  (`lib/db/firestore.ts`). Each person's data is keyed by the uid Firebase Auth has for their email, which is how
  it was keyed when the app signed in with Google through Firebase, so old data carries over.
- **Deploy:** push to master → `.github/workflows/publish.yml` builds `ghcr.io/r2pen2/karaoke-web` and deploys
  `deploy/compose/web.yml` to glados through r2pen2/devops (`deploy/apps.json`, runner from devops `ci/runners.json`).

## Secrets

| GitHub secret | What |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | The Firebase project's service account key (JSON). Firebase console → Project settings → Service accounts → *Generate new private key*, then `gh secret set FIREBASE_SERVICE_ACCOUNT -R r2pen2/KaraokeMachine < key.json`. |

The deploy writes it to `/opt/services/data/app-env/karaoke.env` on glados. Without it the app runs and says its
database isn't connected.

## Local development

```bash
npm ci
FIREBASE_SERVICE_ACCOUNT="$(cat key.json)" DEV_USER_EMAIL=you@example.com npm run dev
```

`DEV_USER_EMAIL` stands in for the joed.dev sign-in (ignored in production).
