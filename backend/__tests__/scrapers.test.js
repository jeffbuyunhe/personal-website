import { describe, expect, it, vi } from "vitest";
import { scrape } from "../routers/games/trss/scrapers/base.js";
import { popMusicStore } from "../routers/games/trss/stores/pop-music.js";
import { sonicBoomStore } from "../routers/games/trss/stores/sonic-boom.js";

const buildStore = (overrides = {}) => ({
    name: "Test Store",
    baseUrl: "https://example.test/search?q=",
    selectors: {
        productUrl: ".a",
        productImg: ".b",
        productPrice: ".c",
        productAvailability: ".d",
    },
    ...overrides,
});

function makeBrowser({ links, product }) {
    const page = {
        setJavaScriptEnabled: vi.fn().mockResolvedValue(undefined),
        goto: vi.fn().mockResolvedValue(undefined),
        $$eval: vi.fn().mockResolvedValue(links),
        $eval: vi.fn().mockImplementation((sel) => {
            if (sel === ".b") return Promise.resolve(product.img);
            if (sel === ".c") return Promise.resolve(product.price);
            if (sel === ".d") return Promise.resolve(product.availability);
            return Promise.resolve("");
        }),
        close: vi.fn().mockResolvedValue(undefined),
    };
    return { browser: { newPage: vi.fn().mockResolvedValue(page) }, page };
}

describe("scrapers/base", () => {
    it("returns the first search result", async () => {
        const store = buildStore();
        const { browser, page } = makeBrowser({
            links: [
                ["Abbey Road (Vinyl)", "https://example.test/a-vinyl"],
                ["Abbey Road (CD)", "https://example.test/a-cd"],
            ],
            product: { img: "https://cdn.example.test/img.jpg", price: "$25", availability: "In stock" },
        });

        const result = await scrape(browser, store, "abbey road");

        expect(result.title).toBe("Abbey Road (Vinyl)");
        expect(result.recordUrl).toBe("https://example.test/a-vinyl");
        expect(page.close).toHaveBeenCalled();
        expect(page.setJavaScriptEnabled).not.toHaveBeenCalled();
    });

    it.each([popMusicStore, sonicBoomStore])("disables scripts before navigating to $name", async (store) => {
        const { browser, page } = makeBrowser({
            links: [["A", "https://example.test/a"]],
            product: { img: "", price: "", availability: "" },
        });

        await scrape(browser, store, "record");

        expect(page.setJavaScriptEnabled).toHaveBeenCalledExactlyOnceWith(false);
        expect(page.setJavaScriptEnabled.mock.invocationCallOrder[0]).toBeLessThan(page.goto.mock.invocationCallOrder[0]);
    });

    it("applies the store transform hook", async () => {
        const store = buildStore({
            transform: (r) => ({ ...r, img: r.img.replace("60x", "1660x") }),
        });
        const { browser } = makeBrowser({
            links: [["A", "https://example.test/a"]],
            product: { img: "https://cdn.example.test/60x/img.jpg", price: "$1", availability: "In stock" },
        });

        const result = await scrape(browser, store, "a");
        expect(result.img).toBe("https://cdn.example.test/1660x/img.jpg");
    });

    it("returns no-products error when the search yields nothing", async () => {
        const store = buildStore();
        const { browser, page } = makeBrowser({ links: [], product: {} });

        const result = await scrape(browser, store, "nothing");

        expect(result.error).toMatch(/no products/i);
        expect(page.close).toHaveBeenCalled();
    });

    it("closes the page when a search is cancelled", async () => {
        const { browser, page } = makeBrowser({ links: [], product: {} });
        let rejectNavigation;
        page.goto.mockImplementation(() => new Promise((_resolve, reject) => {
            rejectNavigation = reject;
        }));
        page.close.mockImplementation(async () => rejectNavigation(new Error("Page closed")));
        const controller = new AbortController();
        const pending = scrape(browser, buildStore(), "record", controller.signal);
        await vi.waitFor(() => expect(page.goto).toHaveBeenCalledOnce());

        controller.abort();
        await expect(pending).rejects.toThrow("Page closed");
        expect(page.close).toHaveBeenCalledOnce();
    });
});
