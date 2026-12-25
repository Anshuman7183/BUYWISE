import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import catalogue from "@buywise/contracts/fixtures/sample-products.json";
import { CategoryIcon } from "./CategoryIcon";

const drawing = (text: string) => /data-drawing="([^"]+)"/.exec(renderToStaticMarkup(<CategoryIcon text={text} />))![1];

describe("category drawings", () => {
  it("has a drawing for every sample product", () => {
    const missing = catalogue.categories.flatMap((category) => category.products.map((product) => product.title)).filter((title) => drawing(title) === "box");
    expect(missing).toEqual([]);
  });
  it("tells lookalike names apart", () => {
    expect([drawing("Laptop Backpack"), drawing("Zentro Over-Ear Headphones"), drawing("Velmi Smartwatch")]).toEqual(["backpack", "headphones", "watch"]);
  });
});
