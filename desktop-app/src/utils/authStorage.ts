const POS_TOKEN_KEY = 'pos_branch_token';
const POS_BRANCH_KEY = 'pos_branch_info';
const REMEMBER_ME_KEY = 'unifood_pos_remember_me';
const SAVED_USERNAME_KEY = 'unifood_saved_branch_username';
const SAVED_CREDENTIALS_KEY = 'unifood_saved_branch_credentials';
const MANUAL_LOGOUT_KEY = 'unifood_pos_manual_logout';
const LEGACY_TOKEN_KEY = 'branch_token';
const LEGACY_BRANCH_KEY = 'branch_info';

const OBFUSCATION_SECRET = 'UniFoodPOS_Auth_Vault_v1';

export interface SavedBranchCredentials {
  username: string;
  password: string;
}

export interface NativeSavedSession {
  token: string;
  branch: any;
  username?: string;
  savedAt?: string;
}

function normalizeBranchData(rawBranch: any): any {
  if (!rawBranch || typeof rawBranch !== 'object') return rawBranch;
  return {
    ...rawBranch,
    hasSettingsPassword:
      rawBranch.hasSettingsPassword !== undefined
        ? Boolean(rawBranch.hasSettingsPassword)
        : Boolean(rawBranch.settingsPassword),
  };
}

function encodeCredentialsPayload(creds: SavedBranchCredentials): string {
  const json = JSON.stringify({ u: creds.username, p: creds.password });
  const textBytes = new TextEncoder().encode(json);
  const keyBytes = new TextEncoder().encode(OBFUSCATION_SECRET);
  const xored = new Uint8Array(textBytes.length);
  for (let i = 0; i < textBytes.length; i += 1) {
    xored[i] = textBytes[i] ^ keyBytes[i % keyBytes.length];
  }
  let binary = '';
  for (let i = 0; i < xored.length; i += 1) {
    binary += String.fromCharCode(xored[i]);
  }
  return btoa(binary);
}

function decodeCredentialsPayload(encoded: string): SavedBranchCredentials | null {
  try {
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const keyBytes = new TextEncoder().encode(OBFUSCATION_SECRET);
    const plain = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i += 1) {
      plain[i] = bytes[i] ^ keyBytes[i % keyBytes.length];
    }
    const json = new TextDecoder().decode(plain);
    const parsed = JSON.parse(json);
    if (parsed && typeof parsed.u === 'string' && typeof parsed.p === 'string') {
      return { username: parsed.u, password: parsed.p };
    }
  } catch {
    return null;
  }
  return null;
}

export function isManualLogoutActive(): boolean {
  try {
    return localStorage.getItem(MANUAL_LOGOUT_KEY) === '1';
  } catch {
    return false;
  }
}

export function getRememberMePreference(): boolean {
  try {
    return localStorage.getItem(REMEMBER_ME_KEY) !== '0';
  } catch {
    return true;
  }
}

export function getActiveBranchToken(): string | null {
  try {
    const direct = localStorage.getItem(POS_TOKEN_KEY) || sessionStorage.getItem(POS_TOKEN_KEY);
    if (direct) return direct;
    if (!isManualLogoutActive()) {
      const legacy = localStorage.getItem(LEGACY_TOKEN_KEY);
      if (legacy) {
        if (getRememberMePreference()) {
          localStorage.setItem(POS_TOKEN_KEY, legacy);
        } else {
          sessionStorage.setItem(POS_TOKEN_KEY, legacy);
        }
        return legacy;
      }
    }
  } catch {}
  return null;
}

