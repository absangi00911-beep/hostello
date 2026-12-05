# HostelLo — Prisma Migration Discipline

## The rule

**Never use `prisma db push` on `main`, `dev`, or any shared branch.**

`db push` applies schema changes directly to the database without writing a migration file.
Deployments run `prisma migrate deploy`, which reads only from `prisma/migrations/`. Any change
made with `db push` is invisible to `migrate deploy` and will cause a schema mismatch — silently,
or with a build failure that is hard to diagnose.

This rule also applies to your local Neon dev branch if it is shared with other engineers.
Use a personal Neon branch for experimentation; run `migrate:new` before merging.

---

## How to create a new migration (the only approved method)

```bash
npm run migrate:new
```

This runs `prisma migrate dev`, which:

1. Detects the diff between `schema.prisma` and the current database state
2. Generates a timestamped SQL file under `prisma/migrations/<timestamp>_<name>/migration.sql`
3. Applies the migration to your local/dev database immediately
4. Regenerates the Prisma client types

Prisma will prompt you for a migration name. Use `snake_case` and describe what changed,
for example: `add_device_token`, `add_review_helpful_votes`, `nullable_room_description`.

**The generated `migration.sql` file must be committed alongside `schema.prisma`.** The
pre-commit hook in this repo will block your commit if you stage `schema.prisma` without a
corresponding new file in `prisma/migrations/`.

---

## Production migration deployment

The production GitHub Actions workflow runs `npm run db:migrate:deploy` after its quality gates,
build, and pre-migration snapshot step. The migration command receives
`HOSTELLO_PRODUCTION_DATABASE_URL` from GitHub Actions secrets. `vercel pull` supplies the Vercel
production build environment; it does not supply the database URL used by the migration step.
Whether the Neon snapshot step is a hard gate depends on the external GitHub Actions variable
`NEON_SNAPSHOT_REQUIRED` being exactly `true`. See [the CI/CD guide](../docs/CI-CD-GUIDE.md) for
the release sequence and settings that must be verified by an owner.

Preview builds never apply migrations. To migrate Preview, manually dispatch
`.github/workflows/migrate-preview.yml` from the `preview` branch. The workflow compares the
injected Preview database host and name with the configured `preview-migrations` GitHub Environment
variables and refuses to run if they do not match or match the configured Production identity.
`prisma migrate deploy` applies pending migrations in `prisma/migrations/`; it does **not**
generate new migrations. In production, run it through the protected workflow rather than an
operator shell so the approved database target and release gates are used.

The migration command is declared in `package.json` as `db:migrate:deploy`. Vercel's build command
remains `npm run build`, which performs Prisma Client generation and the Next.js artifact build.

---

## If a migration fails in production

1. **Do not push a fix with `db push`** — that bypasses the migration history and makes the
   situation worse.

2. Check the production GitHub Actions migration step for Prisma errors and the Vercel build logs
   for application build failures. Common migration causes:
   - The migration SQL references a column or table that does not exist yet (bad ordering)
   - A `NOT NULL` column was added without a `DEFAULT` and existing rows cannot be backfilled
   - A unique constraint conflicts with existing data

3. **If evidence confirms the migration did not change the database:** correct the migration
   locally or create a corrective migration with `npm run migrate:new`, then review and redeploy
   through the normal workflow. Never edit a migration that has already been applied.

4. **If the migration was partially applied or the state is unknown:** stop. Do not update
   `_prisma_migrations` directly and do not retry until the incident owner and a qualified
   database operator have inspected the target and approved a recovery plan. See the
   [operations runbook](../docs/OPERATIONS-RUNBOOK.md).

5. **Never delete or rename a migration file that has already been applied to production.**
   Prisma tracks applied migrations by filename checksum. Deleting or renaming one breaks
   `migrate deploy` for every environment that has not yet applied it.

---

## Existing migrations (do not touch)

**Last audited:** November 6, 2026. The repository currently has 36 migration
folders under `prisma/migrations/`. Keep this ledger in sync whenever a new
migration is committed.

