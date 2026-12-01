import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getSearchFromSession, saveSearchToSession } from "./search-storage";

describe("search-storage", () => {
    beforeEach(() => {
        sessionStorage.clear();
        vi.useFakeTimers();
    });

    afterEach(() => vi.useRealTimers());

    it("round-trips a saved search", () => {
        saveSearchToSession("abbey road", [
            { name: "Test Store", url: "https://example.test" },
        ]);
        saveSearchToSession("another", [{ name: "Other", url: "https://example.test" }]);
        const cached = getSearchFromSession("abbey road");

        expect(cached?.query).toBe("abbey road");
        expect(cached?.results).toHaveLength(1);
    });

    it("expires results one minute after the search started", () => {
        saveSearchToSession("record", [{ name: "Test Store", url: "https://example.test" }]);
        vi.advanceTimersByTime(59_999);
        expect(getSearchFromSession("record")).not.toBeNull();
        vi.advanceTimersByTime(1);
        expect(getSearchFromSession("record")).toBeNull();
    });

    it("returns null when storage is empty", () => {
        expect(getSearchFromSession("record")).toBeNull();
    });

    it("returns null on corrupt JSON without throwing", () => {
        vi.spyOn(console, "warn").mockImplementation(() => {});
        sessionStorage.setItem("recordSearch", "{not valid");
        expect(getSearchFromSession("record")).toBeNull();
        vi.restoreAllMocks();
    });
});
