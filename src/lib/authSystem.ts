export interface AuthSystemSession {
  valid: boolean;
  accessToken: string;
  refreshToken: string | null;
  userId: string | null;
  email: string | null;
  name: string | null;
  appId: string | null;
  appName: string | null;
  appDomain: string | null;
  role: string | null;
  roles: string[];
  permissions: Record<string, string[]>;
  permissionsHierarchy: Record<string, unknown>;
  environment: string | null;
  tenantId: string | null;
  tenantName: string | null;
  hasAccess: boolean;
  issuedAt: number | null;
  expiresAt: number | null;
  issuer: string | null;
  audience: string | null;
  raw: Record<string, unknown>;
}

interface AuthEnvelope<T> {
  success: boolean;
  data: T | null;
  error?: {
    message?: string;
    code?: string;
    hint?: string | null;
  } | null;
  message?: string;
}

interface AuthExchangeData {
  access_token?: string;
  refresh_token?: string;
  [key: string]: unknown;
}

interface AuthVerifyData {
  valid?: boolean;
  [key: string]: unknown;
}

const AUTH_SESSION_STORAGE_KEY = 'ayala_authsystem_session';
const AUTH_ACCESS_TOKEN_STORAGE_KEY = 'ayala_authsystem_access_token';
const AUTH_REFRESH_TOKEN_STORAGE_KEY = 'ayala_authsystem_refresh_token';

const authSystemBaseUrl = import.meta.env.VITE_AUTHSYSTEM_BASE_URL;
const authSystemExchangeCodeUrl = import.meta.env.VITE_AUTHSYSTEM_EXCHANGE_CODE_URL;
const authSystemApplicationId = import.meta.env.VITE_AUTHSYSTEM_APPLICATION_ID;
const authSystemApiKey = import.meta.env.VITE_AUTHSYSTEM_API_KEY;
const authSystemRedirectUri = import.meta.env.VITE_AUTHSYSTEM_REDIRECT_URI;

export const authSystemConfigured = Boolean(
  authSystemBaseUrl &&
    authSystemExchangeCodeUrl &&
    authSystemApplicationId &&
    authSystemApiKey &&
    authSystemRedirectUri,
);

export function getMissingAuthSystemConfigKeys(): string[] {
  const missing: string[] = [];

  if (!authSystemBaseUrl) missing.push('VITE_AUTHSYSTEM_BASE_URL');
  if (!authSystemExchangeCodeUrl) missing.push('VITE_AUTHSYSTEM_EXCHANGE_CODE_URL');
  if (!authSystemApplicationId) missing.push('VITE_AUTHSYSTEM_APPLICATION_ID');
  if (!authSystemApiKey) missing.push('VITE_AUTHSYSTEM_API_KEY');
  if (!authSystemRedirectUri) missing.push('VITE_AUTHSYSTEM_REDIRECT_URI');

  return missing;
}

function ensureAuthSystemConfigured() {
  const missing = getMissingAuthSystemConfigKeys();

  if (missing.length > 0) {
    throw new Error(`AuthSystem configuration is missing: ${missing.join(', ')}`);
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toStringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

function toNumberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function toPermissionsMap(value: unknown): Record<string, string[]> {
  if (!isPlainObject(value)) return {};

  return Object.entries(value).reduce<Record<string, string[]>>((acc, [key, rawValue]) => {
    acc[key] = toStringArray(rawValue);
    return acc;
  }, {});
}

function toRecord(value: unknown): Record<string, unknown> {
  return isPlainObject(value) ? value : {};
}

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);

  if (typeof atob === 'function') {
    return atob(padded);
  }

  const buffer = (globalThis as typeof globalThis & { Buffer?: { from: (input: string, encoding: string) => { toString: (encoding: string) => string } } }).Buffer;
  if (buffer) {
    return buffer.from(padded, 'base64').toString('utf8');
  }

  throw new Error('No base64 decoder is available');
}

export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const parsed = JSON.parse(decodeBase64Url(parts[1]));
    return isPlainObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function isJwtExpired(payload: Record<string, unknown>): boolean {
  const expiresAt = toNumberOrNull(payload.exp);
  if (expiresAt === null) return false;

  return expiresAt * 1000 <= Date.now();
}

