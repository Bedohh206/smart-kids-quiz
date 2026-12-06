# Netlify deployment

Netlify reads the build, publish, and Functions settings from `netlify.toml`.
Before deploying, add `OPENAI_API_KEY` in the site's Netlify environment
variables and trigger a deploy. Keep the key server-side; do not use a `VITE_`
prefix or commit its value.

The app's `/api/lesson`, `/api/generate-question`, `/api/explain`, and
`/api/translate` routes are mapped to Netlify Functions. Health and AI status
routes are also available. The existing Vercel-only diagnostic endpoints are
not exposed on Netlify; they are not used by the app.

For local development, copy `.env.example` to `.env`, add the key, then run
`npm run dev`. Vite proxies the same relative `/api/...` routes to the local
Express server on port 5000.
