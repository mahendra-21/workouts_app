# FitTrack: Build Prompt

Paste everything below the line into Claude Code (or any coding agent) to build the app.

---

## ROLE
You are a senior mobile engineer and product designer. Build **FitTrack**, a production-quality, offline-first mobile fitness app for iOS and Android. It has visual workouts, an exercise picker, progress tracking, and smart daily suggestions. Work in milestones, run the app and tests after each one, and commit after each milestone. Don't ask questions unless you are truly blocked. Make sensible decisions and note them in `DECISIONS.md`.

## TECH STACK
- React Native + Expo (SDK latest), TypeScript strict mode, Expo Router
- State: Zustand. Persistence: `expo-sqlite` with Drizzle ORM and migrations
- Charts and visuals: `react-native-svg` + `victory-native` (or `@shopify/react-native-skia`)
- Animation: `react-native-reanimated` + `lottie-react-native`
- Notifications: `expo-notifications`. Haptics: `expo-haptics`. Keep-awake: `expo-keep-awake`
- Health sync (phase 2): Apple HealthKit and Health Connect via `react-native-health` / `react-native-health-connect`
- Testing: Jest + React Native Testing Library; Maestro for 3 end-to-end flows
- No backend required for v1. Everything works offline. Structure the data layer behind repository interfaces so a cloud sync can be added later.

## PRODUCT GOALS
1. Open the app and know what to do today within 3 seconds.
2. Log a set in 2 taps or fewer during a workout.
3. See progress visually (charts, body heatmap, streaks), not only numbers.
4. Get honest, explainable suggestions (progressive overload, recovery, variety).

## CORE FEATURES

### 1. Onboarding (4 screens, skippable)
- Goal: build muscle / lose fat / get stronger / endurance / general fitness
- Experience: beginner / intermediate / advanced
- Equipment: bodyweight, dumbbells, barbell, kettlebell, bands, machines, full gym (multi-select)
- Schedule: days per week (2–6) and preferred session length (20 / 30 / 45 / 60 min)
- Optional: height, weight, age, units (kg/lb, cm/ft). Show a "Why we ask" note on each.
- Generate an initial weekly plan from the answers (see Suggestion Engine).

### 2. Exercise Library and Picker (key requirement)
- Bundle **at least 150 exercises** as local JSON. Use a public-domain or permissively licensed dataset (e.g. `free-exercise-db`, Unlicense) and record the license in `/docs/ATTRIBUTIONS.md`.
- Each exercise: id, name, primary muscles, secondary muscles, equipment, difficulty, mechanic (compound/isolation), force type (push/pull/legs/core), step-by-step instructions, common mistakes, tips, image/animation asset, MET value.
- **Picker UI:**
  - Search bar with fuzzy matching, plus filter chips for muscle group, equipment, difficulty, and type
  - A **tappable body map** (SVG front/back silhouette): tap a muscle to filter exercises for it
  - Grid/list toggle with thumbnails; favorites (heart); "Recently used" row
  - Multi-select with a sticky bottom bar ("Add 4 exercises") that adds them to a workout or routine
  - Exercise detail sheet: looping animation or image, muscles highlighted on a body diagram, instructions, your personal best, and a history mini-chart
  - **Custom exercise creator**: name, muscles, equipment, optional photo
- Replace or swap: during a workout, "Swap exercise" suggests alternatives that hit the same muscle with the equipment the user has.

### 3. Workout Builder and Routines
- Create a routine: name, ordered exercises, target sets, reps or time, rest time, notes
- Drag-to-reorder, supersets (group exercises), duplicate, archive
- Templates: Push/Pull/Legs, Upper/Lower, Full Body 3x, 5x5, HIIT 20 min, Home no-equipment, Mobility
- Quick workout: pick exercises on the fly and start immediately

