# MovieTime

MovieTime is a dark-themed Next.js app that tracks total time spent watching movies.

It uses the [OMDB API](http://www.omdbapi.com/) for:

- Search: `http://www.omdbapi.com/?s={query}&apikey={key}`
- Details: `http://www.omdbapi.com/?i={imdbID}&apikey={key}`

All selected movies are saved to `localStorage`, so your list persists on refresh.

## Setup

1. Install dependencies
2. Create `.env.local`
3. Start dev server

`.env.local`:

```env
NEXT_PUBLIC_OMDB_API_KEY=YOUR_OMDB_API_KEY
```

## Run

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Features

- Debounced movie search (400ms)
- Live dropdown with poster, title, and year
- One-click add (duplicate prevention)
- Persistent movie list in `localStorage`
- Runtime per movie shown in large bold format
- Auto-updating total watch duration
- Footer CTA linking to `https://xrahman.com`
