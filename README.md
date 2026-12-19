# Daily English Widget

Minimalist iPhone vocabulary app + native iOS Home Screen Widget (Small, Medium, Large) built with **React Native + Expo SDK 58**, **TypeScript**, **SQLite (`expo-sqlite`)**, **Zustand**, **Swift + SwiftUI**, **WidgetKit**, and **App Groups**.

## Features

- **500 CEFR B1 words** balanced across 8 topics (`Education`, `Work`, `Travel`, `Health`, `Technology`, `Environment`, `Communication`, `Daily Life`).
- **Daily 5-word learning deck** that strictly excludes already-learned words, balances across topics, supports swapping individual words, and refreshes unlearned slots.
- **Word details & offline audio** via `expo-speech` (`AVSpeechSynthesizer`) with US/UK accents and normal/slow playback speeds.
- **Progress tracking** with overall mastery (`X / 500`), per-topic breakdowns, streak counter, favorites, and daily history.
- **Native iOS WidgetKit extension (`targets/widget/`)**:
  - `systemSmall`: word, IPA phonetic, Vietnamese definition.
  - `systemMedium`: word, IPA phonetic, part of speech, Vietnamese definition, English example sentence.
  - `systemLarge`: today’s 5-word deck with learned/favorite indicators and per-row deep links.
  - Scheduled offline rotation via `TimelineProvider` + 3-day pre-buffered upcoming sets (~1 system reload per day after local midnight).
  - App Group sync (`group.com.dailyenglishwidget.app`) triggered automatically on learning/settings mutations.
  - Deep linking (`dailyenglishwidget://word/<id>`) straight into the word detail screen.

## Project Structure

```text
app.config.ts              # Bundle IDs, App Group, URL scheme, plugins
eas.json                   # EAS Build profiles (simulator, preview, production)
src/
  app/                     # Expo Router tabs (Today, Vocabulary, Progress, Widget) + word/[id]
  components/              # Minimalist reusable UI components + live widget preview
  theme/tokens.ts          # Neutral palette, spacing, typography (mirrored in SwiftUI)
  store/                   # Zustand stores & cross-store learning actions
  services/                # DailySetService, ProgressService, SpeechService, container
  data/
    db.ts                  # SQLite schema, migrations, safe upsert seeding
    repositories/          # Word, Progress, DailySet, Settings repositories
    seed/words/            # 8 modular B1 topic files (500 words total)
  shared/                  # App Group contract v1 & WidgetSyncService
  types/                   # Shared domain types
  utils/date.ts            # Local calendar date utilities (YYYY-MM-DD)
targets/widget/            # Native Swift + SwiftUI WidgetKit extension
  expo-target.config.js    # Target config & matching App Group entitlement
  Info.plist               # WidgetKit extension point configuration
  SharedModels.swift       # Codable models matching widgetContract.ts + fallback data
  WidgetTheme.swift        # SwiftUI design tokens matching src/theme/tokens.ts
  DailyEnglishProvider.swift
  DailyEnglishWidget.swift # @main WidgetBundle & StaticConfiguration
  Views/                   # Small, Medium, Large, and entry views
__tests__/                 # Jest test suites (real SQLite 3 via node:sqlite)
```

## Local Verification (Windows)

```powershell
npm run typecheck   # tsc --noEmit
npm test            # Jest (8 suites: config, dataset, SQLite, services, stores, widget sync, Swift contract)
npm run lint        # ESLint
npx expo-doctor     # Expo SDK health checks
```

## Cloud iOS Build with EAS Build (No macOS Required)

Because this project uses **Continuous Native Generation (CNG)** with `@bacons/apple-targets`, EAS Build generates the Xcode project, embeds `DailyEnglishWidget`, configures App Groups, and compiles Swift/SwiftUI in the cloud.

1. Copy `.env.example` to `.env` and fill in your 10-character Apple Developer Team ID:
   ```text
   APPLE_TEAM_ID=YOURTEAMID
   ```
2. Sign in to Expo and link the project:
   ```powershell
   npx eas-cli@latest login
   npx eas-cli@latest init
   ```
3. Run your iOS build (let EAS automatically register the widget bundle ID `com.dailyenglishwidget.app.widget` and App Group `group.com.dailyenglishwidget.app` when prompted):
   ```powershell
   # Internal physical iPhone build (TestFlight / ad-hoc)
   npx eas-cli@latest build --platform ios --profile preview

   # Or iOS Simulator build
   npx eas-cli@latest build --platform ios --profile simulator

   # Production App Store build
   npx eas-cli@latest build --platform ios --profile production
   ```

> **Note:** An active **Apple Developer Program** account is required to provision App Groups and install Widget Extensions on a physical iPhone.

## Physical iPhone QA Checklist

1. Install the EAS `preview` build on your iPhone and launch **Daily English** once so SQLite seeds all 500 B1 words and writes the initial snapshot to `group.com.dailyenglishwidget.app`.
2. Long-press the Home Screen → tap **Edit (+)** → **Add Widget** → search **Daily English** and add **Small**, **Medium**, and **Large**.
3. Verify typography, neutral light background, readability, and live today words across all 3 sizes.
4. Tap Small/Medium widgets and verify the app opens directly to that word’s detail screen (`dailyenglishwidget://word/<id>`).
5. Tap different rows in the Large widget and verify each row opens its exact word detail screen.
6. Mark a word as learned or star a favorite in the app and verify the widget reflects the update immediately via `reloadTimelines(ofKind:)`.
7. Test audio pronunciation (US/UK, Normal 1.0x / Slow 0.75x) in airplane mode to verify offline speech.
8. Change the rotation interval in the **Widget** tab and leave the app closed overnight to confirm scheduled offline rotation and midnight rollover from the 3-day buffer.
