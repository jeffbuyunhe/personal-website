import { Router } from "express";
import { z } from "zod";
import { asyncHandler, HttpError } from "../../../middleware/error-handler.js";
import { logger } from "../../../lib/logger.js";
import { searchRecords } from "./service.js";

export const trssRouter = Router();

const searchQuerySchema = z.object({
    q: z.string().trim().min(1).max(200),
});

trssRouter.get("/search", asyncHandler(async (req, res) => {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
        throw new HttpError(400, "Invalid search parameters.");
    }

    const results = await searchRecords(parsed.data.q);

    res.status(200).json(results);
}));

trssRouter.get("/search/stream", asyncHandler(async (req, res) => {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
        throw new HttpError(400, "Invalid search parameters.");
    }

    res.set({
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store, no-transform",
        "X-Accel-Buffering": "no",
    });
    res.flushHeaders();
    const controller = new AbortController();
    res.on("close", () => {
        if (!res.writableEnded) controller.abort();
    });
    const write = (event) => {
        if (!res.destroyed && !res.writableEnded) res.write(`${JSON.stringify(event)}\n`);
    };

    try {
        await searchRecords(parsed.data.q, (result, index) => write({ type: "result", index, result }), controller.signal);
        write({ type: "done" });
    } catch (err) {
        if (!controller.signal.aborted) {
            logger.error({ err }, "streaming record search failed");
            controller.abort();
            write({ type: "error", message: "Could not complete the search." });
        }
    } finally {
        if (!res.destroyed) res.end();
    }
}));