export function getActiveBranchInfo(): any | null {
  try {
    const raw =
      localStorage.getItem(POS_BRANCH_KEY) ||
      sessionStorage.getItem(POS_BRANCH_KEY) ||
      (!isManualLogoutActive() ? localStorage.getItem(LEGACY_BRANCH_KEY) : null);
    if (!raw) return null;
    const parsed = normalizeBranchData(JSON.parse(raw));
    if (parsed && !localStorage.getItem(POS_BRANCH_KEY) && !sessionStorage.getItem(POS_BRANCH_KEY)) {
      if (localStorage.getItem(POS_TOKEN_KEY)) {
        localStorage.setItem(POS_BRANCH_KEY, JSON.stringify(parsed));
      } else if (sessionStorage.getItem(POS_TOKEN_KEY)) {
        sessionStorage.setItem(POS_BRANCH_KEY, JSON.stringify(parsed));
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveActiveBranchSession(token: string, branchData: any, persist: boolean): void {
  const normalized = normalizeBranchData(branchData);
  const serialized = JSON.stringify(normalized);
  try {
    localStorage.removeItem(MANUAL_LOGOUT_KEY);
    if (persist) {
      localStorage.setItem(POS_TOKEN_KEY, token);
      localStorage.setItem(POS_BRANCH_KEY, serialized);
      sessionStorage.removeItem(POS_TOKEN_KEY);
      sessionStorage.removeItem(POS_BRANCH_KEY);
    } else {
      sessionStorage.setItem(POS_TOKEN_KEY, token);
      sessionStorage.setItem(POS_BRANCH_KEY, serialized);
      localStorage.removeItem(POS_TOKEN_KEY);
      localStorage.removeItem(POS_BRANCH_KEY);
    }
  } catch {}
}

export function updateSavedBranchInfo(branchData: any): void {
  const normalized = normalizeBranchData(branchData);
  const serialized = JSON.stringify(normalized);
  try {
    if (localStorage.getItem(POS_TOKEN_KEY)) {
      localStorage.setItem(POS_BRANCH_KEY, serialized);
    } else if (sessionStorage.getItem(POS_TOKEN_KEY)) {
      sessionStorage.setItem(POS_BRANCH_KEY, serialized);
    }
  } catch {}
}

export function clearActiveBranchSession(isManualLogout: boolean): void {
  try {
    localStorage.removeItem(POS_TOKEN_KEY);
    localStorage.removeItem(POS_BRANCH_KEY);
    sessionStorage.removeItem(POS_TOKEN_KEY);
    sessionStorage.removeItem(POS_BRANCH_KEY);
    if (isManualLogout) {
      localStorage.setItem(MANUAL_LOGOUT_KEY, '1');
    }
  } catch {}
}

export function saveRememberedCredentials(username: string, password: string): void {
  const cleanUser = username.trim();
  try {
    localStorage.setItem(REMEMBER_ME_KEY, '1');
    localStorage.setItem(SAVED_USERNAME_KEY, cleanUser);
    localStorage.setItem(
      SAVED_CREDENTIALS_KEY,
      encodeCredentialsPayload({ username: cleanUser, password })
    );
  } catch {}
}

export function loadRememberedCredentials(): {
  username: string;
  password: string;
  rememberMe: boolean;
} {
  const rememberMe = getRememberMePreference();
  try {
    const encoded = localStorage.getItem(SAVED_CREDENTIALS_KEY);
    if (encoded) {
      const decoded = decodeCredentialsPayload(encoded);
      if (decoded) {
        return {
          username: decoded.username,
          password: decoded.password,
          rememberMe,
        };
      }
    }
    const legacyUser = localStorage.getItem(SAVED_USERNAME_KEY) || '';
    return {
      username: legacyUser,
      password: '',
      rememberMe,
    };
  } catch {
    return { username: '', password: '', rememberMe };
  }
}

export function clearRememberedCredentials(): void {
  try {
    localStorage.setItem(REMEMBER_ME_KEY, '0');
    localStorage.removeItem(SAVED_USERNAME_KEY);
    localStorage.removeItem(SAVED_CREDENTIALS_KEY);
  } catch {}
}

function getElectronApi(): any | null {
  if (typeof window === 'undefined') return null;
  return (window as any).electronAPI || null;
}

export async function saveNativeSession(payload: NativeSavedSession): Promise<void> {
  try {
    const bridge = getElectronApi();
    if (bridge?.invoke) {
      await bridge.invoke('save-session', payload);
    }
  } catch {}
}

export async function loadNativeSession(): Promise<NativeSavedSession | null> {
  try {
    const bridge = getElectronApi();
    if (!bridge?.invoke) return null;
    const res = await bridge.invoke('get-saved-session');
    if (res && typeof res === 'object' && typeof res.token === 'string' && res.branch) {
      return res as NativeSavedSession;
    }
  } catch {}
  return null;
}

export async function clearNativeSession(): Promise<void> {
  try {
    const bridge = getElectronApi();
    if (bridge?.invoke) {
      await bridge.invoke('clear-session');
    }
  } catch {}
}

export async function saveNativeCredentials(creds: SavedBranchCredentials): Promise<void> {
  try {
    const bridge = getElectronApi();
    if (bridge?.invoke) {
      await bridge.invoke('save-credentials', creds);
    }
  } catch {}
}

export async function loadNativeCredentials(): Promise<SavedBranchCredentials | null> {
  try {
    const bridge = getElectronApi();
    if (!bridge?.invoke) return null;
    const res = await bridge.invoke('get-saved-credentials');
    if (
      res &&
      typeof res === 'object' &&
      typeof res.username === 'string' &&
      typeof res.password === 'string'
    ) {
      return { username: res.username, password: res.password };
    }
  } catch {}
  return null;
}

export async function clearNativeCredentials(): Promise<void> {
  try {
    const bridge = getElectronApi();
    if (bridge?.invoke) {
      await bridge.invoke('clear-credentials');
    }
  } catch {}
}