### 4. Active Workout Mode (the most important screen)
- Large, thumb-friendly UI. Works one-handed. Dark mode friendly.
- Per exercise: previous performance shown inline ("Last time: 60 kg × 8"), set rows with weight, reps, RPE (optional), a check button, and a +/- stepper
- Auto-fill the next set from the last one. Tapping the check starts the **rest timer** (circular countdown, +15s/−15s, haptic and sound at end, runs in the background and posts a notification)
- Warm-up set generator. Set types: normal, warm-up, drop, failure.
- Timed exercises (planks, cardio) use a stopwatch or interval timer (work/rest/rounds) with a visual ring
- Top bar: elapsed time, total volume, sets done. Keep the screen awake.
- **Live PR detection**: confetti and a badge when the user beats a weight, reps, or estimated-1RM record
- Finish screen: summary card (duration, volume, PRs, muscles worked heatmap), an effort rating (1–5), notes, and a share-as-image button
- Auto-save every set so a crash or app kill loses nothing. Offer "Resume workout" on relaunch.

### 5. Visual Tracking and Progress
- **Home dashboard:** today's plan card, weekly ring (workouts done vs. goal), streak flame, quick-start button, and a "Recovery" muscle status strip
- **Charts:**
  - Per-exercise: estimated 1RM line, volume bars, best set over time (range 1M / 3M / 6M / 1Y / All)
  - Weekly volume per muscle group (stacked bar)
  - Workout frequency **calendar heatmap** (GitHub-style)
  - Body weight and body measurements line charts with a trend line
- **Muscle heatmap:** front/back body SVG coloured by recent training load (cold → hot) so imbalances are obvious
- Personal records board with dates
- Achievements/badges: first workout, 7-day streak, 100 sets, 10k kg lifetime volume, etc.
- Weekly recap screen every Sunday: highlights, PRs, and one thing to improve
- Progress photos (local only) with a side-by-side slider comparison

### 6. Smart Suggestions (rules-based, explainable)
Implement as a pure TypeScript module (`/src/engine`) with unit tests. Every suggestion has a visible **"Why?"** line.
- **Today's workout:** pick the routine or split day that best matches the schedule, the muscles that are recovered, and time available. Offer "Shorter version" and "Different focus" buttons.
- **Progressive overload:** after each session, propose next-time targets (e.g. hit the top of the rep range on all sets → +2.5 kg; missed reps twice → hold or deload 10%)
- **Recovery model:** per muscle group, estimate fatigue from recent volume × intensity, with a recovery window of 48–72h. Warn on training a muscle that is still "red."
- **Balance check:** flag if push:pull volume is skewed over 2+ weeks, or if legs are under-trained
- **Plateau detection:** no 1RM progress in 4 weeks → suggest a deload, a rep-range change, or an exercise variation
- **Variety:** suggest swapping a stale exercise (same movement for 8+ weeks)
- **Consistency nudges:** smart reminders at the user's usual workout time. If the streak is at risk, send a gentle nudge. Never spam: max 1 per day, and quiet hours are respected.
- Design the engine behind an interface so an LLM-backed coach can plug in later (phase 3) without UI changes.

### 7. Additional Tracking
- Cardio logging: type, duration, distance, pace, calories (MET-based estimate)
- Body metrics: weight, body fat %, waist, chest, arms, thighs
- Water intake quick-add and sleep/energy check-in (optional 1-tap daily). Correlate sleep with performance in insights.
- Notes and tags on any workout

### 8. Settings and Data
- Units, theme (light/dark/system), rest-timer defaults, sounds/haptics, reminders, week start day
- **Export/import** all data as JSON and CSV. Backups are never locked in.
- Delete all data. Privacy-first: no account, no analytics by default, and an opt-in toggle if analytics is added.

