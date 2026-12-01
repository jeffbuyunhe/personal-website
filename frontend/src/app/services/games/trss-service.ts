import { ENDPOINTS } from "@/app/services/endpoints";
import { Result } from "@/app/arcade/trss/types";

function isResult(value: unknown): value is Result {
    return typeof value === "object" && value !== null
        && "name" in value && typeof value.name === "string"
        && "url" in value && typeof value.url === "string";
}

const searchRecord = async (
    query: string,
    signal: AbortSignal,
    onResults: (results: Result[]) => void,
): Promise<Result[]> => {
    const params = new URLSearchParams({ q: query });
    const response = await fetch(`${ENDPOINTS.TRSS_URL}/search/stream?${params.toString()}`, {
        method: "GET",
        signal,
    });
    if (!response.ok || !response.body) {
        throw new Error(`Search request failed (${response.status}).`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    const results = new Map<number, Result>();
    let buffer = "";
    let completed = false;
    const orderedResults = () => [...results.entries()]
        .sort(([a], [b]) => a - b)
        .map(([, result]) => result);
    const processLine = (line: string) => {
        if (!line.trim()) return;
        const event: unknown = JSON.parse(line);
        if (typeof event !== "object" || event === null || !("type" in event)) {
            throw new Error("Invalid search response.");
        }
        if (event.type === "result" && "index" in event && Number.isInteger(event.index)
            && typeof event.index === "number" && event.index >= 0
            && "result" in event && isResult(event.result)) {
            results.set(event.index, event.result);
            onResults(orderedResults());
        } else if (event.type === "done") {
            completed = true;
        } else if (event.type === "error") {
            throw new Error("Search could not be completed.");
        } else {
            throw new Error("Invalid search response.");
        }
    };

    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";
            lines.forEach(processLine);
        }
        buffer += decoder.decode();
        if (buffer.trim()) processLine(buffer);
        if (!completed) throw new Error("Search response ended unexpectedly.");
        return orderedResults();
    } catch (error) {
        await reader.cancel().catch((cancelError) => {
            if (!signal.aborted) console.warn("Could not cancel search stream.", cancelError);
        });
        throw error;
    } finally {
        reader.releaseLock();
    }
};

const trssService = { searchRecord };

export default trssService;