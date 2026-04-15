"use client";

import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "movietime.watchlist";

export type MovieItem = {
  imdbID: string;
  Title: string;
  Year: string;
  Poster: string;
  Director: string;
  Genre: string;
  Plot: string;
  Runtime: string;
};

function dedupeMoviesByImdbID(items: MovieItem[]): MovieItem[] {
  const seen = new Set<string>();

  return items.filter((item) => {
    if (!item?.imdbID || seen.has(item.imdbID)) {
      return false;
    }

    seen.add(item.imdbID);
    return true;
  });
}

export function runtimeToMinutes(runtime: string): number {
  const match = runtime?.match(/(\d+)\s*min/i);
  if (!match) return 0;
  return Number(match[1]);
}

export function formatMinutes(minutes: number): string {
  const safeMinutes = Math.max(0, minutes);
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;
  return `${hours}h ${mins}m`;
}

export function formatRuntime(runtime: string): string {
  const minutes = runtimeToMinutes(runtime);
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

export function useMovies() {
  const [movies, setMovies] = useState<MovieItem[]>(() => {
    if (typeof window === "undefined") {
      return [];
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];

      const parsed = JSON.parse(raw) as MovieItem[];
      return Array.isArray(parsed) ? dedupeMoviesByImdbID(parsed) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dedupeMoviesByImdbID(movies)));
  }, [movies]);

  const addMovie = (movie: MovieItem) => {
    setMovies((prev) => {
      if (prev.some((m) => m.imdbID === movie.imdbID)) {
        return prev;
      }
      return [...prev, movie];
    });
  };

  const removeMovie = (imdbID: string) => {
    setMovies((prev) => prev.filter((movie) => movie.imdbID !== imdbID));
  };

  const totalMinutes = useMemo(
    () => movies.reduce((sum, movie) => sum + runtimeToMinutes(movie.Runtime), 0),
    [movies],
  );

  return {
    movies,
    addMovie,
    removeMovie,
    totalMinutes,
  };
}
