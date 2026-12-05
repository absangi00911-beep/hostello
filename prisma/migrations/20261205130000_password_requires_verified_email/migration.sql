-- Sign-up now proves the email address before an account exists, so a password
-- always belongs to a proven address.

-- The rule is declared first, without checking existing rows yet. The previous
-- version is still serving while this runs, and from here on it cannot add a row
-- that would make the check at the end fail.
ALTER TABLE "users"
ADD CONSTRAINT "users_password_requires_verified_email"
CHECK ("password" IS NULL OR "emailVerified" IS NOT NULL) NOT VALID;

-- Accounts left over from the old sign-up never proved theirs, so anyone may
-- have registered them. Their password, linked logins, sessions, phone number
-- and payout details are removed. Whoever receives mail at the address gets back
-- in with an email code or "Forgot password".
DELETE FROM "accounts"
WHERE "userId" IN (
  SELECT "id" FROM "users" WHERE "password" IS NOT NULL AND "emailVerified" IS NULL
);

UPDATE "users"
SET "password" = NULL,
    "tokenVersion" = "tokenVersion" + 1,
    "phone" = NULL,
    "phoneVerified" = NULL,
    "bankAccountTitle" = NULL,
    "bankAccountNumber" = NULL,
    "bankName" = NULL
WHERE "password" IS NOT NULL AND "emailVerified" IS NULL;

-- Sign-up and sign-in compare addresses in lower case. An address that would
-- collide with another account is left unchanged for a person to resolve.
UPDATE "users" AS u
SET "email" = lower(u."email")
WHERE u."email" <> lower(u."email")
  AND NOT EXISTS (
    SELECT 1 FROM "users" AS other
    WHERE other."id" <> u."id" AND lower(other."email") = lower(u."email")
  );

ALTER TABLE "users" VALIDATE CONSTRAINT "users_password_requires_verified_email";
