import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";

vi.mock("../services/recommendationService", () => ({ executeRecommendation: vi.fn().mockResolvedValue({ finalProducts: [{ id: "1" }] }) }));
import recommendRoute from "./recommend";

describe("legacy recommendation route", () => {
  it("retains its temporary response shape", async () => {
    const app = express().use(express.json()).use("/recommend", recommendRoute);
    const response = await request(app).post("/recommend").send({ query: "laptop" });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, products: [{ id: "1" }] });
  });
});
