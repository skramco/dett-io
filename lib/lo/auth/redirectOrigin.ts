function allowedHost(host: string): boolean {
  const value = host.toLowerCase();
  return (
    value === 'dett.io' ||
    value === 'www.dett.io' ||
    value.endsWith('.netlify.app') ||
    value.startsWith('localhost:') ||
    value.startsWith('127.0.0.1:')
  );
}

/**
 * Origin for the auth callback redirect.
 * Forwarded hosts are accepted only for production, Netlify previews, and local dev.
 */
export function loAuthRedirectOrigin(request: Request): string {
  const url = new URL(request.url);
  if (allowedHost(url.host)) return url.origin;
  const forwarded = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim().toLowerCase() ?? '';
  const proto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase() ?? 'https';
  if (forwarded && allowedHost(forwarded) && (proto === 'https' || proto === 'http')) {
    return `${proto}://${forwarded}`;
  }
  return 'https://dett.io';
}
