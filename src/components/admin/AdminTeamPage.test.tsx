import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AdminTeamContent, type AdminTeamContentProps } from "./AdminTeamPage";
import { parseAdminTeam, type AdminTeamMember } from "./adminTeam";

const members: AdminTeamMember[] = [
  { id: "a1", name: "Ali", email: "ali@example.test", adminRole: "SUPER_ADMIN", createdAt: "2026-10-01T00:00:00Z", isYou: true },
  { id: "a2", name: "Sara", email: "sara@example.test", adminRole: "FINANCE", createdAt: "2026-11-01T00:00:00Z", isYou: false },
  { id: "a3", name: "Omar", email: "omar@example.test", adminRole: null, createdAt: "2026-11-02T00:00:00Z", isYou: false },
];
const base: AdminTeamContentProps = { members, isLoading: false, loadError: null, onRetry: vi.fn(), onChange: vi.fn(async () => null) };
const render = (o: Partial<AdminTeamContentProps> = {}) => renderToStaticMarkup(<AdminTeamContent {...base} {...o} />);

describe("AdminTeamContent", () => {
  it("explains each tier, including why verification sits with Moderators", () => {
    const markup = render();
    expect(markup).toContain("Moderator");
    expect(markup).toContain("Finance");
    expect(markup).toContain("Super admin");
    expect(markup).toContain("cannot be decided without opening");
  });

  it("shows every admin with their tier, and flags a missing one", () => {
    const markup = render();
    expect(markup).toContain("Sara");
    expect(markup).toContain("No tier");
    expect(markup).toContain("No tier assigned");
  });

  it("does not offer the signed-in admin a way to change their own tier", () => {
    const markup = render();
    expect(markup).toContain("You cannot change your own tier.");
    expect(markup).not.toContain("Tier for Ali");
    expect(markup).toContain("Tier for Sara");
  });

  it("shows loading, error and empty states", () => {
    expect(render({ isLoading: true, members: null })).toContain("Loading admin team...");
    expect(render({ loadError: "Forbidden", members: null })).toContain("Try again");
    expect(render({ members: [] })).toContain("No admin accounts.");
  });
});

describe("parseAdminTeam", () => {
  it("treats an unknown tier as none and rejects malformed rows", () => {
    expect(parseAdminTeam({ data: [{ ...members[0], adminRole: "ROOT" }] })?.[0].adminRole).toBeNull();
    expect(parseAdminTeam({ data: [{ id: 1 }] })).toBeNull();
    expect(parseAdminTeam({ data: members })).toHaveLength(3);
  });
});
