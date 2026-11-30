# Negotiate markdown with a 307 redirect

A page's or post's markdown is served at its own `.md` URL and nowhere else. A page URL requested with `Accept: text/markdown` redirects to it with a 307. Every URL then has exactly one body, so a CDN that ignores `Vary` has nothing to mix up.

## Considered options

- Rewriting in place, so the page URL itself answers with markdown. A CDN that ignores `Vary` could cache the wrong body for that URL.
- A 308 redirect. A permanent redirect is cacheable by default, and this one only holds for clients that ask for markdown.

## Consequences

The redirect must carry no caching headers, so do not add a `Cache-Control` to it. `next start` sends none of the `headers()` in `next.config.ts` with a redirect. No cache may store a 307 without explicit freshness, because a 307 is not heuristically cacheable (RFC 9111 §3, RFC 9110 §15.1), so a browser is never handed a cached one. The worst a cache can do is give an agent the HTML it would have got anyway.
