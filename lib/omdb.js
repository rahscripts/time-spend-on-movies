const OMDB_BASE_URL = "http://www.omdbapi.com/";

function buildOmdbUrl(params, apiKey) {
  if (!apiKey) {
    throw new Error("Missing OMDB API key. Set NEXT_PUBLIC_OMDB_API_KEY in .env.local");
  }

  const url = new URL(OMDB_BASE_URL);
  Object.entries({ ...params, apikey: apiKey }).forEach(([key, value]) => {
    url.searchParams.set(key, String(value));
  });
  return url.toString();
}

export async function searchMovies(query, apiKey) {
  const q = query?.trim();
  if (!q) return [];

  const response = await fetch(buildOmdbUrl({ s: q }, apiKey));
  if (!response.ok) {
    throw new Error(`OMDB search failed: ${response.status}`);
  }

  const data = await response.json();
  if (data.Response === "False") {
    return [];
  }

  return data.Search ?? [];
}

export async function getMovieDetails(imdbID, apiKey) {
  const response = await fetch(buildOmdbUrl({ i: imdbID, plot: "short" }, apiKey));
  if (!response.ok) {
    throw new Error(`OMDB details failed: ${response.status}`);
  }

  const data = await response.json();
  if (data.Response === "False") {
    throw new Error(data.Error || "Movie details not found");
  }

  return data;
}
