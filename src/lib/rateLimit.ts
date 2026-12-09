/** @file A sliding-window rate limit held in memory. No I/O. */

/**
 * Creates a limit of `limit` hits per key in any `windowMs`.
 *
 * shortcut: the hits live in one server instance's memory, so a cold start or a second instance counts from zero; move to a shared store (Redis, or a firewall rule) if spam gets through.
 *
 * @param limit - Hits allowed per key within the window.
 * @param windowMs - Length of the window.
 * @returns `allow(key, now)`, which records a hit and returns `true`, or
 *   returns `false` for a key already at the limit.
 */
export function createRateLimit(limit: number, windowMs: number) {
	const hits = new Map<string, readonly number[]>();
	let nextPruneAt = Number.NEGATIVE_INFINITY;

	/**
	 * Counts one hit against a key and clears inactive keys once per window.
	 *
	 * @param key - Who is asking.
	 * @param now - The current time in milliseconds.
	 * @returns Whether the hit is within the limit.
	 */
	function allow(key: string, now = Date.now()): boolean {
		const since = now - windowMs;
		if (now >= nextPruneAt) {
			for (const [other, times] of hits) {
				if ((times.at(-1) ?? 0) <= since) hits.delete(other);
			}
			nextPruneAt = now + windowMs;
		}
		const recent = (hits.get(key) ?? []).filter((time) => time > since);
		if (recent.length >= limit) return false;
		hits.set(key, [...recent, now]);
		return true;
	}

	return allow;
}
