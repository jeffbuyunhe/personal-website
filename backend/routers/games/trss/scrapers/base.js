import { logger } from "../../../../lib/logger.js";

/**
 * Runs a search against a record-store website using per-store selectors.
 * Returns a normalized result, or `{ name, url, error }` if anything fails.
 *
 * @param {import("puppeteer").Browser} browser
 * @param {object} store   Store config (see stores/*.js).
 * @param {string} query   User search string (already validated).
 * @param {AbortSignal} [signal]
 */
export async function scrape(browser, store, query, signal) {
    const url = `${store.baseUrl}${encodeURIComponent(query)}`;

    const page = await browser.newPage();
    let closePromise;
    const closePage = () => {
        if (!closePromise) {
            closePromise = page.close().catch((err) => logger.warn({ err, store: store.name }, "could not close scrape page"));
        }
        return closePromise;
    };
    const closeOnAbort = () => {
        void closePage();
    };
    signal?.addEventListener("abort", closeOnAbort, { once: true });
    try {
        if (signal?.aborted) {
            throw new Error("Search cancelled.");
        }
        if (store.disableJavaScript) {
            await page.setJavaScriptEnabled(false);
        }
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20_000 });

        const searchResults = await page.$$eval(store.selectors.productUrl, (results) =>
            results.map((e) => [e.textContent, e.href]),
        );

        if (searchResults.length === 0) {
            return { name: store.name, url, error: "No products found." };
        }

        const [firstTitle, firstHref] = searchResults[0];
        await page.goto(firstHref, { waitUntil: "domcontentloaded", timeout: 20_000 });

        const img = await page.$eval(store.selectors.productImg, (e) => e.src).catch(() => "");
        const price = await page.$eval(store.selectors.productPrice, (e) => e.textContent).catch(() => "");
        /* Availability selector is optional — some stores omit it when in stock. */
        const availability = await page.$eval(store.selectors.productAvailability, (e) => e.textContent).catch(() => "");

        const result = {
            name: store.name,
            url,
            title: firstTitle.trim(),
            img: img.trim(),
            price: price.trim(),
            availability: availability.trim(),
            recordUrl: firstHref,
        };

        return store.transform ? store.transform(result) : result;
    } catch (err) {
        if (signal?.aborted) throw err;
        logger.warn({ store: store.name, query, err }, "scrape failed");
        return { name: store.name, url, error: "Could not get product details" };
    } finally {
        signal?.removeEventListener("abort", closeOnAbort);
        await closePage();
    }
}
