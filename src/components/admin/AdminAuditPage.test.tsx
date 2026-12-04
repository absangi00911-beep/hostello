import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AdminAuditContent, type AdminAuditContentProps } from "./AdminAuditPage";
import { adminAuditActionLabel, parseAdminAuditPage, type AdminAuditEntry } from "./adminAudit";

const entry: AdminAuditEntry = {
  id: "e1", action: "user.suspend", actorName: "Sara", targetType: "user", targetId: "u1",
  detail: "Fake listings", createdAt: "2026-12-03T10:00:00.000Z",
};
const base: AdminAuditContentProps = {
  group: "ALL", entries: [entry, { ...entry, id: "e2", actorName: null, detail: null }], total: 2,
  hasMore: false, isLoading: false, isLoadingMore: false, loadError: null, moreError: null,
  onGroupChange: vi.fn(), onRetry: vi.fn(), onLoadMore: vi.fn(),
};
const render = (o: Partial<AdminAuditContentProps> = {}) =>
  renderToStaticMarkup(<AdminAuditContent {...base} {...o} />);

describe("AdminAuditContent", () => {
  it("shows what happened, who did it and why", () => {
    const markup = render();
    expect(markup).toContain("Suspended an account");
    expect(markup).toContain("Sara");
    expect(markup).toContain("Fake listings");
  });

  it("labels deleted admins instead of hiding the row", () => {
    expect(render()).toContain("A former admin");
  });

  it("shows loading, error and empty states", () => {
    expect(render({ isLoading: true, entries: [] })).toContain("Loading audit log...");
    expect(render({ loadError: "Forbidden", entries: [] })).toContain("Try again");
    expect(render({ entries: [], total: 0 })).toContain("Nothing recorded yet.");
  });
});

describe("audit parsing", () => {
  it("falls back to the raw action for unknown codes", () => {
    expect(adminAuditActionLabel("future.thing")).toBe("future.thing");
  });
  it("rejects malformed rows", () => {
    expect(parseAdminAuditPage({ data: [{ id: 1 }], total: 1, page: 1, hasMore: false })).toBeNull();
    expect(parseAdminAuditPage({ data: [entry], total: 1, page: 1, hasMore: false })?.data).toHaveLength(1);
  });
});
