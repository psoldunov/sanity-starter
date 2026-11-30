# Keep the `page` field key on links

A link's `page` field used to be a plain page reference. It now holds an `internalDestination`, which is a document reference (a page, a post or another linkable type) or a static Next route. The field key stays `page` for content backward compatibility, even though the value is no longer always a page.
