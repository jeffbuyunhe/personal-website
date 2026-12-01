import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { searchRecords } = vi.hoisted(() => ({ searchRecords: vi.fn() }));
vi.mock("../routers/games/trss/service.js", () => ({ searchRecords }));

const { trssRouter } = await import("../routers/games/trss/trss_router.js");
const { errorHandler } = await import("../middleware/error-handler.js");
const app = express().use(trssRouter).use(errorHandler);

describe("streaming search route", () => {
    beforeEach(() => {
        searchRecords.mockReset();
    });

    it("returns each result and a completion event", async () => {
        searchRecords.mockImplementation(async (_query, onResult) => {
            onResult({ name: "Test Store", url: "https://example.test" }, 1);
        });

        const response = await request(app).get("/search/stream").query({ q: "record" });
        expect(response.status).toBe(200);
        expect(response.text.trim().split("\n").map((line) => JSON.parse(line))).toEqual([
            { type: "result", index: 1, result: { name: "Test Store", url: "https://example.test" } },
            { type: "done" },
        ]);
    });

    it("rejects an invalid query before streaming", async () => {
        const response = await request(app).get("/search/stream");
        expect(response.status).toBe(400);
        expect(searchRecords).not.toHaveBeenCalled();
    });
});
