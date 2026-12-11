import { Platform } from 'react-native';

const TOKEN_KEY = 'icutz_mobile_jwt';
let memoryToken = '';

export function saveSessionToken(token: string): void {
  memoryToken = token;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      if (token) window.localStorage.setItem(TOKEN_KEY, token);
      else window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      // ignore storage quota/privacy errors
    }
  }
}

export function loadSessionToken(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      return window.localStorage.getItem(TOKEN_KEY) ?? memoryToken;
    } catch {
      return memoryToken;
    }
  }
  return memoryToken;
}
