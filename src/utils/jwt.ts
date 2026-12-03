interface JwtPayload {
  rol?: string;
  role?: string;
  [key: string]: unknown;
}

export function getUserRoleFromToken(token: string | null): string | null {
  if (!token) return null;

  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    // Decodificación Base64URL segura para UTF-8
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const jsonPayload = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join('')
    );

    const payload = JSON.parse(jsonPayload) as JwtPayload;
    const rawRole = payload.rol ?? payload.role;

    return typeof rawRole === 'string' ? rawRole.toUpperCase() : null;
  } catch {
    return null;
  }
}