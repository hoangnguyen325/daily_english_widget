# Daily English Widget — Workspace Instructions

This is **Daily English Widget**, a minimalist iPhone B1 English vocabulary app with a native iOS Home Screen Widget (`systemSmall`, `systemMedium`, `systemLarge`).

- **Repository:** `https://github.com/hoangnguyen325/daily_english_widget.git` (branch `main`)
- **Current status:** **Phases 1–7 code & local verification complete** (41/41 Jest tests, 20/20 `expo-doctor`, 0 TS/ESLint errors, Hermes iOS bundle export verified). Remaining operational step: cloud iOS build via EAS Build once the user supplies Expo login and Apple Developer `APPLE_TEAM_ID`.
- **Deep reference:** Read `docs/PROJECT_HANDOFF.md` for schema details, algorithms, phase history, test coverage, and build/QA steps. Read `README.md` for end-user setup.

## Locked Stack & Project Rules

- **Stack:** React Native (`0.88.2`) + Expo SDK 58 (`~58.1.4`), TypeScript (strict), Expo Router (`src/app/`), SQLite (`expo-sqlite`), Zustand (`^5.1.0`), `expo-speech`, Swift + SwiftUI + WidgetKit (`TimelineProvider`) via `@bacons/apple-targets` (CNG), App Groups.
- **Do not change the stack** without asking the user first.
- **No placeholder code or dummy widgets.** Every feature and widget view must be functional.
- **UI style:** Minimalist, neutral light palette (`#F8F8F7` background, `#FFFFFF` surface, `#141413` ink), generous whitespace, consistent across React Native and SwiftUI.
- **Environment:** Windows (no local macOS/Xcode/`swiftc`). Never create or commit `ios/` or `android/` manually — EAS Build generates them via Continuous Native Generation (CNG).
- **Expo SDK discipline:** Check `package.json` major version (`58`) and fetch `https://docs.expo.dev/versions/v58.0.0/` or `https://docs.expo.dev/llms.txt` before using unfamiliar Expo/RN APIs. Always use `npx expo install <package>` instead of `npm install <package>`. Run EAS CLI as `npx eas-cli@latest <command>`.

## Native Identifiers & Shared Contract (Single Source of Truth)

Defined in `app.config.ts` and mirrored in `src/shared/appIdentifiers.ts`, `targets/widget/expo-target.config.js`, and `targets/widget/SharedModels.swift`:

- Main App Bundle ID: `com.dailyenglishwidget.app`
- Widget Extension Bundle ID: `com.dailyenglishwidget.app.widget`
- App Group ID: `group.com.dailyenglishwidget.app`
- Widget Kind: `DailyEnglishWidget`
- Deep-link URL Scheme: `dailyenglishwidget://` (word detail: `dailyenglishwidget://word/<id>`)
- Shared UserDefaults Key: `daily_english_widget_snapshot_v1` (`schemaVersion: 1`, 64 KB cap)

## Architecture & File Map

| Layer | Path | Purpose |
| :--- | :--- | :--- |
| UI (Routes) | `src/app/` | Expo Router: `_layout.tsx`, `(tabs)/` (`index`, `vocabulary`, `progress`, `settings`), `word/[id].tsx` |
| UI (Components) | `src/components/` | `AudioButton`, `TopicChip`, `ProgressBar`, `WordRow`, `DailyWordCard`, `WidgetPreviewCard` |
| Theme | `src/theme/tokens.ts` | Neutral palette, spacing, radius, typography (mirrored in `targets/widget/WidgetTheme.swift`) |
| State | `src/store/` | `useVocabularyStore`, `useDailySetStore`, `useSettingsStore`, `learningActions.ts` |
| Services | `src/services/` | `DailySetService`, `ProgressService`, `SpeechService`, `container.ts` |
| Data & Seed | `src/data/` | `db.ts`, `repositories/` (4 repos), `seed/words/` (8 files = 500 B1 words) |
| Shared Sync | `src/shared/` | `appIdentifiers.ts`, `widgetContract.ts`, `widgetStorageBridge.ts`, `widgetSyncService.ts` |
| Domain / Utils | `src/types/`, `src/utils/` | `vocabulary.ts`, `learning.ts`, `date.ts` |
| Native Widget | `targets/widget/` | `expo-target.config.js`, `Info.plist`, `SharedModels.swift`, `WidgetTheme.swift`, `DailyEnglishProvider.swift`, `DailyEnglishWidget.swift`, `Views/` |
| Tests | `__tests__/` | 8 Jest suites + `helpers/inMemorySqlite.ts` (`node:sqlite`) |

## Critical Invariants & Solved Pitfalls

- **Safe re-seeding:** Always use `INSERT ... ON CONFLICT(id) DO UPDATE` on `words` — never `INSERT OR REPLACE`, which would trigger `ON DELETE CASCADE` and wipe `user_progress` and `daily_sets`.
- **Local calendar dates:** Always use `src/utils/date.ts` (`formatLocalDate`, `parseLocalDateKey`, `addDaysToDateKey`, `toLocalDateKeyFromIso`) — never `.toISOString().slice(0, 10)` (breaks UTC+7 morning dates).
- **SQLite booleans:** Always bind `0` or `1` integers, never JS booleans (`node:sqlite` rejects booleans).
- **TS ↔ Swift parity:** Keep `src/shared/widgetContract.ts` and `targets/widget/SharedModels.swift` field names identical, and keep `src/theme/tokens.ts` and `targets/widget/WidgetTheme.swift` colors identical. Verified by `__tests__/widgetSwiftContract.test.ts`.
- **Widget buffer ordering:** In `buildWidgetSnapshot`, always `await getOrCreateDailySet(date)` **before** calling `previewUpcomingSets` so today's words never overlap the 3-day upcoming buffer.
- **No Node imports in `src/`:** Keep `src/` Metro-safe. `node:sqlite`, `node:fs`, and `node:path` belong only in `__tests__/`.
- **React Compiler ESLint rule:** `react-hooks/set-state-in-effect` is active — derive view state during render or update state only inside async callbacks/event handlers.
- **Tests mock `expo-sqlite`:** `expo-sqlite/build/hooks.js` pulls in `expo-asset`, so DB tests mock `expo-sqlite` and execute real SQLite 3 queries via `node:sqlite` (`__tests__/helpers/inMemorySqlite.ts`).
- **Scope discipline:** Keep edits strictly inside this repository. Keep `npm run typecheck`, `npm test`, and `npm run lint` clean before finishing any task.

## Verification Commands

```powershell
npm run typecheck      # tsc --noEmit
npm test               # Jest (8 suites, 41 tests)
npm run lint           # ESLint (0 errors, 0 warnings)
npx expo-doctor        # 20/20 Expo SDK checks
npx expo export --platform ios --output-dir "$env:TEMP\dew-export-check"
```
