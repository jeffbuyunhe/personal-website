'use client';

import { useCallback, useEffect, useRef, useState } from "react";
import { Input } from "@heroui/input";
import { Button } from "@heroui/button";
import { Controller, useForm } from "react-hook-form";
import { BiSearch } from "react-icons/bi";
import { Result } from "@/app/arcade/trss/types";
import SearchResult from "./search-result";
import trssService from "@/app/services/games/trss-service";
import { useRouter, useSearchParams } from "next/navigation";
import { getSearchFromSession, removeSearchFromSession, saveSearchToSession } from "../utils/search-storage";

interface FormInput {
    query: string;
}

export default function Search() {
    const { control, handleSubmit, setValue } = useForm<FormInput>({ defaultValues: { query: "" } });
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState<Result[]>([]);
    const [error, setError] = useState("");
    const activeSearch = useRef<AbortController | null>(null);

    const router = useRouter();
    const searchParams = useSearchParams();
    const query = searchParams.get("query") ?? "";

    const runSearch = useCallback(async (q: string, refresh = false) => {
        activeSearch.current?.abort();
        activeSearch.current = null;
        setError("");
        const cached = refresh ? null : getSearchFromSession(q);
        if (cached) {
            setLoading(false);
            setResults(cached.results);
            return;
        }
        if (refresh) removeSearchFromSession(q);

        const controller = new AbortController();
        activeSearch.current = controller;
        const startedAt = Date.now();
        setLoading(true);
        setResults([]);
        try {
            const completed = await trssService.searchRecord(q, controller.signal, (partial) => {
                if (!controller.signal.aborted) setResults(partial);
            });
            if (!controller.signal.aborted && completed.length > 0
                && completed.every((result) => !result.error || result.error === "No products found.")) {
                saveSearchToSession(q, completed, startedAt);
            }
        } catch (err) {
            if (!controller.signal.aborted) {
                console.error("Record search failed.", err);
                setError("Could not complete the search. Please try again.");
            }
        } finally {
            if (activeSearch.current === controller) {
                activeSearch.current = null;
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        if (!query) {
            activeSearch.current?.abort();
            activeSearch.current = null;
            setLoading(false);
            setResults([]);
            setError("");
            return;
        }

        setValue("query", query);
        void runSearch(query);
        return () => activeSearch.current?.abort();
    }, [query, setValue, runSearch]);

    function onSubmit(data: FormInput) {
        const trimmed = data.query.trim();
        if (!trimmed) return;

        const currentQuery = searchParams.get("query");
        if (trimmed === currentQuery) {
            /* Force refresh when submitting an identical query. */
            void runSearch(trimmed, true);
        } else {
            router.push(`?query=${encodeURIComponent(trimmed)}`);
        }
    }

    return (
        <div className="flex flex-col h-[calc(100vh-68px)] overflow-hidden">
            <form onSubmit={handleSubmit(onSubmit)} className="shrink-0">
                <div className="flex items-center h-constraint my-3">
                    <Controller
                        name="query"
                        control={control}
                        rules={{ required: true }}
                        render={({ field }) => (
                            <Input
                                className="ml-4 mr-2"
                                placeholder="Search for a Record"
                                startContent={<BiSearch />}
                                size="lg"
                                isClearable
                                name={field.name}
                                ref={field.ref}
                                value={field.value}
                                onBlur={field.onBlur}
                                onValueChange={field.onChange}
                            />
                        )}
                    />
                    <Button
                        className="ml-2 mr-4 w-32 bg-gradient-to-tr from-yellow-500 to-orange-500 text-white shadow-lg"
                        isLoading={loading}
                        radius="md"
                        type="submit"
                        size="lg"
                    >
                        Search
                    </Button>
                </div>
            </form>
            <div className="flex-1 overflow-y-auto px-4 flex flex-col items-center pb-8">
                {error && <p role="alert" className="text-red-700">{error}</p>}
                {results.map((result) => (
                    <SearchResult key={result.name} {...result} />
                ))}
            </div>
        </div>
    );
}
