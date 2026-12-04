import { createHash } from 'node:crypto';

/** 10 hex characters (40 bits): ample to tell apart the versions of a few dozen files. */
const VERSION_LENGTH = 10;

/**
 * Short content hash used as the `?v=` cache-buster on social-card URLs. The same bytes
 * always give the same version, and any change to the image gives a new one, so a
 * re-rendered card gets a new URL while an untouched card keeps its old one.
 */
export function contentVersion(bytes: Uint8Array): string {
	return createHash('sha256').update(bytes).digest('hex').slice(0, VERSION_LENGTH);
}
