# FitTrack (Expo / React Native)

Mobile fitness app: exercise library with animated demos, workout and circuit/HIIT players, progress tracking, adaptive daily suggestions, and an AI coach.

## Run
```
npm install --legacy-peer-deps
npx expo start          # scan the QR code with Expo Go, or press i / a / w
npm test                # 21 unit tests for the engine and coach parsing
npm run typecheck
```
Build installable apps with EAS: `npx eas build --platform android|ios` (change the bundle ids in `app.json` first).

## Structure
- `src/engine` – pure logic: progressive overload, readiness, weekly plan with deload, streak/freeze, challenges, insights, circuit timeline.
- `src/data` – 118 exercises, animation poses, 20 templates.
- `src/db` – `Repo` interface. SQLite on native (`repo.native.ts`), localStorage on web (`repo.ts`).
- `src/store.ts` – zustand store and actions. `src/features` – workout player, picker, coach.
- `app/` – expo-router screens (tabs: Today, Library, Workout, Progress, Profile; plus circuit, plan, summary, onboarding, coach).

## AI coach
Profile > AI coach key: paste your own Anthropic API key. It is kept in the device secure store (localStorage on web) and sent only to `api.anthropic.com`. The model name is editable in Profile (default `claude-sonnet-5-5`).
The coach returns structured JSON. Exercise names are matched against the library and unknown ones are dropped. It gives general guidance, not medical advice.
**For a published app, do not ship users' keys or your own key in the client. Proxy requests through your own server** and replace the fetch in `src/features/coachCore.ts`.

## Status and limits
- Verified: type-check, 21 unit tests, web export, and browser smoke tests (onboarding, workout, circuit, library, coach with a mocked API, progress).
- NOT yet tested on a physical device or Expo Go. Expect some native-specific fixes (notifications, haptics, SQLite, share card, photos).
- The coach has only been tested against a mocked API response.
- Not included: Apple Health / Health Connect sync, watch app, rest-timer sounds (haptics and notifications only), cloud sync.
