import { createHmac } from "node:crypto";
import { compare } from "bcryptjs";
import { CredentialsSignin } from "@auth/core/errors";
import { z } from "zod";
import { db } from "@/lib/db";
import { getIp, rateLimit } from "@/lib/rate-limit";
import { getSafeErrorSummary } from "@/lib/safe-error";
import {
  createOperationalLogContext,
  hashOperationalIdentifier,
  logOperationalEvent,
} from "@/lib/operational-logger";
import {
  LOGIN_ACCOUNT_LIMIT,
  LOGIN_EMAIL_GLOBAL_LIMIT,
  LOGIN_IP_LIMIT,
  LOGIN_WINDOW_MS,
  loginIpLimitKey,
} from "@/lib/auth/login-limits";
import { normalizeLoginEmail } from "@/lib/auth/email-otp";

export const credentialLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const DUMMY_PASSWORD_HASH = "$2b$12$1zuzVPtuwVgN9sQCw07Tv.yJCX4zFh4TL33DWTI0Ux7ZktYLulnQ6";

/**
 * Extends CredentialsSignin so Auth.js forwards `code` to the client
 * (signIn(..., { redirect: false }) resolves with `code: "rate_limited"`).
 * A plain Error is collapsed into a generic failure, which made throttled users
 * see "Email or password is incorrect".
 */
export class CredentialLoginRateLimitError extends CredentialsSignin {
  code = "rate_limited";

  constructor() {
    super("Too many login attempts. Please wait a few minutes and try again.");
    this.name = "CredentialLoginRateLimitError";
  }
}

function hashLoginAccount(email: string, clientIp: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("Authentication service unavailable.");

  return createHmac("sha256", secret)
    .update(`${email.trim().toLowerCase()}\0${clientIp}`)
    .digest("hex");
}

function hashLoginEmail(email: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("Authentication service unavailable.");

  return createHmac("sha256", secret)
    .update(`login-email\0${email.trim().toLowerCase()}`)
    .digest("hex");
}

function getLogIdentifiers(clientIp: string, email?: string) {
  const principalHash = email
    ? hashOperationalIdentifier(`login:${email.trim().toLowerCase()}`)
    : null;
  const ipHash = hashOperationalIdentifier(`ip:${clientIp}`);
  return {
    ...(principalHash ? { principal_hash: principalHash } : {}),
    ...(ipHash ? { ip_hash: ipHash } : {}),
  };
}

/** Consume the source-IP bucket shared by credential sign-in attempts. */
export async function checkCredentialLoginIpLimit(
  request: Request,
  email?: string,
): Promise<boolean> {
  const clientIp = getIp(request);
  const result = await rateLimit(loginIpLimitKey(clientIp), {
    limit: LOGIN_IP_LIMIT,
    windowMs: LOGIN_WINDOW_MS,
    failClosed: true,
  });

  if (!result.ok) {
    logOperationalEvent("warn", "auth.login.throttled", {
      limit_scope: "ip",
      ...getLogIdentifiers(clientIp, email),
    }, createOperationalLogContext(request));
  }

  return result.ok;
}

/** Consume a separate, pseudonymous account bucket for every sign-in attempt. */
export async function checkCredentialLoginAccountLimit(
  email: string,
  request: Request,
): Promise<boolean> {
  const result = await rateLimit(`login-account:${hashLoginAccount(email, getIp(request))}`, {
    limit: LOGIN_ACCOUNT_LIMIT,
    windowMs: LOGIN_WINDOW_MS,
    failClosed: true,
  });

  if (!result.ok) {
    logOperationalEvent("warn", "auth.login.throttled", {
      limit_scope: "account",
      ...getLogIdentifiers(getIp(request), email),
    }, createOperationalLogContext(request));
  }

  return result.ok;
}

/** Consume a pseudonymous per-email bucket shared by every source IP. */
export async function checkCredentialLoginEmailLimit(
  email: string,
  request: Request,
): Promise<boolean> {
  const result = await rateLimit(`login-email:${hashLoginEmail(email)}`, {
    limit: LOGIN_EMAIL_GLOBAL_LIMIT,
    windowMs: LOGIN_WINDOW_MS,
    failClosed: true,
  });

  if (!result.ok) {
    logOperationalEvent("warn", "auth.login.throttled", {
      limit_scope: "email",
      ...getLogIdentifiers(getIp(request), email),
    }, createOperationalLogContext(request));
  }

  return result.ok;
}

export async function authorizeCredentials(
  credentials: Partial<Record<string, unknown>>,
  request: Request,
) {
  const parsed = credentialLoginSchema.safeParse(credentials);
  if (!parsed.success) return null;

  const { email, password } = parsed.data;
  if (!(await checkCredentialLoginIpLimit(request, email))) {
    throw new CredentialLoginRateLimitError();
  }
  if (!(await checkCredentialLoginAccountLimit(email, request))) {
    throw new CredentialLoginRateLimitError();
  }
  if (!(await checkCredentialLoginEmailLimit(email, request))) {
    throw new CredentialLoginRateLimitError();
  }

  const clientIp = getIp(request);
  const logContext = createOperationalLogContext(request);
  const logIdentifiers = getLogIdentifiers(clientIp, email);

  try {
    // Addresses are stored in lower case by sign-up and email-code sign-in.
    const user = await db.user.findUnique({ where: { email: normalizeLoginEmail(email) } });
    const valid = await compare(password, user?.password ?? DUMMY_PASSWORD_HASH);
    // A password is only honoured once the address behind it has been proven.
    if (!user?.password || !user.emailVerified || user.deletionRequestedAt || user.suspendedAt || !valid) {
      logOperationalEvent("warn", "auth.login.rejected", {
        reason: "invalid_credentials",
        ...logIdentifiers,
      }, logContext);
      return null;
    }

    logOperationalEvent("info", "auth.login.succeeded", {
      role: user.role,
      ...logIdentifiers,
    }, logContext);

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      image: user.avatar,
      role: user.role,
      emailVerified: user.emailVerified,
      tokenVersion: user.tokenVersion,
    };
  } catch (error) {
    const summary = getSafeErrorSummary(error);
    logOperationalEvent("error", "auth.login.processing_failed", {
      error_name: summary.name,
      ...(summary.code ? { error_code: summary.code } : {}),
      ...(summary.status ? { error_status: summary.status } : {}),
      ...logIdentifiers,
    }, logContext);
    throw new Error("Authentication service unavailable. Try again shortly.");
  }
}
