import { describe, expect, it } from "vitest";
import { buttonClassName } from "./buttonStyles";

describe("buttonClassName", () => {
  it("keeps a 44px minimum height for every variant and size", () => {
    for (const variant of ["primary", "secondary", "danger", "link"] as const) {
      for (const size of ["md", "lg"] as const) {
        expect(buttonClassName(variant, size)).toMatch(/min-h-(11|12)\b/);
      }
    }
  });

  it("defaults to a medium secondary button", () => {
    expect(buttonClassName()).toContain("btn-secondary");
    expect(buttonClassName()).toContain("min-h-11");
  });

  it("makes the link variant text-only", () => {
    expect(buttonClassName("link")).not.toContain("border");
  });
});
