-- Admin account suspension. A suspended account cannot sign in by any method and
-- existing sessions are revoked when the suspension is applied.
ALTER TABLE "users" ADD COLUMN "suspendedAt" TIMESTAMP(3);
ALTER TABLE "users" ADD COLUMN "suspendedReason" TEXT;
ALTER TABLE "users" ADD COLUMN "suspendedById" TEXT;
