# Stage 9 — Deploying Sabaqnama to Vercel

About 20 minutes. Everything here is free (Vercel Hobby, Neon free tier, Vercel Blob free tier, Gemini free tier, NVIDIA API trial credits).

## What you need (keys)

| Variable                       | Where it comes from                                                                                    | Who creates it          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------ | ----------------------- |
| `GOOGLE_GENERATIVE_AI_API_KEY` | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) → **Create API key**                  | You, by hand            |
| `NVIDIA_API_KEY`               | [build.nvidia.com](https://build.nvidia.com) → open any model → **Get API Key** (starts with `nvapi-`) | You, by hand            |
| `AI_PROVIDER`                  | `auto` (NVIDIA for text, Gemini for images, each falls back to the other)                              | Already set             |
| `GEMINI_MODEL`, `NVIDIA_MODEL` | Defaults `gemini-3.6-flash` and `nvidia/llama-3.3-nemotron-super-49b-v1.5`                             | Already set             |
| `DATABASE_URL`                 | Vercel → Storage → **Neon**                                                                            | **Added automatically** |
| `BLOB_READ_WRITE_TOKEN`        | Vercel → Storage → **Blob** (choose _Private_)                                                         | **Added automatically** |
| `AUTH_SECRET`                  | Run `openssl rand -base64 32` (or any password generator, 32+ random characters)                       | You                     |
| `AI_DAILY_LIMIT`               | Optional, default 30                                                                                   | You                     |

Never paste these into chat, code or GitHub. They go only into Vercel's Environment Variables (and your own `.env.local`).

## Steps

1. **Push to GitHub.** Create an empty repository (for example `sabaqnama`), then from the project folder:
   ```bash
   git init && git add . && git commit -m "Sabaqnama: initial version"
   git branch -M main
   git remote add origin https://github.com/<you>/sabaqnama.git
   git push -u origin main
   ```
   Check that `.env.local` and `.data/` are **not** in the commit (`.gitignore` excludes them).
2. **Import into Vercel.** [vercel.com](https://vercel.com) → sign in with GitHub → **Add New → Project** → pick the repo → framework _Next.js_ (auto-detected). **Don't deploy yet.**
3. **Add the database.** In the project: **Storage → Create → Neon (Postgres)** → connect it to the project (all environments). This adds `DATABASE_URL`.
4. **Add file storage.** **Storage → Create → Blob** → access **Private** → connect to the project. This adds `BLOB_READ_WRITE_TOKEN`.
5. **Add the remaining variables.** **Settings → Environment Variables**: `GOOGLE_GENERATIVE_AI_API_KEY`, `AI_MODEL`, `AUTH_SECRET` (and optionally `AI_DAILY_LIMIT`).

   **No Google key? Use Vercel AI Gateway instead** (this is how the live deployment is set up): set `AI_PROVIDER=gateway` and `AI_MODEL=google/gemini-3.6-flash`, and skip `GOOGLE_GENERATIVE_AI_API_KEY`. On Vercel the app signs in to the gateway with the deployment's own OIDC token, so no AI key is stored anywhere. Usage counts against the team's AI Gateway credits.

6. **Deploy.** The build runs `scripts/migrate.js` first, which creates all tables in Neon, then `next build`.
7. **Check it works.** Open `https://<project>.vercel.app/api/health`. You should see `{"ok":true,"database":"up","ai":"configured"}`.
8. **Create the test account.** Register `demo@sabaqnama.app` / `12345678` → **Explore the sample course** (done on the live site). Then create one real course and scan 2–3 real papers.
9. **Test from your phone on mobile data** (Appendix B). Put the live URL at the top of `README.md`.

After changing any environment variable: **Deployments → ⋯ → Redeploy** (running deployments don't pick up new values).

## Set spending safety

- Gemini: stay on the free tier (no billing account), so nothing is ever charged. The app's daily credits stop runaway use.
- Neon and Blob: free tiers. Check usage before the evaluation so nothing pauses or fills up.

## Troubleshooting

| Symptom                                              | Check                                                                                                                                  |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Build fails at "migrate"                             | `DATABASE_URL` is missing or wrong. Re-connect Neon to the project, then redeploy                                                      |
| `/api/health` → database down                        | Neon project paused (free tier wakes on request; wait 5 s and refresh). Check the Neon dashboard                                       |
| Scan says "AI is not configured"                     | `GOOGLE_GENERATIVE_AI_API_KEY` missing in **Production**. Add it, redeploy                                                             |
| Scan fails with "AI service did not respond"         | Free-tier rate limit (few requests per minute). Wait a minute and press **Retry** on the paper. Check `AI_MODEL` is a current model ID |
| Upload fails with "BLOB_READ_WRITE_TOKEN is missing" | Connect a Blob store to the project, redeploy                                                                                          |
| Page images don't load                               | Blob store is _Public_ but the app expects _Private_: set `BLOB_ACCESS=public` or recreate the store as Private                        |
| Login works locally but not live                     | `AUTH_SECRET` missing or shorter than 32 characters in Production                                                                      |
| Anything else                                        | Vercel → project → **Logs** (function logs show the server-side error message)                                                         |
