"use client";

import { useEffect, useMemo, useState } from "react";
import { formatMinutes, formatRuntime, type MovieItem, useMovies } from "@/hooks/useMovies";
import { getMovieDetails, searchMovies } from "@/lib/omdb";

type OmdbSearchMovie = {
  imdbID: string;
  Title: string;
  Year: string;
  Poster: string;
};

const OMDB_API_KEY = process.env.NEXT_PUBLIC_OMDB_API_KEY ?? "";

export default function Home() {
  const { movies, addMovie, removeMovie, totalMinutes } = useMovies();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [results, setResults] = useState<OmdbSearchMovie[]>([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string>("");

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 400);

    return () => window.clearTimeout(id);
  }, [query]);

  useEffect(() => {
    let cancelled = false;

    const runSearch = async () => {
      if (!debouncedQuery) {
        setResults([]);
        return;
      }

      if (!OMDB_API_KEY) {
        setErrorText("Missing OMDB API key. Set NEXT_PUBLIC_OMDB_API_KEY in .env.local.");
        return;
      }

      setLoadingSearch(true);
      setErrorText("");

      try {
        const found = await searchMovies(debouncedQuery, OMDB_API_KEY);
        if (!cancelled) {
          setResults(found);
        }
      } catch {
        if (!cancelled) {
          setResults([]);
          setErrorText("Could not fetch movies right now.");
        }
      } finally {
        if (!cancelled) {
          setLoadingSearch(false);
        }
      }
    };

    runSearch();

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  const resultIdsInList = useMemo(() => new Set(movies.map((m) => m.imdbID)), [movies]);

  const onPickMovie = async (item: OmdbSearchMovie) => {
    if (resultIdsInList.has(item.imdbID)) {
      setQuery("");
      setResults([]);
      return;
    }

    setAddingId(item.imdbID);
    setErrorText("");

    try {
      const detail = await getMovieDetails(item.imdbID, OMDB_API_KEY);

      const movie: MovieItem = {
        imdbID: detail.imdbID,
        Title: detail.Title,
        Year: detail.Year,
        Poster: detail.Poster,
        Director: detail.Director,
        Genre: detail.Genre,
        Plot: detail.Plot,
        Runtime: detail.Runtime,
      };

      addMovie(movie);
      setQuery("");
      setResults([]);
    } catch {
      setErrorText("Could not add that movie. Please try again.");
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-950 to-zinc-900 text-zinc-100">
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 shadow-xl shadow-black/20">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">MovieTime</p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Movie Watch Time Calculator</h1>
          </div>
          <div className="rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-4 py-3 text-right">
            <p className="text-xs uppercase tracking-[0.12em] text-indigo-200">Total Duration</p>
            <p className="text-2xl font-extrabold text-indigo-100 sm:text-3xl">{formatMinutes(totalMinutes)}</p>
          </div>
        </header>

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 shadow-xl shadow-black/20">
          <label htmlFor="movie-search" className="mb-3 block text-sm font-medium text-zinc-300">
            Search Movies
          </label>
          <div className="relative">
            <input
              id="movie-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Type a movie title..."
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-zinc-100 outline-none transition focus:border-indigo-400"
            />

            {query.trim() && (
              <div className="absolute z-20 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-zinc-700 bg-zinc-950 shadow-2xl shadow-black/30">
                {loadingSearch && <p className="px-4 py-3 text-sm text-zinc-400">Searching…</p>}

                {!loadingSearch && results.length === 0 && (
                  <p className="px-4 py-3 text-sm text-zinc-400">No matches found.</p>
                )}

                {!loadingSearch &&
                  results.map((item) => {
                    const alreadyAdded = resultIdsInList.has(item.imdbID);
                    return (
                      <button
                        key={item.imdbID}
                        type="button"
                        onClick={() => onPickMovie(item)}
                        disabled={alreadyAdded || addingId === item.imdbID}
                        className="flex w-full items-center gap-3 border-b border-zinc-800 px-4 py-3 text-left transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <img
                          src={item.Poster !== "N/A" ? item.Poster : "/window.svg"}
                          alt={`${item.Title} poster`}
                          className="h-14 w-10 rounded object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-zinc-100">{item.Title}</p>
                          <p className="text-sm text-zinc-400">{item.Year}</p>
                        </div>
                        {alreadyAdded && <span className="text-xs text-emerald-400">Added</span>}
                      </button>
                    );
                  })}
              </div>
            )}
          </div>

          {!!errorText && <p className="mt-3 text-sm text-rose-400">{errorText}</p>}
        </section>

        <section className="space-y-4">
          {movies.length === 0 && (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 text-center text-zinc-400">
              Search and pick a movie to start tracking your watch time.
            </div>
          )}

          {movies.map((movie) => (
            <article
              key={movie.imdbID}
              className="grid gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 shadow-xl shadow-black/20 sm:grid-cols-[1fr_auto]"
            >
              <div className="space-y-2">
                <h2 className="text-xl font-semibold text-zinc-100">{movie.Title}</h2>
                <p className="text-sm text-zinc-300">
                  {movie.Year} • {movie.Director}
                </p>
                <p className="text-sm text-zinc-400">{movie.Genre}</p>
                <p className="text-sm leading-7 text-zinc-300">{movie.Plot}</p>
              </div>

              <div className="flex min-w-32 flex-row items-start justify-between gap-4 sm:flex-col sm:items-end">
                <div className="text-right">
                  <p className="text-xs uppercase tracking-[0.1em] text-zinc-400">Runtime</p>
                  <p className="text-3xl font-extrabold text-indigo-200">{formatRuntime(movie.Runtime)}</p>
                </div>

                <button
                  type="button"
                  onClick={() => removeMovie(movie.imdbID)}
                  className="rounded-lg border border-rose-500/40 px-3 py-2 text-sm font-medium text-rose-300 transition hover:bg-rose-500/10"
                >
                  Remove
                </button>
              </div>
            </article>
          ))}
        </section>
      </main>

      <footer className="border-t border-zinc-800 py-6 text-center text-sm text-zinc-400">
        Built by{" "}
        <a
          href="https://xrahman.com"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-indigo-300 transition hover:text-indigo-200"
        >
          xrahman.com
        </a>
      </footer>
    </div>
  );
}
