import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

let searchRecord: typeof import("./trss-service").default.searchRecord;

beforeAll(async () => {
    vi.stubEnv("NEXT_PUBLIC_BACKEND_URL", "https://example.test/");
    searchRecord = (await import("./trss-service")).default.searchRecord;
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("streaming record search", () => {
    it("delivers results incrementally in store order across split chunks", async () => {
        let controller!: ReadableStreamDefaultController<Uint8Array>;
        const stream = new ReadableStream<Uint8Array>({
            start(value) { controller = value; },
        });
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(stream)));
        const onResults = vi.fn();
        const search = searchRecord("record", new AbortController().signal, onResults);
        const encoder = new TextEncoder();
        controller.enqueue(encoder.encode('{"type":"result","index":1,"result":{"name":"Second",'));
        controller.enqueue(encoder.encode('"url":"https://example.test"}}\n'));
        await vi.waitFor(() => expect(onResults).toHaveBeenCalledTimes(1));
        expect(onResults).toHaveBeenLastCalledWith([{ name: "Second", url: "https://example.test" }]);

        controller.enqueue(encoder.encode('{"type":"result","index":0,"result":{"name":"First","url":"https://example.test"}}\n{"type":"done"}\n'));
        controller.close();
        await expect(search).resolves.toEqual([
            { name: "First", url: "https://example.test" },
            { name: "Second", url: "https://example.test" },
        ]);
    });

    it("rejects a response that ends before completion", async () => {
        const stream = new ReadableStream<Uint8Array>({
            start(controller) {
                controller.enqueue(new TextEncoder().encode('{"type":"result","index":0,"result":{"name":"Test","url":"https://example.test"}}\n'));
                controller.close();
            },
        });
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(stream)));
        await expect(searchRecord("record", new AbortController().signal, vi.fn()))
            .rejects.toThrow("ended unexpectedly");
    });
});
