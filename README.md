# 🌌 Galactic Chronicles

A dark, sci-fi themed **Twilight Imperium 4th Edition** game tracker for our friend
group. Log completed games, browse deep statistics, run a Milty draft, and track VP
live during a session — all free to host.

- **Frontend:** Next.js 14 + Tailwind CSS
- **Database:** Supabase (free PostgreSQL + Realtime)
- **Hosting:** Vercel (free)
- **Charts:** Recharts · **Map:** hand-drawn SVG hex grid

There is **no login system** — it's a private app for one group. Keep the web address
to yourselves. New players are added on the hidden `/admin` page.

---

## 🚀 Deploy it yourself (no coding experience needed)

You'll create 3 free accounts — **GitHub**, **Supabase**, **Vercel** — and copy-paste a
few values between them. Take it one step at a time; it takes about 20 minutes.

### Part 1 — Put the code on GitHub

1. Go to **https://github.com** and create a free account (or sign in).
2. Click the **+** in the top-right → **New repository**.
3. Name it `galactic-chronicles`, leave it **Public** or **Private**, click
   **Create repository**.
4. On the next page click **“uploading an existing file”**.
5. Drag the **entire contents** of the `galactic-chronicles` folder (all the files and
   the `src` folder) into the browser, then click **Commit changes**.
   - 💡 Don't upload the `node_modules` folder if you happen to have one — it's huge and
     not needed.

### Part 2 — Create the database (Supabase)

1. Go to **https://supabase.com** → **Start your project** → sign in with GitHub.
2. Click **New project**.
   - **Name:** `galactic-chronicles`
   - **Database Password:** click **Generate a password** and save it somewhere (you
     won't need it for the app, but keep it safe).
   - **Region:** pick the one closest to you.
   - Click **Create new project** and wait ~2 minutes for it to finish setting up.
3. In the left sidebar click **SQL Editor** → **New query**.
4. Open the file **`schema.sql`** from this project, copy **everything**, paste it into
   the editor, and click **Run** (bottom-right). You should see “Success”.
   - This creates all the tables and adds the 7 starting players
     (Chris, Jan, Mägge, Nici, Marino, Pascal, Alain).
5. Now get your keys: left sidebar → **Project Settings** (gear icon) → **API**.
   Keep this tab open — you'll copy two values in Part 3:
   - **Project URL** (looks like `https://abcdxyz.supabase.co`)
   - **anon public** key (a long string under *Project API keys*)
   - ✅ Both of these are safe to use in a website — they're protected by the database
     rules we just set up. (Do **not** use the `service_role` key.)

### Part 3 — Deploy the website (Vercel)

1. Go to **https://vercel.com** → **Sign Up** → continue with **GitHub**.
2. Click **Add New… → Project**, find your `galactic-chronicles` repository, click
   **Import**.
3. Before clicking Deploy, open the **Environment Variables** section and add these two
   (copy the values from the Supabase API tab in Part 2):

   | Name | Value |
   |------|-------|
   | `NEXT_PUBLIC_SUPABASE_URL` | your **Project URL** |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your **anon public** key |

4. Click **Deploy** and wait ~1 minute. When it's done, click **Visit** to open your live
   app. 🎉

That's it — your Galactic Chronicles is live!

---

## 🧭 Using the app

- **Hall of Fame** (home) — leaderboard, faction win rates, totals.
- **Log Game** — the 4-step form to record a finished game (setup → map → scoring → end).
- **Players** — tap any commander for their full dossier and head-to-head records.
- **Flavour Stats** — The Diplomat, The Kingmaker, Faction Loyalty, longest games.
- **Milty Draft** — generate balanced slices, factions, and seating before a game.
- **Live Tracker** — start a session and tap +VP during the game; every phone that opens
  the same session updates live. Hit **Finalize → Log Game** to save it to history.
- **`/admin`** — add a new player when someone joins (type the address `…/admin`).

---

## 🛠️ Running it on your own computer (optional, for tinkering)

You need **Node.js 18+** installed (https://nodejs.org).

```bash
cd galactic-chronicles
npm install
cp .env.local.example .env.local      # then paste your Supabase URL + anon key into it
npm run dev                            # open http://localhost:3000
```

Until you add the two Supabase values the app still loads — it just shows a friendly
“database not connected” banner.

---

## 🧩 Adding more factions or fixing tile values

- Factions live in `src/lib/factions.ts`.
- System-tile reference values (used by the Milty draft) live in `src/lib/tiles.ts`.
- The map step accepts **any** tile code you type, so the tile list only needs to be
  “good enough” for the draft balancer.

---

## 🔒 A note on security

This app intentionally has no accounts: the Supabase rules allow anyone with your app
address to read and write. That's perfect for a trusted friend group. If you ever want
to lock it down, you can add Supabase Auth and tighten the policies in `schema.sql`.

For the glory of the Imperium. 🏆