function normalizeAuthPayload(payload: unknown, accessToken: string, refreshToken: string | null): AuthSystemSession {
  const data = toRecord(payload);

  return {
    valid: data.valid !== false,
    accessToken,
    refreshToken,
    userId: toStringOrNull(data.sub),
    email: toStringOrNull(data.email),
    name: toStringOrNull(data.name),
    appId: toStringOrNull(data.app_id),
    appName: toStringOrNull(data.app_name),
    appDomain: toStringOrNull(data.app_domain),
    role: toStringOrNull(data.role),
    roles: toStringArray(data.roles),
    permissions: toPermissionsMap(data.permissions),
    permissionsHierarchy: toRecord(data.permissions_hierarchy),
    environment: toStringOrNull(data.environment),
    tenantId: toStringOrNull(data.tenant_id),
    tenantName: toStringOrNull(data.tenant_name),
    hasAccess: data.has_access !== false,
    issuedAt: toNumberOrNull(data.iat),
    expiresAt: toNumberOrNull(data.exp),
    issuer: toStringOrNull(data.iss),
    audience: toStringOrNull(data.aud),
    raw: data,
  };
}

function getBaseUrl(): string {
  ensureAuthSystemConfigured();
  return authSystemBaseUrl as string;
}

function buildAuthEndpointUrl(path: string): string {
  return new URL(path, getBaseUrl()).toString();
}

function getErrorMessage(response: unknown, fallback: string): string {
  if (isPlainObject(response)) {
    const error = response.error;
    if (isPlainObject(error) && typeof error.message === 'string' && error.message.trim()) {
      return error.message;
    }

    if (typeof response.message === 'string' && response.message.trim()) {
      return response.message;
    }
  }

  return fallback;
}

async function requestAuthEndpoint<T>(url: string, body: Record<string, unknown>): Promise<AuthEnvelope<T>> {
  ensureAuthSystemConfigured();
  const apiKey = authSystemApiKey as string;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        apikey: apiKey,
        'X-Client-Info': 'ayala-authsystem-client/1.0',
      },
      body: JSON.stringify(body),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'No se pudo conectar con AuthSystem';
    throw new Error(message);
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(getErrorMessage(payload, `AuthSystem request failed with HTTP ${response.status}`));
  }

  if (!isPlainObject(payload) || typeof payload.success !== 'boolean') {
    throw new Error('AuthSystem returned an unexpected response');
  }

  if (!payload.success) {
    throw new Error(getErrorMessage(payload, 'AuthSystem request failed'));
  }

  return payload as unknown as AuthEnvelope<T>;
}

export function buildAuthLoginUrl(): string {
  ensureAuthSystemConfigured();

  const url = new URL('login', getBaseUrl());
  url.searchParams.set('app_id', authSystemApplicationId as string);
  url.searchParams.set('redirect_uri', authSystemRedirectUri as string);
  url.searchParams.set('callback_url', authSystemRedirectUri as string);
  url.searchParams.set('api_key', authSystemApiKey as string);

  return url.toString();
}

export function buildAuthRegisterUrl(): string {
  ensureAuthSystemConfigured();

  const url = new URL('register', getBaseUrl());
  url.searchParams.set('app_id', authSystemApplicationId as string);
  url.searchParams.set('redirect_uri', authSystemRedirectUri as string);
  url.searchParams.set('callback_url', authSystemRedirectUri as string);
  url.searchParams.set('api_key', authSystemApiKey as string);

  return url.toString();
}

export async function exchangeAuthCode(
  code: string,
  applicationId = authSystemApplicationId as string,
): Promise<AuthEnvelope<AuthExchangeData>> {
  if (!code) {
    throw new Error('Auth code is required');
  }

  return requestAuthEndpoint<AuthExchangeData>(authSystemExchangeCodeUrl as string, {
    code,
    application_id: applicationId,
  });
}

export async function verifyAuthToken(
  token: string,
  applicationId = authSystemApplicationId as string,
  apiKey = authSystemApiKey as string,
): Promise<AuthEnvelope<AuthVerifyData>> {
  if (!token) {
    throw new Error('Auth token is required');
  }

  return requestAuthEndpoint<AuthVerifyData>(buildAuthEndpointUrl('auth-verify-token'), {
    token,
    application_id: applicationId,
    api_key: apiKey,
  });
}

