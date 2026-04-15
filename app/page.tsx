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
  const uniqueResults = useMemo(() => {
    const seen = new Set<string>();
    return results.filter((item) => {
      if (seen.has(item.imdbID)) return false;
      seen.add(item.imdbID);
      return true;
    });
  }, [results]);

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
    <div className="min-h-screen relative font-sans selection:bg-gold/30">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-gold/20 bg-primary/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <h2 className="text-xs font-bold tracking-[0.4em] text-text-primary uppercase">
            MovieTime
          </h2>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-widest text-gold-dim">Total Duration</p>
            <p className="text-4xl font-serif text-gold tabular-nums transition-all duration-500">
              {formatMinutes(totalMinutes)}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-col px-6 py-12 md:py-20 lg:px-8">
        {/* Search Section */}
        <section className="stagger-in mb-20" style={{ animationDelay: '0.1s' }}>
          <div className="search-underline-expand relative w-full">
            <input
              id="movie-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search for a cinematic masterpiece..."
              className="w-full bg-transparent border-none px-0 py-6 text-2xl md:text-3xl font-serif italic text-text-primary placeholder:text-text-muted outline-none transition-all"
            />

            {query.trim() && (
              <div className="absolute z-60 mt-4 max-h-[70vh] w-full overflow-y-auto rounded-sm border border-border bg-card shadow-2xl animate-in fade-in zoom-in-95 duration-200 backdrop-blur-xl">
                {loadingSearch && <p className="px-6 py-4 text-sm text-text-muted italic">Seeking legends...</p>}

                {!loadingSearch && uniqueResults.length === 0 && (
                  <p className="px-6 py-4 text-sm text-text-muted italic">The archives are empty.</p>
                )}

                {!loadingSearch &&
                  uniqueResults.map((item) => {
                    const alreadyAdded = resultIdsInList.has(item.imdbID);
                    return (
                      <button
                        key={item.imdbID}
                        type="button"
                        onClick={() => onPickMovie(item)}
                        disabled={alreadyAdded || addingId === item.imdbID}
                        className="group flex w-full items-center gap-4 border-b border-border px-6 py-4 text-left transition hover:bg-card-hover disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <div className="h-16 w-11 shrink-0 overflow-hidden rounded-sm border border-border bg-primary">
                          <img
                            src={item.Poster !== "N/A" ? item.Poster : "/window.svg"}
                            alt={item.Title}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-serif text-lg text-text-primary group-hover:text-gold transition-colors">
                            {item.Title}
                          </p>
                          <p className="text-xs tracking-widest text-text-muted">
                            {item.Year}
                          </p>
                        </div>
                        {alreadyAdded && (
                          <span className="text-[10px] uppercase tracking-tighter text-gold/60 border border-gold/30 px-2 py-0.5 rounded-full">
                            In Registry
                          </span>
                        )}
                      </button>
                    );
                  })}
              </div>
            )}
          </div>
          {!!errorText && <p className="mt-4 text-sm text-accent-red font-medium">{errorText}</p>}
        </section>

        {/* Movie List Section */}
        <section className="space-y-0">
          {movies.length === 0 && (
            <div className="stagger-in mt-10 flex flex-col items-center justify-center space-y-4 text-center text-text-muted" style={{ animationDelay: '0.3s' }}>
              <svg className="h-12 w-12 opacity-20" fill="currentColor" viewBox="0 0 24 24">
                <path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4zm2 14H4V10h16v8z"/>
              </svg>
              <p className="font-serif italic text-lg tracking-wide">Your cinematic journey begins here.</p>
            </div>
          )}

          {movies.map((movie, index) => (
            <article
              key={movie.imdbID}
              className="movie-card-row stagger-in group relative grid gap-6 px-4 py-10 sm:grid-cols-[1fr_auto] md:px-8"
              style={{ animationDelay: `${0.2 + index * 0.1}s` }}
            >
              <div className="space-y-4">
                <h2 className="text-3xl font-serif italic tracking-tight text-text-primary group-hover:text-gold transition-colors duration-300 md:text-4xl">
                  {movie.Title}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-medium tracking-widest text-text-muted uppercase">
                  <span>{movie.Director}</span>
                  <span className="text-gold/40">•</span>
                  <span>{movie.Year}</span>
                  <span className="text-gold/40">•</span>
                  <span>{movie.Genre}</span>
                </div>
                <p className="max-w-2xl text-sm leading-relaxed text-text-secondary line-clamp-2 italic">
                  {movie.Plot}
                </p>
              </div>

              <div className="flex flex-col items-end justify-center md:min-w-35">
                <p className="text-[10px] uppercase tracking-[0.2em] text-text-muted mb-1">Runtime</p>
                <p className="text-4xl font-sans font-bold text-text-primary md:text-5xl tabular-nums">
                  {formatRuntime(movie.Runtime)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => removeMovie(movie.imdbID)}
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center opacity-0 transition-opacity hover:text-accent-red group-hover:opacity-100"
                aria-label="Remove movie"
              >
                <span className="text-2xl font-light">×</span>
              </button>
            </article>
          ))}
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-border py-12 px-6">
        <div className="mx-auto flex flex-col items-center space-y-4">
          <p className="text-[10px] font-bold tracking-[0.3em] text-text-muted uppercase">
            Crafted for Cinema Lovers • Built by{" "}
            <a
              href="https://xrahman.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold hover:text-gold-dim transition-colors"
            >
              xrahman.com
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
