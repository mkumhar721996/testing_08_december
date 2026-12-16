# testing_07_december

## Menu data (development)

Start PostgreSQL, then create the menu tables and seed sample dishes (idempotent, seeds only when empty):

```
cd services/api && uv run python -m scripts.seed_menu
```

Run the API on port 8000 (`uv run uvicorn app.main:app`) and the web app with `cd apps/web && npm run dev`; Vite proxies `/api` to the API.
