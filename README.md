# FORGE

**Train · fuel · recover.** FORGE is a strength-training and nutrition app. It covers macro tracking, a meal planner, meal prep, eating out, a recovery center and an AI coach.

## What's inside
| Folder | What it is |
|---|---|
| `web/` | The web app. It runs on its own site with FORGE accounts (Supabase), works as a home-screen app, and also runs inside Claude. |
| `supabase/` | Database setup and the `forge` server function that holds the Claude API key and runs the AI features. |
| `docs/LAUNCH.md` | **Step-by-step launch guide:** web app first, then the App Store. |
| `mobile/` | The iPhone/Android app, built with Expo (React Native). See [`mobile/README.md`](mobile/README.md) to run it with Expo Go. |

## Features
- **Today:** calorie ring and macros, morning weigh-in with a smoothed weight trend, adaptive expenditure estimate with weekly target check-ins, water tracker and food log.
- **Logging:** snap a meal (photo → macros), barcode scanner, nutrition-label reader, food search and saved foods.
- **Plan:** weekly meal plans built from your goals and favorite foods, with training-day and rest-day carbs, pre- and post-workout timing, recipes with cooking steps, swaps, a meal-prep guide and a grocery list.
- **Eat out:** Chipotle bowl builder plus macro-ranked orders from major chains; snap or describe any restaurant meal.
- **Train:** session logger, history, estimated-1RM progress.
- **Recover:** readiness score from sleep, soreness, stress, energy, fueling, training load and wearable data (recovery %, HRV, resting HR); tips to fuel tomorrow.
- **Coach:** AI chat that knows your goals, intake, check-ins and sessions.

## Launch it
Follow **[docs/LAUNCH.md](docs/LAUNCH.md)**.

## Quick start (mobile, for development)
```bash
cd mobile
bash setup.sh          # creates ../forge-app with matching Expo packages
cd ../forge-app && npx expo start
```
Scan the QR code with your iPhone camera to open the app in Expo Go. To turn on AI features, add a Claude API key in **Profile → Settings**.

## Notes
- No API keys or personal data are stored in this repository.
- Nutrition targets are estimates, not medical advice.
