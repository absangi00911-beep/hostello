import { getSafeErrorSummary } from "@/lib/safe-error";
import { runAfterResponse } from "@/lib/background";
// Path: src/app/api/auth/signup/route.ts
import { type NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { z } from "zod";
import { BCRYPT_COST } from "@/lib/password-hash";
import { db } from "@/lib/db";
import { signupSchema } from "@/lib/validations";
import { sendEmail } from "@/lib/email";
import { welcomeEmail } from "@/lib/email-templates/welcome";
import { rateLimit, getIp } from "@/lib/rate-limit";
import { hashOneTimeToken } from "@/lib/one-time-token";
import { emailLoginGrantIdentifier, normalizeLoginEmail } from "@/lib/auth/email-otp";
import { readBoundedJson } from "@/lib/bounded-json";

// The grant from /api/auth/email-otp/verify: the requester entered a code that
// was sent to the address.
const proofSchema = z.object({ grant: z.string().regex(/^[a-f0-9]{64}$/i) });

const PROOF_REQUIRED = {
  error: "Your email code has expired. Request a new one.",
  code: "email_proof_required",
};
const ACCOUNT_EXISTS = {
  error: "An account with this email already exists. Log in instead.",
  code: "account_exists",
};

/**
 * POST /api/auth/signup
 *
 * Creates a password account, and only for someone who has proven the address.
 * Nothing is stored for an address before that, so nobody can register an email
 * that is not theirs and wait for its owner to arrive.
 */
export async function POST(req: NextRequest) {
  // 5 signups per IP per hour
  const rl = await rateLimit(`signup:${getIp(req)}`, { limit: 5, windowMs: 60 * 60 * 1000, failClosed: true });
  if (!rl.ok) {
    return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
  }

  try {
    const body = await readBoundedJson(req, 8_192);
    if (!body.ok) {
      return NextResponse.json({ error: body.error }, { status: body.status });
    }
    const parsed = signupSchema.safeParse(body.data);

    if (!parsed.success) {
      console.error("[signup] Validation failed:", getSafeErrorSummary(parsed.error));
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const proof = proofSchema.safeParse(body.data);
    if (!proof.success) {
      return NextResponse.json(PROOF_REQUIRED, { status: 400 });
    }

    const { name, password, phone, role } = parsed.data;
    const email = normalizeLoginEmail(parsed.data.email);
    const hashed = await hash(password, BCRYPT_COST);
    const now = new Date();

    const outcome = await db.$transaction(async (tx) => {
      // Claiming the grant first makes it single-use.
      const claimed = await tx.verificationToken.deleteMany({
        where: {
          identifier: emailLoginGrantIdentifier(email),
          token: hashOneTimeToken(proof.data.grant),
          expires: { gt: now },
        },
      });
      if (claimed.count !== 1) return { status: "proof-required" } as const;

      // Only someone who receives mail at this address gets this far, so saying
      // that an account exists tells a stranger nothing.
      const existing = await tx.user.findUnique({ where: { email }, select: { id: true } });
      if (existing) return { status: "exists" } as const;

      const user = await tx.user.create({
        data: { name, email, password: hashed, phone: phone || null, role, emailVerified: now },
        select: { name: true, email: true, role: true },
      });
      return { status: "created", user } as const;
    });

    if (outcome.status === "proof-required") {
      return NextResponse.json(PROOF_REQUIRED, { status: 400 });
    }
    if (outcome.status === "exists") {
      return NextResponse.json(ACCOUNT_EXISTS, { status: 409 });
    }

    const { user } = outcome;
    const welcome = welcomeEmail({ name: user.name, role: user.role as "STUDENT" | "OWNER" });
    // Sent after the response so it is not cut off.
    void runAfterResponse("email.welcome", () => sendEmail({ to: user.email, ...welcome }));

    return NextResponse.json({ message: "Account created successfully." }, { status: 201 });
  } catch (err) {
    // Two proven requests for one address raced and the other one created it.
    if ((err as { code?: unknown } | null)?.code === "P2002") {
      return NextResponse.json(ACCOUNT_EXISTS, { status: 409 });
    }
    console.error("[POST /api/auth/signup]", getSafeErrorSummary(err));
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
