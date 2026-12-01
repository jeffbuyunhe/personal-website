import puppeteer from "puppeteer";
import { STORES } from "./stores/index.js";
import { scrape } from "./scrapers/base.js";

let browserPromise;

function getBrowser() {
    if (!browserPromise) {
        const launch = puppeteer.launch({
            headless: "new",
            args: ["--no-sandbox", "--disable-setuid-sandbox"],
        }).then((browser) => {
            browser.once("disconnected", () => {
                if (browserPromise === launch) browserPromise = undefined;
            });
            return browser;
        }).catch((error) => {
            if (browserPromise === launch) browserPromise = undefined;
            throw error;
        });
        browserPromise = launch;
    }
    return browserPromise;
}

/**
 * Search all configured record stores in parallel.
 *
 * @param {string} query
 * @param {(result: object, index: number) => void} [onResult]
 * @param {AbortSignal} [signal]
 * @returns {Promise<object[]>}
 */
export async function searchRecords(query, onResult, signal) {
    const browser = await getBrowser();
    if (signal?.aborted) throw new Error("Search cancelled.");
    return Promise.all(STORES.map(async (store, index) => {
        const result = await scrape(browser, store, query, signal);
        if (!signal?.aborted) onResult?.(result, index);
        return result;
    }));
}
