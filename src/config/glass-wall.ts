/**
 * Glass Wall feed configuration.
 *
 * Empty feed URLs render an unavailable state and fetch nothing. Never
 * point these at a feed that does not exist, and never hard-code feed
 * URLs in components.
 *
 * Status feed contract: the panel normalizes { checks: [...] },
 * a bare array of { name, status } objects, or { sites: [...] }.
 * Unknown statuses stay unknown.
 *
 * Crew-log contract: { generatedAt, entries: [{ ts, bot, summary }] }.
 * Entries must be summaries only — no client details, addresses,
 * credentials, or other sensitive material.
 */
export const STATUS_FEED_URL = "";
export const CREW_LOG_FEED_URL = "/crew-log.json";
