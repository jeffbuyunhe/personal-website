import { EventEmitter } from "node:events";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ launch: vi.fn(), scrape: vi.fn() }));
vi.mock("puppeteer", () => ({ default: { launch: mocks.launch } }));
vi.mock("../routers/games/trss/stores/index.js", () => ({
    STORES: [{ name: "Fast" }, { name: "Slow" }],
}));
vi.mock("../routers/games/trss/scrapers/base.js", () => ({ scrape: mocks.scrape }));

describe("record search service", () => {
    beforeEach(() => {
        vi.resetModules();
        vi.clearAllMocks();
    });

    it("reports results as they finish and shares the browser across searches", async () => {
        const browser = new EventEmitter();
        mocks.launch.mockResolvedValue(browser);
        const releases = [];
        mocks.scrape.mockImplementation((_browser, store, query) => {
            if (store.name === "Fast") return Promise.resolve({ name: store.name, query });
            return new Promise((resolve) => releases.push(() => resolve({ name: store.name, query })));
        });
        const { searchRecords } = await import("../routers/games/trss/service.js");
        const onResult = vi.fn();
        const first = searchRecords("first", onResult);
        const second = searchRecords("second");

        await vi.waitFor(() => expect(releases).toHaveLength(2));
        expect(mocks.launch).toHaveBeenCalledOnce();
        expect(onResult).toHaveBeenCalledWith({ name: "Fast", query: "first" }, 0);
        releases.forEach((release) => release());
        expect(await first).toEqual([{ name: "Fast", query: "first" }, { name: "Slow", query: "first" }]);
        await second;

        browser.emit("disconnected");
        mocks.scrape.mockResolvedValue({ name: "Ready" });
        await searchRecords("third");
        expect(mocks.launch).toHaveBeenCalledTimes(2);
    });

    it("retries browser launch after a failure", async () => {
        mocks.launch.mockRejectedValueOnce(new Error("launch failed")).mockResolvedValue(new EventEmitter());
        mocks.scrape.mockResolvedValue({ name: "Ready" });
        const { searchRecords } = await import("../routers/games/trss/service.js");

        await expect(searchRecords("first")).rejects.toThrow("launch failed");
        await expect(searchRecords("second")).resolves.toHaveLength(2);
        expect(mocks.launch).toHaveBeenCalledTimes(2);
    });
});
