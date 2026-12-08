const ALLOWED_CORS_ORIGIN_PATTERNS: RegExp[] = [
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i,
  /^https?:\/\/192\.168\.\d{1,3}\.\d{1,3}(:\d+)?$/i,
  /^https?:\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d+)?$/i,
  /^https:\/\/cios-vert\.vercel\.app$/i,
  /^(capacitor|ionic):\/\/localhost$/i,
  /^vscode-webview:\/\/[a-z0-9._-]+$/i,
];

export const CORS_METHODS = 'GET, POST, PUT, PATCH, DELETE, OPTIONS';
export const CORS_HEADERS = 'Content-Type, Authorization, X-Requested-With';

/** Return true if the request Origin header matches a trusted local, LAN, app, or production origin. */
export function isAllowedCorsOrigin(origin: string | null | undefined): boolean {
  if (!origin) return false;
  const trimmed = origin.trim();
  return ALLOWED_CORS_ORIGIN_PATTERNS.some((pattern) => pattern.test(trimmed));
}

/** Build CORS headers for an API response, only echoing Access-Control-Allow-Origin for trusted origins. */
export function buildCorsHeaders(origin: string | null | undefined): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': CORS_METHODS,
    'Access-Control-Allow-Headers': CORS_HEADERS,
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (origin && isAllowedCorsOrigin(origin)) {
    headers['Access-Control-Allow-Origin'] = origin.trim();
  }
  return headers;
}