## DESIGN SYSTEM
- Modern, energetic and clean. Bold numerals, generous spacing, 16–20 px corner radius, 44 px minimum touch targets.
- Palette: deep navy background (`#0B1020`) in dark mode; accent gradient lime (`#C6FF3D`) → teal (`#19D3B5`); warm orange for streaks/PRs; red→amber→green for recovery. Also provide a complete light theme.
- Typography: Inter (or SF/Roboto fallback); tabular numerals for set tables.
- Bottom tab bar: **Today · Workouts · Library · Progress · Profile**, with a floating "Start" button.
- Motion: subtle spring transitions, a ring-fill animation on set completion, confetti on PRs. Respect "Reduce Motion."
- Accessibility: WCAG AA contrast, screen-reader labels, dynamic type, and colour is never the only signal (patterns or icons on the heatmaps).
- Empty states with illustrations and one clear call to action. Skeleton loaders. Friendly error messages.

## DATA MODEL (SQLite)
`user_profile`, `exercise`, `exercise_muscle`, `routine`, `routine_exercise`, `workout_session`, `workout_exercise`, `workout_set` (weight, reps, rpe, type, completed_at), `cardio_entry`, `body_metric`, `personal_record`, `achievement`, `reminder`, `settings`.
Index on `(exercise_id, completed_at)` for history queries. Write versioned migrations. Store weights internally in kg and convert for display.

## PROJECT STRUCTURE
```
/app            Expo Router screens (tabs, modals, workout/[id])
/src/components UI kit (Button, Card, Ring, SetRow, BodyMap, Chart wrappers)
/src/features   onboarding, library, routines, workout, progress, settings
/src/engine     suggestions, recovery, overload, 1RM formulas (pure TS, tested)
/src/db         schema, migrations, repositories, seed
/src/data       exercises.json, templates.json
/src/theme      tokens, light/dark
/docs           ATTRIBUTIONS.md, DECISIONS.md, ARCHITECTURE.md
```

## MILESTONES (build in this order; each must run on a device or emulator)
1. **Foundation:** Expo + TS + Router, theme, tab shell, SQLite and migrations, seed the exercise data
2. **Library and Picker:** search, filters, body-map filter, detail sheet, favorites, custom exercise
3. **Routines and Builder:** create/edit/reorder/superset, templates
4. **Active Workout:** set logging, rest timer, background timer and notifications, resume, PR detection, summary
5. **Progress:** dashboard, exercise charts, calendar heatmap, muscle heatmap, PR board, body metrics
6. **Suggestion Engine:** recovery, overload, balance, plateau, "Why?" explanations, onboarding plan generator
7. **Polish:** reminders, achievements, weekly recap, export/import, accessibility pass, empty/error states, app icon and splash
8. **Hardening:** unit tests for the engine (≥90% coverage), 3 Maestro flows (onboarding → first workout; build routine → log workout; view progress), performance pass (60 fps lists with 500+ sessions of seeded data)

## ACCEPTANCE CRITERIA
- Cold start under 2 s on a mid-range phone; no network needed for any core feature
- A full 5-exercise workout can be logged in under 90 s of interaction
- Killing the app mid-workout loses no data
- Suggestions always show a reason, and change sensibly when the history changes (covered by tests)
- Charts render correctly with 0, 1 and 1000+ data points
- Lint and type-check clean; no `any` in `/src/engine`
- README with setup, run, build (EAS) and test commands

## IMPROVEMENTS TO CONSIDER (after v1, in this order)
1. Apple Health / Health Connect sync (steps, heart rate, workouts)
2. Apple Watch / Wear OS companion for rest timer and set logging
3. Home-screen widgets (today's workout, streak)
4. AI coach: natural-language "build me a 30-min dumbbell leg day," form tips, and weekly review, using the same engine interface
5. Optional cloud account with sync, plus social features (friends, challenges, shareable workout cards)
6. Video demos for exercises and form-check tips
7. Nutrition basics: calories/protein logging with barcode scan
8. Periodisation: multi-week programs with auto deloads
9. Localization (start with Hindi, Spanish and German)

## OUTPUT RULES
- Deliver working code, not pseudocode. Keep commits small and meaningful.
- After each milestone, run the app, summarize what works and what's next in 3 lines, and continue.
- If the exercise dataset lacks images for some items, generate clean SVG placeholders with the target muscle highlighted rather than leaving blanks.
