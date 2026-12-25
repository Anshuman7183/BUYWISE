import { describe, expect, it } from "vitest";
import { emptyMessage } from "./emptyMessage";

const source = (status: "success" | "failed") => ({ name: "shopify_catalog", status, productCount: 0, message: null });

describe("empty results message", () => {
  it("says the search failed rather than that nothing suits", () => {
    expect(emptyMessage([source("failed")], false)).toContain("isn't working");
    expect(emptyMessage([source("success")], false)).toContain("nothing suitable");
    expect(emptyMessage([source("success")], true)).toContain("inside your budget");
  });
});
