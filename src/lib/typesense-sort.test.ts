import { describe, expect, it } from "vitest";
import { typesenseSortBy } from "@/lib/typesense";

describe("typesenseSortBy", () => {
  it("keeps the existing sorts as they were", () => {
    expect(typesenseSortBy("newest")).toBe("createdAt:desc");
    expect(typesenseSortBy("rating")).toBe("rating:desc");
    expect(typesenseSortBy("price_asc")).toBe("pricePerMonth:asc");
    expect(typesenseSortBy("price_desc")).toBe("pricePerMonth:desc");
  });

  it("puts verified hostels first, newest first within each group", () => {
    // A bool field cannot be sorted on directly; _eval scores verified documents above the rest.
    expect(typesenseSortBy("recommended")).toBe("_eval(verified:true):desc,createdAt:desc");
  });
});
