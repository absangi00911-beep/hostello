-- Admin permission tiers. Existing admins keep full access: they become SUPER_ADMIN here, so
-- deploying this changes nothing for them. An ADMIN created later without a tier has no admin
-- permissions until a Super admin assigns one.
CREATE TYPE "AdminRole" AS ENUM ('MODERATOR', 'FINANCE', 'SUPER_ADMIN');

ALTER TABLE "users" ADD COLUMN "adminRole" "AdminRole";

UPDATE "users" SET "adminRole" = 'SUPER_ADMIN' WHERE "role" = 'ADMIN';
