# FORGE — iPhone app (Expo / React Native)

FORGE is a strength-training and nutrition app. This folder is the native iPhone version, built with Expo.

## What's in it
- **Today**: calorie ring and macro bars, morning weigh-in with a smoothed weight trend, a measured expenditure estimate with weekly target check-ins, water tracker, today's plan and food log.
- **Logging**: Snap a meal (photo → calories and macros), live **camera barcode scanner** (Open Food Facts lookup, plus your own saved foods), nutrition-label reader, food search, custom foods.
- **Plan**: weekly meal plan built from your goals and food picks, with training-day and rest-day carbs, pre- and post-workout timing, recipes with cooking steps, swaps, a two-session meal-prep guide and a grocery list you can check off and share.
- **Eat out**: Chipotle bowl builder plus ranked orders from Chick-fil-A, Subway, Panda Express, CAVA, Starbucks and McDonald's; snap or describe any other restaurant meal.
- **Train**: session logger, history, estimated-1RM progress chart.
- **Recover**: readiness score from sleep, how you feel, yesterday's fueling and training load; morning check-in; tips to fuel tomorrow; a Coach-written recovery plan.
- **Coach**: AI chat that knows your goals, intake, check-in and sessions.

Data is stored on the phone (AsyncStorage).

## Run it on your iPhone (free, no Mac needed)
1. Install **Node.js** (LTS) on your computer (Mac or Windows) from nodejs.org.
2. On your iPhone, install **Expo Go** from the App Store.
3. In a terminal, from this folder:
   ```
   bash setup.sh
   cd ../forge-app
   npx expo start
   ```
   On Windows, use Git Bash for `setup.sh`, or run the three commands from the script by hand.
   If `create-expo-app` asks which SDK to use, pick the one compatible with **Expo Go**.
4. Keep your phone on the same Wi-Fi network as the computer. Scan the QR code with the iPhone Camera app and FORGE opens in Expo Go.

## Turn on the AI features
Snap a meal, label reading, restaurant estimates, Coach and recovery plans call Claude. Open **Profile → Settings** and paste an API key from console.anthropic.com. Usage is billed to that account. The key stays on your phone.
Barcode scanning uses the free Open Food Facts database and doesn't need a key.

> For personal testing only. Before you publish to the App Store, move the Claude calls to a small server of your own so the key isn't inside the app.

## Putting it on the App Store later
1. Join the Apple Developer Program.
2. Install EAS: `npm i -g eas-cli`, then run `eas login`.
3. Set `ios.bundleIdentifier` in `app.json` to your own reverse-domain ID.
4. Run `eas build -p ios`, then `eas submit -p ios`. EAS builds in the cloud, so you don't need a Mac.
5. Before you submit: add a backend for the AI key, plus accounts and cloud sync if you want people's data on more than one device. You'll also need a privacy policy, an app icon and screenshots.

## Files
- `App.js`: tab bar and app shell.
- `src/engine.js`: food database, targets, meal planner, weight trend, expenditure and readiness. Shared logic, no UI.
- `src/store.js`: on-device storage.
- `src/api.js`: Open Food Facts and Claude calls.
- `src/tools.js`: scanner, photo logging and food sheets.
- `src/ui.js` and `src/frame.js`: theme, components and charts.
- `src/screens/*`: one file per tab.