| Timestamp | Name |
|---|---|
| 20260101000000 | init |
| 20260115000000 | currency_int |
| 20260201000000 | add_notifications |
| 20260215000000 | add_phone_verification |
| 20260301000000 | add_last_known_price |
| 20260426075853 | add_conversation_participants_table |
| 20260510065319 | add_device_token |
| 20260517000000 | add_cron_logs |
| 20260517120000 | add_price_alert_unsubscribe_token |
| 20260521113857 | add_email_notifications_to_user |
| 20260523145851 | add_blocked_dates |
| 20260524023823 | add_price_alert_notification_type |
| 20260524030942 | add_student_verification |
| 20260524031336 | add_owner_subscriptions |
| 20260524182830 | add_roommate_finder |
| 20260702072546 | add_payouts_and_refund_tracking |
| 20260705034152 | add_booking_refunded_notification_type |
| 20260814000000 | add_verification_moderator_tracking |
| 20260815000000 | add_review_would_recommend |
| 20260822095900 | add_safety_score |
| 20260914111135 | add_student_verification_notification_types |
| 20261008082955 | payment_reconciliation_ledger |
| 20261009120000 | cancellation_policy_and_hostel_review |
| 20261009123000 | audited_payout_cancellation |
| 20261009130000 | payout_destination_snapshot |
| 20261009133000 | payout_audit_ledger |
| 20261009140000 | safepay_webhook_operator_retries |
| 20261009150000 | resumable_account_deletion |
| 20261016114500 | remove_mobile_device_tokens |
| 20261017151800 | add_room_facilities |
| 20261026000000 | add_host_response_summaries |
| 20261102000000 | backfill_hostel_cancellation_policy |
| 20261105000000 | add_seat_holds |
| 20261105100000 | add_late_payment_resolution |
| 20261105210000 | add_availability_alerts |
| 20261109160000 | launch_defaults_reliability |

Applied-production status must be confirmed per environment before release.
Once a migration has been applied to any shared or production database, its SQL
must never be edited; create a corrective migration instead.

The seat-hold migration adds date-bounded inventory and refuses to backfill
until active legacy bookings pass its mapping and capacity preflight. The late
payment migration adds immutable resolution evidence and refund-sweep
indexing. The availability-alert migration adds date-aware alert state and
transition notification identifiers. The launch-defaults migration adds an
independent payout approval actor/time and append-only event, a separate Pro
renewal tracker, and a reference-only payment confirmation outbox. The outbox
stores no recipient email or rendered/provider payload: successful rows expire
after 24 hours; terminal failed rows expire 30 days after the final failed
attempt. The new migration is authored only and has not been applied locally,
to shared databases, or to production. None of these entries implies that a
migration was applied to a particular database; verify each target separately
before release.

The user-suspension migration adds nullable `suspendedAt`, `suspendedReason` and
`suspendedById` columns to `users`. The admin-audit migration adds the
append-only `admin_audit_events` table. Both are authored only and have not
been applied locally, to shared databases, or to production; verify each target
separately before release.

The admin-roles migration creates the `AdminRole` enum and adds the nullable
`users.adminRole` column, then sets every existing `ADMIN` user to
`SUPER_ADMIN` so deploying it changes nobody's access. It is authored only and
has not been applied locally, to shared databases, or to production. An `ADMIN`
created afterwards without a tier has no admin permissions until a Super admin
assigns one; the seed script and the admin end-to-end fixtures set `SUPER_ADMIN`.

The password-requires-verified-email migration changes data: accounts that hold
a password but never verified their email lose the password, linked logins,
sessions, phone number and payout details, and mixed-case email addresses are
lowercased where that cannot collide. It also adds a CHECK constraint on
`users`. It is authored only and has not been applied to shared databases or to
production; verify each target separately before release.
Merging to `main` applies it to production through the deploy workflow. It is
not compatible with the previous code: the old sign-up is refused by the new
constraint from the migration step until the new version is live, and stays
refused if that deploy fails. This release assumes there are no real users yet.
