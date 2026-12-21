/**
 * Erros de sessão que significam "sem sessão válida" (cookie antigo, token
 * expirado/revogado), não uma falha do servidor.
 */
const DEAD_SESSION_CODES = new Set([
  'refresh_token_not_found',
  'refresh_token_already_used',
  'session_expired',
  'invalid_refresh_token',
  'invalid_grant',
  'bad_jwt',
  'user_not_found',
]);

export function isDeadSessionError(error: {
  name?: string;
  status?: number;
  code?: string;
  message?: string;
} | null | undefined): boolean {
  if (!error) return false;
  if (error.name === 'AuthSessionMissingError') return true;
  if (error.status === 401) return true;
  if (error.code && DEAD_SESSION_CODES.has(error.code)) return true;
  // Inclui "Refresh token is not valid" (code validation_failed).
  return /refresh token|jwt expired/i.test(error.message || '');
}