export function saveAuthSession(session: AuthSystemSession) {
  if (typeof window === 'undefined') return;

  localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
  localStorage.setItem(AUTH_ACCESS_TOKEN_STORAGE_KEY, session.accessToken);

  if (session.refreshToken) {
    localStorage.setItem(AUTH_REFRESH_TOKEN_STORAGE_KEY, session.refreshToken);
  } else {
    localStorage.removeItem(AUTH_REFRESH_TOKEN_STORAGE_KEY);
  }
}

export function loadStoredAuthSession(): AuthSystemSession | null {
  if (typeof window === 'undefined') return null;

  const rawSession = localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
  if (!rawSession) return null;

  try {
    const parsed = JSON.parse(rawSession) as Partial<AuthSystemSession>;

    if (!parsed || typeof parsed.accessToken !== 'string' || !parsed.accessToken) {
      return null;
    }

    return {
      valid: parsed.valid !== false,
      accessToken: parsed.accessToken,
      refreshToken: typeof parsed.refreshToken === 'string' ? parsed.refreshToken : null,
      userId: typeof parsed.userId === 'string' ? parsed.userId : null,
      email: typeof parsed.email === 'string' ? parsed.email : null,
      name: typeof parsed.name === 'string' ? parsed.name : null,
      appId: typeof parsed.appId === 'string' ? parsed.appId : null,
      appName: typeof parsed.appName === 'string' ? parsed.appName : null,
      appDomain: typeof parsed.appDomain === 'string' ? parsed.appDomain : null,
      role: typeof parsed.role === 'string' ? parsed.role : null,
      roles: Array.isArray(parsed.roles) ? parsed.roles.filter((value): value is string => typeof value === 'string') : [],
      permissions: isPlainObject(parsed.permissions) ? toPermissionsMap(parsed.permissions) : {},
      permissionsHierarchy: isPlainObject(parsed.permissionsHierarchy) ? parsed.permissionsHierarchy : {},
      environment: typeof parsed.environment === 'string' ? parsed.environment : null,
      tenantId: typeof parsed.tenantId === 'string' ? parsed.tenantId : null,
      tenantName: typeof parsed.tenantName === 'string' ? parsed.tenantName : null,
      hasAccess: parsed.hasAccess !== false,
      issuedAt: typeof parsed.issuedAt === 'number' ? parsed.issuedAt : null,
      expiresAt: typeof parsed.expiresAt === 'number' ? parsed.expiresAt : null,
      issuer: typeof parsed.issuer === 'string' ? parsed.issuer : null,
      audience: typeof parsed.audience === 'string' ? parsed.audience : null,
      raw: isPlainObject(parsed.raw) ? parsed.raw : {},
    };
  } catch {
    return null;
  }
}

export function clearAuthSession() {
  if (typeof window === 'undefined') return;

  localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  localStorage.removeItem(AUTH_ACCESS_TOKEN_STORAGE_KEY);
  localStorage.removeItem(AUTH_REFRESH_TOKEN_STORAGE_KEY);
}

export function buildAuthSessionFromAccessToken(
  accessToken: string,
  refreshToken: string | null = null,
): AuthSystemSession | null {
  const payload = decodeJwtPayload(accessToken);

  if (!payload || isJwtExpired(payload) || payload.valid === false || payload.has_access === false) {
    return null;
  }

  return normalizeAuthPayload(payload, accessToken, refreshToken);
}

export async function restoreAuthSession(): Promise<AuthSystemSession | null> {
  if (!authSystemConfigured) {
    clearAuthSession();
    return null;
  }

  const storedSession = loadStoredAuthSession();
  if (!storedSession?.accessToken) {
    clearAuthSession();
    return null;
  }

  try {
    const session = buildAuthSessionFromAccessToken(storedSession.accessToken, storedSession.refreshToken);

    if (!session) {
      clearAuthSession();
      return null;
    }

    saveAuthSession(session);
    return session;
  } catch (error) {
    console.error('AuthSystem session restore failed:', error);
    clearAuthSession();
    return null;
  }
}

export function normalizeAuthExchangeSession(
  exchangeResponse: AuthExchangeData,
  verifyResponse: AuthVerifyData,
): AuthSystemSession {
  const accessToken = exchangeResponse.access_token || '';
  const refreshToken = exchangeResponse.refresh_token || null;
  return buildAuthSessionFromAccessToken(accessToken, refreshToken) || normalizeAuthPayload(verifyResponse, accessToken, refreshToken);
}
