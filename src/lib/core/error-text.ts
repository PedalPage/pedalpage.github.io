/** Anything can be thrown; this is its text for the rider. */
export const errorText = (e: unknown): string => (e instanceof Error ? e.message : String(e));
