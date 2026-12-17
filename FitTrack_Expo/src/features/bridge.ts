/** Lets the picker modal hand its selection back to whichever screen opened it. */
export const pickerBridge: { cb: ((ids: string[]) => void) | null } = { cb: null };
