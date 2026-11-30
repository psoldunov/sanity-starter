# Use LQIP for image placeholders

`defineImage()` asks Sanity for LQIP metadata instead of a blurhash. Sanity stores LQIP as a base64 data URI that works as `next/image`'s `blurDataURL` without changes. A blurhash needs a decoder library at runtime.

## Consequences

Sanity writes image metadata at upload time. Assets uploaded under a different setting keep the metadata they had.
