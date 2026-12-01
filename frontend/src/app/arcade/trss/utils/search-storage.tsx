import { CachedSearch, Result } from "@/app/arcade/trss/types";

const STORAGE_KEY = "recordSearch";
const CACHE_DURATION_MS = 60_000;
const MAX_CACHED_SEARCHES = 20;

function readSearches(): CachedSearch[] {
    if (typeof window === "undefined") return [];
    try {
        const cached = sessionStorage.getItem(STORAGE_KEY);
        if (!cached) return [];
        const parsed: unknown = JSON.parse(cached);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter((entry): entry is CachedSearch =>
            typeof entry === "object" && entry !== null
            && typeof entry.query === "string"
            && typeof entry.startedAt === "number"
            && Array.isArray(entry.results)
            && Date.now() >= entry.startedAt
            && Date.now() - entry.startedAt < CACHE_DURATION_MS);
    } catch (error) {
        console.warn("Could not read cached searches.", error);
        return [];
    }
}

export function saveSearchToSession(query: string, results: Result[], startedAt = Date.now()) {
    if (typeof window === "undefined") return;
    const searches = readSearches().filter((entry) => entry.query !== query);
    searches.push({ query, results, startedAt });
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(searches.slice(-MAX_CACHED_SEARCHES)));
    } catch (error) {
        console.warn("Could not cache search results.", error);
    }
}

export function removeSearchFromSession(query: string) {
    if (typeof window === "undefined") return;
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(readSearches().filter((entry) => entry.query !== query)));
    } catch (error) {
        console.warn("Could not remove cached search.", error);
    }
}

export function getSearchFromSession(query: string): CachedSearch | null {
    return readSearches().find((entry) => entry.query === query) ?? null;
}