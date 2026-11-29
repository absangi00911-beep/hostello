import { describe, expect, it, vi } from "vitest";
import { requestFavoriteChange } from "./hostel-favorite";

function respond(status: number, body: unknown): typeof fetch {
  return vi.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  })) as unknown as typeof fetch;
}

describe("requestFavoriteChange", () => {
  it("saves with POST and unsaves with DELETE, encoding the slug", async () => {
    const fetchMock = respond(200, { saved: true });
    await requestFavoriteChange("green view/lahore", false, fetchMock);
    await requestFavoriteChange("green view/lahore", true, fetchMock);

    const calls = (fetchMock as unknown as ReturnType<typeof vi.fn>).mock.calls;
    expect(calls[0][0]).toBe("/api/hostels/green%20view%2Flahore/favorite");
    expect(calls[0][1]).toEqual({ method: "POST" });
    expect(calls[1][1]).toEqual({ method: "DELETE" });
  });

  it("reports the state the server returned, not the one that was requested", async () => {
    expect(await requestFavoriteChange("h", false, respond(200, { saved: false }))).toEqual({
      ok: true,
      saved: false,
      message: "Hostel removed from saved.",
    });
    expect(await requestFavoriteChange("h", true, respond(200, { saved: true }))).toMatchObject({
      ok: true,
      saved: true,
      message: "Hostel saved.",
    });
  });

  it("asks the person to sign in on 401", async () => {
    expect(await requestFavoriteChange("h", false, respond(401, { error: "x" }))).toEqual({
      ok: false,
      kind: "unauthorized",
      message: "Sign in to save this hostel.",
    });
  });

  it("uses the server's error text when it gives one, otherwise a generic message", async () => {
    expect(await requestFavoriteChange("h", false, respond(403, { error: "Owners cannot save." }))).toMatchObject({
      ok: false,
      kind: "failed",
      message: "Owners cannot save.",
    });
    expect(await requestFavoriteChange("h", false, respond(500, {}))).toMatchObject({
      ok: false,
      kind: "failed",
      message: "Could not update your saved hostels. Please try again.",
    });
  });

  it("does not claim success when the response has no saved flag", async () => {
    expect(await requestFavoriteChange("h", false, respond(200, { ok: true }))).toMatchObject({
      ok: false,
      kind: "unconfirmed",
    });
    expect(await requestFavoriteChange("h", false, respond(200, { saved: "yes" }))).toMatchObject({
      ok: false,
      kind: "unconfirmed",
    });
  });

  it("survives an unreadable body and a network failure", async () => {
    const badJson = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => {
        throw new Error("not json");
      },
    })) as unknown as typeof fetch;
    expect(await requestFavoriteChange("h", false, badJson)).toMatchObject({ kind: "unconfirmed" });

    const offline = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch;
    expect(await requestFavoriteChange("h", false, offline)).toMatchObject({
      ok: false,
      kind: "failed",
      message: "Could not update your saved hostels. Please try again.",
    });
  });
});
