/** Builds the DataView that Web Bluetooth hands to notification handlers. */
export const dv = (...bytes: number[]): DataView => new DataView(new Uint8Array(bytes).buffer);
