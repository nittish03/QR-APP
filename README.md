# QR Forge

An offline QR code generator for **iOS and Android**, built with **Expo + React Native + TypeScript**.

No internet, no backend, no tracking — everything runs locally on the device.

## Features

- Generate a QR code from any link or text
- 6 built-in color presets (foreground + background)
- 3 size options (180 / 240 / 300 px)
- **Save** the QR code to the device photo library
- **Share** the QR code via the native share sheet
- **History** of recently generated codes (kept on device)
- One-tap **Paste** from clipboard
- Modern dark UI

## Tech stack

- [Expo SDK 54](https://docs.expo.dev/) (managed workflow)
- React Native 0.81 / React 19
- [`react-native-qrcode-svg`](https://github.com/awesomejerry/react-native-qrcode-svg) for QR rendering
- `expo-media-library` to save to the photo gallery
- `expo-sharing` for the system share sheet
- `expo-file-system` to write the PNG to the cache before saving/sharing
- `@react-native-async-storage/async-storage` for the on-device history

## Project structure

```
qr-generator/
  App.tsx                  # Main screen
  app.json                 # Expo config (icons, plugins, permissions)
  src/
    theme.ts               # Colors, spacing, presets
    storage.ts             # AsyncStorage history helpers
    saveShare.ts           # Save-to-gallery + share helpers
    components/
      HistoryModal.tsx     # Bottom-sheet style history list
```

## Run it

Install dependencies (already done if you just scaffolded):

```bash
npm install
```

Start the dev server:

```bash
npm start
```

Then either:

- Press `i` to open the iOS simulator (requires Xcode)
- Press `a` to open an Android emulator (requires Android Studio)
- Or scan the QR code in the terminal with the **Expo Go** app on your phone

> **Note:** Saving to the photo library and the share sheet do not work in
> Expo Go for the iOS Simulator without photo permissions configured — they
> work on real devices and on the Android emulator out of the box.

## Build a standalone offline app

When you're ready to ship, use [EAS Build](https://docs.expo.dev/build/introduction/):

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build -p ios       # or: -p android
```

Once installed on a device, the app runs **completely offline** — there is no
network code anywhere in the project.

## Customize

- **Add more color presets:** edit `QR_PRESETS` in `src/theme.ts`.
- **Add more sizes:** edit `SIZE_OPTIONS` in `App.tsx`.
- **Logo in center:** pass `logo={require('./assets/icon.png')}` and
  `logoSize={48}` to the `<QRCode />` component in `App.tsx`.
- **Bigger history:** change `MAX_ITEMS` in `src/storage.ts`.

## License

MIT — do whatever you want.
