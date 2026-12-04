-- Append-only record of admin actions that have no audit table of their own.
CREATE TABLE "admin_audit_events" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT,
    "detail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_audit_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "admin_audit_events_createdAt_idx" ON "admin_audit_events"("createdAt");
CREATE INDEX "admin_audit_events_action_createdAt_idx" ON "admin_audit_events"("action", "createdAt");
CREATE INDEX "admin_audit_events_actorId_createdAt_idx" ON "admin_audit_events"("actorId", "createdAt");
CREATE INDEX "admin_audit_events_targetType_targetId_idx" ON "admin_audit_events"("targetType", "targetId");
