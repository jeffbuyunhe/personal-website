import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Result } from "../types";
import { saveSearchToSession } from "../utils/search-storage";

const mocks = vi.hoisted(() => ({ search: vi.fn(), push: vi.fn(), query: "record" }));
vi.mock("next/navigation", () => ({
    useRouter: () => ({ push: mocks.push }),
    useSearchParams: () => ({ get: () => mocks.query }),
}));
vi.mock("@/app/services/games/trss-service", () => ({
    default: { searchRecord: mocks.search },
}));
vi.mock("./search-result", () => ({
    default: ({ name }: Result) => <div>{name}</div>,
}));

import Search from "./search";

describe("record search", () => {
    beforeEach(() => {
        sessionStorage.clear();
        mocks.query = "record";
        mocks.search.mockReset();
        mocks.push.mockReset();
    });

    afterEach(cleanup);

    it("shows partial results before the remaining stores finish and cancels on unmount", async () => {
        let report!: (results: Result[]) => void;
        let signal!: AbortSignal;
        mocks.search.mockImplementation((_query, searchSignal, onResults) => {
            signal = searchSignal;
            report = onResults;
            return new Promise(() => {});
        });
        const view = render(<Search />);
        await waitFor(() => expect(mocks.search).toHaveBeenCalledOnce());
        act(() => report([{ name: "First store", url: "https://example.test" }]));
        expect(screen.getByText("First store")).toBeTruthy();
        view.unmount();
        expect(signal.aborted).toBe(true);
    });

    it("restores a cached query and forces a fresh search on submit", async () => {
        saveSearchToSession("record", [{ name: "Cached store", url: "https://example.test" }]);
        mocks.search.mockResolvedValue([]);
        render(<Search />);

        const input = await screen.findByDisplayValue("record");
        expect(input).toBeTruthy();
        expect(screen.getByText("Cached store")).toBeTruthy();
        expect(mocks.search).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole("button", { name: "Search" }));
        await waitFor(() => expect(mocks.search).toHaveBeenCalledOnce());
        expect(mocks.search.mock.calls[0][0]).toBe("record");
    });
});
