# Deployment

The starter targets Vercel and works anywhere that runs a Next.js 16 server.

## Vercel

### 1. Import the repository

Push your fork to GitHub/GitLab/Bitbucket and import it at
[vercel.com/new](https://vercel.com/new). Vercel detects Next.js; leave the
build settings alone. Set the install command to `bun install` if it is not
detected.

### 2. Environment variables

In Project → Settings → Environment Variables:

| Variable | Environments | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Production, Preview, Development | Required. |
| `NEXT_PUBLIC_SANITY_DATASET` | Production, Preview, Development | Required. |
| `NEXT_PUBLIC_SANITY_API_VERSION` | all | Optional; pin it once live. |
| `SANITY_API_READ_TOKEN` | all | Viewer token. Needed for draft mode and live preview. |
| `SANITY_AUTH_TOKEN` | **Production only** | Deploy Studio token. Only used by the postinstall schema deploy. |

Full descriptions in [configuration](./configuration.md). The site URL is not
on the list: Vercel supplies it (see
[configuration → Site URL](./configuration.md#site-url)).

### 3. What postinstall does on Vercel

[`scripts/postinstall.sh`](../scripts/postinstall.sh) runs after every install:

- **When `VERCEL_ENV=production`**: `sanity schema deploy` followed by
  `sanity manifest extract --path public/admin/static`. This publishes the Studio
  schema so the Sanity Dashboard, Canvas and Agent Actions can discover it. It
  needs `SANITY_AUTH_TOKEN`; without it the step fails and, because the script
  runs under `set -e`, so does the install.
- **Always, first**: `bun run sections:gen`, which writes the gitignored
  `src/sections/*.generated.ts` registries. It runs before the schema deploy,
  because the Studio schema imports them, and regardless of
  `SKIP_SANITY_TYPEGEN`.
- **Always**: `bun run typegen`, regenerating `schema.json` and
  `src/sanity/types/sanity.types.ts`. Both are gitignored, so they are absent
  from a fresh checkout and every build has to produce them. This step is
  best-effort — if it fails, the script prints guidance and exits 0. `prebuild`
  runs typegen again anyway, and *that* failure is fatal, which is where a real
  configuration problem surfaces.

Set `SKIP_SANITY_TYPEGEN=1` to skip the typegen step in an install-only stage.

### 4. CORS

The Studio and the site both talk to the Content Lake from the browser. Add your
deployment origins at **sanity.io/manage → Project → API → CORS origins**:

- `https://your-domain.com` (with credentials)
- `http://localhost:3000` (with credentials) for local development
- your Vercel preview domain, if you preview from there

### 5. Presentation and draft mode

Presentation is configured in [`sanity.config.ts`](../sanity.config.ts) with
`previewUrl.previewMode.enable = '/api/draft-mode/enable'`. The route handler
lives at
[`src/app/api/draft-mode/enable/route.ts`](../src/app/api/draft-mode/enable/route.ts)
and needs `SANITY_API_READ_TOKEN` in whichever environment you preview from.

The security headers in [`next.config.ts`](../next.config.ts) set
`Content-Security-Policy: frame-ancestors 'self' https://www.sanity.io https://*.sanity.io https://*.sanity.studio`.
The embedded Studio frames the site in Presentation, and the Sanity Dashboard
at `www.sanity.io` frames the Studio, so `X-Frame-Options` cannot be used.

Keep `https://www.sanity.io` spelled out. The Dashboard also checks the policy
on its own server, and that check does not match wildcards. With only
`https://*.sanity.io`, the Studio loads but the Dashboard still shows "Unable
to load studio: Failed to load iframe due to Content-Security-Policy". If you
host the Studio somewhere else, add its origin to that policy.

### 6. Custom domain

Add the domain in Vercel, add it to the CORS origins in sanity.io/manage, then
redeploy production. Canonicals, the sitemap and the LLM files are written at
build time from the project's shortest custom domain, so the old build keeps the
old origin.

### 7. Skipped builds

[`vercel.json`](../vercel.json) points `ignoreCommand` at
[`scripts/vercel-ignore.sh`](../scripts/vercel-ignore.sh), so a preview of a commit
that touches only prose and agent configuration does not spend a build.
Production always builds.
The logic sits in a script because Vercel rejects an `ignoreCommand` longer
than 256 characters. Excluded: `docs/`, `.github/`, `.claude/`, `.vscode/`, `.ensemblr/`,
`.mcp.json`, `doctor.config.json`, `.fallowrc.jsonc` and any `*.md`. A skipped
deployment shows as **"Build skipped"** in the Vercel log — that is the
explanation.

It errs towards building. `ignoreCommand` skips on exit 0 and builds on
anything else, and the command exits non-zero whenever it cannot be sure:

- **No `VERCEL_GIT_PREVIOUS_SHA`** — the first deployment of a project or
  branch, and any deployment after a failed one. There is no known-good commit
  to diff against, so it always builds. Getting this wrong is how a production
  domain ends up with nothing aliased to it.
- **The previous SHA is not in the clone** — `git diff` errors, so it builds.
- **`VERCEL_ENV=production`** — it always builds. Promoting a preview to
  production rebuilds the same commit, so the diff against the previous SHA is
  empty and would cancel the promotion.

On a preview, the one case it will skip is redeploying a commit that already
deployed successfully and unchanged. Push an empty commit, or delete the file, if you
need to force that build.

## Other platforms

Nothing here is Vercel-specific except the site URL, which `getSiteUrl()`
reads from Vercel's variables. Anywhere that runs a Node 22.21+ Next server works:

```bash
bun install     # runs typegen via postinstall
bun run build
bun start
```

Adjust for the platform:

- **Set `VERCEL_URL` to your domain**, without the scheme (`example.com`).
  `getSiteUrl()` only reads Vercel's variables, so without it metadata and the
  sitemap point at `http://localhost:3000`. Do not set `VERCEL_ENV`: it also
  turns on the production schema deploy in postinstall.
- **The schema deploy will not run.** It is gated on `VERCEL_ENV=production`.
  Run `bunx sanity schema deploy` manually (or in your CI pipeline) when the
  schema changes, with `SANITY_AUTH_TOKEN` in the environment.
- **Docker**: install with `SKIP_SANITY_TYPEGEN=1` if credentials are not
  available at that layer, then run `bun run build` in a stage that has them —
  `prebuild` regenerates types there.
- **Static export is not possible.** Draft mode, the Live Content API and the
  embedded Studio all need a server.

The build also emits the Studio route, so `/admin` is served by the same
deployment. To host the Studio separately instead, deploy it with
`bunx sanity deploy` and delete the `(studio)` route group.

## Pre-deploy checklist

- [ ] `bun run check` passes (lint, typecheck, tests)
- [ ] `bun run build` succeeds locally
- [ ] Environment variables set for every environment that needs them
- [ ] `SANITY_API_READ_TOKEN` is a Viewer token, not an Editor token
- [ ] `SANITY_AUTH_TOKEN` set on production only, never in `.env.local`
- [ ] CORS origins added for every deployment domain
- [ ] A `settings` document exists and is published
- [ ] A page with route `/` exists and is published

Related: [configuration](./configuration.md) · [troubleshooting](./troubleshooting.md)

## Check the public origin before launch

A public production deployment can be indexed before a custom domain is
attached. Check the canonical and /robots.txt on the *.vercel.app alias
before sharing it. Use Vercel Deployment Protection for a private review
site. For a public review site that should stay out of search, send
X-Robots-Tag: noindex from the review host and allow crawlers to read it.
Check the header on the served response.

When auditing a local production build, set VERCEL_URL to the intended host
without a scheme before building. With neither Vercel URL variable set,
the build uses localhost and PORT (3000 by default) in its absolute URLs.
Rebuild after changing the host and inspect a page canonical and the sitemap.
