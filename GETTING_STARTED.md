# Family Meal Planner — Getting Started Guide

## Before you open VS Code

### Step 1 — Seed your Supabase database (5 min)

Open terminal, navigate to your outputs folder, and run:

```bash
# Install dependencies if you haven't
pip install requests openpyxl

# Edit seed_supabase.py first — fill in your SUPABASE_URL and SUPABASE_KEY
# (both are in your Supabase dashboard → Settings → API)
python3 seed_supabase.py
```

You should see "65/65 recipes seeded." Verify in Supabase → Table Editor → recipes.

---

### Step 2 — Create the Next.js project (5 min)

```bash
npx create-next-app@latest meal-planner \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --src-dir no \
  --import-alias "@/*"

cd meal-planner
```

When prompted, accept all defaults.

---

### Step 3 — Install dependencies

```bash
npm install @supabase/supabase-js @supabase/ssr
npm install date-fns        # date helpers (week math, formatting)
npm install lucide-react    # icons
```

---

### Step 4 — Copy the scaffold files

Copy everything from this folder INTO your `meal-planner/` project directory.
It will fill in:

```
meal-planner/
├── lib/
│   ├── supabase.ts          ← Supabase browser client
│   ├── supabase-server.ts   ← Supabase server client (for Server Components)
│   ├── types.ts             ← TypeScript types for all DB tables
│   └── suggestions.ts       ← Core meal suggestion algorithm
├── types/                   (already covered by lib/types.ts)
├── app/
│   ├── layout.tsx           ← Root layout with bottom nav
│   ├── page.tsx             ← Redirects to /plan
│   ├── globals.css          ← Tailwind base + custom vars
│   ├── plan/
│   │   └── page.tsx         ← Weekly planner (main screen)
│   ├── recipes/
│   │   └── page.tsx         ← Recipe library with filters
│   └── grocery/
│       └── page.tsx         ← Grocery list generator
└── components/
    ├── AvailabilityGrid.tsx ← Mon–Fri availability input
    ├── RecipeCard.tsx       ← Recipe display card
    ├── MealSlot.tsx         ← Single night slot (suggests + swap)
    └── BottomNav.tsx        ← Mobile nav bar
```

---

### Step 5 — Set up environment variables

Create `.env.local` in your project root:

```bash
# Get these from Supabase → Settings → API
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

---

### Step 6 — Run the dev server

```bash
npm run dev
```

Open http://localhost:3000 — you should see the weekly planner screen.

---

## Build order for Phase 1

Work through these screens in this order. Each one builds on the last.

| # | Screen | File | What to build |
|---|--------|------|---------------|
| 1 | Recipe Library | `app/recipes/page.tsx` | List all recipes, filter by protein + cook time |
| 2 | Availability Grid | `components/AvailabilityGrid.tsx` | Mon–Fri toggles for who's cooking |
| 3 | Weekly Planner | `app/plan/page.tsx` | Combine availability + suggestions |
| 4 | Meal Swap | `components/MealSlot.tsx` | Tap to replace a suggested recipe |
| 5 | Grocery List | `app/grocery/page.tsx` | Generate list from confirmed plan |

Start with #1 — it's pure data display with no logic, so you'll get something
visible immediately and learn the Supabase query pattern.

---

## Deploying to Vercel (when ready)

```bash
npm install -g vercel
vercel
```

Add your env vars in Vercel dashboard → Settings → Environment Variables.
Same two keys: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

---

## Adding a new recipe by URL (ongoing)

Run this from your local machine whenever you want to add to the library:

```bash
python3 add_recipe_by_url.py "https://www.example.com/some-recipe"
```

Then re-run `seed_supabase.py` with `--upsert` mode (or just add via the
app's recipe form once that's built in Phase 2).
