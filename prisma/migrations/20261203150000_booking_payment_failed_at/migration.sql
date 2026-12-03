-- Record when a booking's payment last failed. The cancel-abandoned-payments job uses it to give
-- a student the full unpaid-hold window to retry after a failure, then release the seat. Before
-- this column the job ignored failed payments, so their seat holds were never released.

ALTER TABLE "bookings" ADD COLUMN "paymentFailedAt" TIMESTAMP(3);

-- Existing failed bookings: the last update is the closest record of when they failed.
UPDATE "bookings"
SET "paymentFailedAt" = "updatedAt"
WHERE "paymentStatus" = 'FAILED' AND "status" = 'PENDING';
