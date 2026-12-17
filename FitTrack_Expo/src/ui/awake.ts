import { useEffect } from 'react';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
/** Keeps the screen on while mounted. Errors (unsupported browsers, backgrounding) are ignored. */
export function useAwake(tag: string) {
  useEffect(() => {
    activateKeepAwakeAsync(tag).catch(() => {});
    return () => { try { Promise.resolve(deactivateKeepAwake(tag)).catch(() => {}); } catch { /* ignore */ } };
  }, [tag]);
}
