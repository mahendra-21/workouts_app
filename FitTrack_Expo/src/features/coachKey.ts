import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
const K = 'fittrack_anthropic_key';
export async function getApiKey(): Promise<string | null> {
  try { if (Platform.OS === 'web') return typeof localStorage !== 'undefined' ? localStorage.getItem(K) : null; return await SecureStore.getItemAsync(K); } catch { return null; }
}
export async function setApiKey(v: string | null) {
  try {
    if (Platform.OS === 'web') { if (v) localStorage.setItem(K, v); else localStorage.removeItem(K); return; }
    if (v) await SecureStore.setItemAsync(K, v); else await SecureStore.deleteItemAsync(K);
  } catch { /* ignore */ }
}
