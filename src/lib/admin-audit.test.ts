import { beforeEach, describe, expect, it, vi } from "vitest";

const create = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ db: { adminAuditEvent: { create } } }));

import { recordAdminAudit } from "./admin-audit";

describe("recordAdminAudit", () => {
  beforeEach(() => {
    create.mockReset();
  });

  it("writes one row and trims the detail", async () => {
    create.mockResolvedValue({});
    await recordAdminAudit({
      actorId: "a1", action: "user.suspend", targetType: "user", targetId: "u1", detail: "x".repeat(900),
    });
    const data = create.mock.calls[0][0].data;
    expect(data).toMatchObject({ actorId: "a1", action: "user.suspend", targetType: "user", targetId: "u1" });
    expect(data.detail).toHaveLength(500);
  });

  it("never throws when the write fails", async () => {
    const failure = new Error("db down");
    create.mockImplementation(async () => {
      throw failure;
    });
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await recordAdminAudit({ actorId: "a1", action: "search.sync_all", targetType: "search_index" });
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});
