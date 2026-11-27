import { createHmac, timingSafeEqual } from 'node:crypto';
import type { MiddlewareHandler } from 'hono';

export interface AuthTokenPayload {
  sub: string;
  tenantId: string;
  authorizedTenants?: string[];
  exp?: number;
}

export interface VerifiedAuthContext {
  sub: string;
  tenantId: string;
  authorizedTenants: string[];
  exp: number;
}

export class AuthSecretMissingError extends Error {
  constructor() {
    super('AUTH_SECRET deve estar configurada em produção.');
    this.name = 'AuthSecretMissingError';
  }
}

export class AuthSecretInvalidError extends Error {
  constructor(reason: string) {
    super(`AUTH_SECRET inválida para produção: ${reason}`);
    this.name = 'AuthSecretInvalidError';
  }
}

const DEV_FALLBACK_SECRET = 'dev-insecure-auth-secret-do-not-use-in-prod';
const PLACEHOLDER_SECRET = 'change-me-to-a-secure-random-secret-min-32-chars';
const MIN_PRODUCTION_SECRET_LENGTH = 32;
const DEFAULT_TTL_SECONDS = 3600;

function resolveAuthSecret(explicitSecret?: string): string {
  const configured = explicitSecret?.trim() || process.env.AUTH_SECRET?.trim();
  const isProduction = process.env.NODE_ENV === 'production';

  if (configured) {
    if (isProduction) {
      if (configured === PLACEHOLDER_SECRET) {
        throw new AuthSecretInvalidError('não utilize o valor placeholder de .env.example');
      }
      if (configured.length < MIN_PRODUCTION_SECRET_LENGTH) {
        throw new AuthSecretInvalidError(
          `deve possuir ao menos ${MIN_PRODUCTION_SECRET_LENGTH} caracteres`,
        );
      }
    }
    return configured;
  }

  if (isProduction) {
    throw new AuthSecretMissingError();
  }

  return DEV_FALLBACK_SECRET;
}

function signPayload(encodedPayload: string, secret: string): string {
  return createHmac('sha256', secret).update(encodedPayload).digest('base64url');
}

export function createAuthToken(payload: AuthTokenPayload, explicitSecret?: string): string {
  const secret = resolveAuthSecret(explicitSecret);
  const nowSeconds = Math.floor(Date.now() / 1000);
  const normalizedPayload: VerifiedAuthContext = {
    sub: payload.sub,
    tenantId: payload.tenantId,
    authorizedTenants:
      payload.authorizedTenants && payload.authorizedTenants.length > 0
        ? payload.authorizedTenants
        : [payload.tenantId],
    exp: payload.exp ?? nowSeconds + DEFAULT_TTL_SECONDS,
  };

  const encodedPayload = Buffer.from(JSON.stringify(normalizedPayload), 'utf8').toString(
    'base64url',
  );
  const signature = signPayload(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

export function verifyAuthToken(
  token: string,
  explicitSecret?: string,
): VerifiedAuthContext | null {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }

  const [encodedPayload, providedSignature] = parts;
  if (!encodedPayload || !providedSignature) {
    return null;
  }

  const secret = resolveAuthSecret(explicitSecret);
  const expectedSignature = signPayload(encodedPayload, secret);

  const providedBuf = Buffer.from(providedSignature, 'utf8');
  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  if (providedBuf.length !== expectedBuf.length || !timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as Partial<VerifiedAuthContext>;

    if (
      typeof decoded.sub !== 'string' ||
      decoded.sub.trim().length === 0 ||
      typeof decoded.tenantId !== 'string' ||
      decoded.tenantId.trim().length === 0 ||
      typeof decoded.exp !== 'number'
    ) {
      return null;
    }

    const nowSeconds = Math.floor(Date.now() / 1000);
    if (decoded.exp <= nowSeconds) {
      return null;
    }

    const authorizedTenants = Array.isArray(decoded.authorizedTenants)
      ? decoded.authorizedTenants.filter(
          (value): value is string => typeof value === 'string' && value.trim().length > 0,
        )
      : [decoded.tenantId];

    return {
      sub: decoded.sub,
      tenantId: decoded.tenantId,
      authorizedTenants: authorizedTenants.length > 0 ? authorizedTenants : [decoded.tenantId],
      exp: decoded.exp,
    };
  } catch {
    return null;
  }
}

export type TenantAuthEnv = {
  Variables: {
    tenantId: string;
    userId: string;
  };
};

/**
 * Middleware de autenticação que deriva `tenantId` e `userId` exclusivamente
 * do token Bearer assinado, bloqueando tentativas de spoofing via `x-tenant-id`.
 */
export function requireTenantAuth(
  options: { secret?: string } = {},
): MiddlewareHandler<TenantAuthEnv> {
  return async (c, next) => {
    const authHeader = c.req.header('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return c.json({ error: 'Token Bearer de autenticação é obrigatório' }, 401);
    }

    const token = authHeader.slice('Bearer '.length).trim();
    const verified = verifyAuthToken(token, options.secret);
    if (!verified) {
      return c.json({ error: 'Token de autenticação inválido ou expirado' }, 401);
    }

    const requestedTenantHeader = c.req.header('x-tenant-id')?.trim();
    if (requestedTenantHeader && !verified.authorizedTenants.includes(requestedTenantHeader)) {
      return c.json({ error: 'Acesso negado: tentativa de troca não autorizada de tenant' }, 403);
    }

    const activeTenantId = requestedTenantHeader || verified.tenantId;
    c.set('tenantId', activeTenantId);
    c.set('userId', verified.sub);
    await next();
  };
}
