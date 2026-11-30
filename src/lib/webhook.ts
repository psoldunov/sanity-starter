/**
 * How old a signature may be, in milliseconds. Sanity retries twice at
 * 30-second intervals; five minutes also allows delivery delays.
 */
const MAX_SIGNATURE_AGE_MS = 300_000;

/**
 * Checks the timestamp in a Sanity webhook signature.
 * @param header - The signature header.
 * @param now - Current time in milliseconds.
 * @returns Whether the timestamp is within the accepted window.
 */
export function isFreshSignatureTimestamp(
	header: string,
	now: number,
): boolean {
	const match = /^t=(\d+)[, ]+v1=[^, ]+$/.exec(header);
	if (!match) return false;
	const timestamp = Number(match[1]);
	return (
		Number.isSafeInteger(timestamp) &&
		timestamp >= now - MAX_SIGNATURE_AGE_MS &&
		timestamp <= now + 60_000
	);
}
