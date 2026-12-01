#!/usr/bin/env bash
# Creates a fresh Expo project and copies the FORGE source into it.
# Run from inside this folder:  bash setup.sh
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
APP="$HERE/../forge-app"
if [ -d "$APP" ]; then echo "Folder $APP already exists. Delete or rename it first."; exit 1; fi
echo "1/3  Creating Expo project (pick the option compatible with Expo Go if asked)…"
npx create-expo-app@latest "$APP" --template blank
cd "$APP"
echo "2/3  Installing FORGE's native modules at versions matched to your Expo SDK…"
npx expo install expo-camera expo-image-picker @react-native-async-storage/async-storage react-native-svg @expo/vector-icons
echo "3/3  Copying FORGE source…"
cp "$HERE/App.js" ./App.js
rm -rf ./src && cp -R "$HERE/src" ./src
cp "$HERE/app.json" ./app.json
echo
echo "Done. Start it with:"
echo "  cd \"$APP\" && npx expo start"
echo "Then scan the QR code with your iPhone camera to open FORGE in Expo Go."
