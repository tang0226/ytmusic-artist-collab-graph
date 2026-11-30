# Music artist collaboration graphs

Two artists are joined in the graph if they collaborated on the same song on YouTube Music (artist lists or "feat." sections).

°🥓°🥓°🥓°🥓°🥓°🥓, but for 🎵🎵🎵

## Project layout

| Path        | What it is                                                                 |
| ----------- | -------------------------------------------------------------------------- |
| `api/`      | FastAPI backend that queries YouTube Music through `ytmusicapi`            |
| `frontend/` | React + TypeScript + Vite app (Tailwind CSS) that draws the graph          |

In development the frontend runs on Vite's dev server and proxies every `/api` request to the backend at `http://localhost:8000` (see `frontend/vite.config.ts`).

## Prerequisites

- [uv](https://docs.astral.sh/uv/) for the Python backend. The API needs Python 3.14+; uv downloads it for you if it isn't installed.
- [Node.js](https://nodejs.org/) with npm. Vite 8 needs Node 20.19+ or 22.12+.

No API keys or YouTube Music account are needed: the backend uses `ytmusicapi` without authentication.

## Local development

Run the backend and frontend in two terminals.

### 1. Backend (API)

```sh
cd api
uv sync
uv run fastapi dev main.py
```

The API starts at <http://localhost:8000> and reloads when you edit the code. Interactive API docs are at <http://localhost:8000/docs>.

### 2. Frontend

```sh
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. Search for an artist to start building the graph.

The backend's CORS settings only allow `http://localhost` and `http://localhost:5173`, so keep the frontend on its default port.

## Frontend scripts

Run these from `frontend/`:

| Command           | What it does                                        |
| ----------------- | --------------------------------------------------- |
| `npm run dev`     | Start the Vite dev server with hot reload           |
| `npm run build`   | Type-check with `tsc` and build to `frontend/dist`  |
| `npm run preview` | Serve the production build locally                  |
| `npm run lint`    | Lint with oxlint                                    |

## API endpoints

All routes are under `/api/artists`:

| Route                            | Returns                                                     |
| -------------------------------- | ----------------------------------------------------------- |
| `GET /search?name=`              | The top artist match for a name                             |
| `GET /search-all?name=`          | All artist search results for a name                        |
| `GET /{artist_id}`               | One artist (optional `fallback_name` query param)           |
| `GET /{artist_id}/songs`         | The artist's songs (`collab=true` for collaborations only)  |
| `GET /{artist_id}/collaborators` | Artists who share a song with this artist                   |
| `GET /{artist_id}/with-collabs`  | The artist together with their collaborators                |

## Troubleshooting

- **Frontend requests to `/api` fail with a proxy error:** the backend isn't running, or it isn't on port 8000.
- **`uv sync` can't find Python 3.14:** run `uv python install 3.14`, then try again.
- **Searches return nothing or errors:** `ytmusicapi` scrapes YouTube Music, so changes on YouTube's side can break it. Try `uv lock --upgrade-package ytmusicapi && uv sync` in `api/`.
