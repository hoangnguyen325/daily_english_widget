# Daily English Widget — Project Handoff Guide

Comprehensive onboarding reference for developers and AI agents starting a fresh conversation in this repository. For concise always-on rules, see [AGENTS.md](../AGENTS.md). For quick start and iOS QA instructions, see [README.md](../README.md).

---

## 1. Project Snapshot

- **Name:** Daily English Widget (`daily-english-widget`)
- **Remote:** `https://github.com/hoangnguyen325/daily_english_widget.git` (branch `main`)
- **Target platform:** iPhone (iOS 17+ WidgetKit target, CNG via `@bacons/apple-targets`)
- **Development host:** Windows 11 (no local macOS / Xcode / `swiftc`); cloud compilation uses **EAS Build**
- **Status:** **Phases 1–7 complete locally & pushed.** Next operational milestone is running the first cloud EAS iOS build after configuring Expo login and `APPLE_TEAM_ID`.

### Phase & Commit History

| Phase | Commit | Summary |
| :--- | :--- | :--- |
| Init | `1fed5d3` | Scaffolded Expo TypeScript template |
| Phase 1 | `007331f` | Expo SDK 58 setup, Expo Router, `app.config.ts` identifiers & App Groups, `eas.json`, Jest, ESLint |
| Phase 2 | `7158d30` | 500 CEFR B1 vocabulary entries across 8 topic files + dataset integrity tests |
| Phase 3 | `19bcb28` | SQLite schema/migrations, 4 repositories, `DailySetService`, `ProgressService`, `SpeechService`, Zustand stores |
| Phase 4 | `af15b66` | App Groups v1 snapshot contract, `ExtensionStorage` bridge, `WidgetSyncService`, 3-day upcoming buffer |
| Phase 5 | `2a66969` | Minimalist UI components, 4 tabs + `word/[id]` detail screen, offline audio, live widget preview, deep links |
| Phase 6 | `8a605b2` | Native Swift/SwiftUI WidgetKit extension (`targets/widget/`) for Small/Medium/Large + Swift contract test |
| Phase 7 | `3cdbbc4` | Installed `expo-font`, aligned SDK 58 patch versions, added `simulator` EAS profile, added `README.md` |

### Key Package Versions (`package.json`)

- `expo`: `~58.1.4` | `expo-router`: `~58.1.1` | `react`: `19.3.0` | `react-native`: `0.88.2`
- `expo-sqlite`: `~58.0.19` | `expo-speech`: `~58.0.4` | `expo-asset`: `~58.0.21` | `expo-font`: `~58.0.12`
- `@bacons/apple-targets`: `^5.0.0` | `@expo/vector-icons`: `^15.0.2` | `zustand`: `^5.1.0`
- `typescript`: `~6.0.3` | `jest`: `~30.5.2` | `jest-expo`: `~58.0.17` | `eslint`: `^9.0.0`

---

## 2. System Architecture

```text
Expo Router UI (src/app/, src/components/)
        │
        ▼
Zustand Stores & Coordinated Actions (src/store/)
        │
        ├──▶ Services (src/services/)
        │      - DailySetService (deterministic topic-balanced selection)
        │      - ProgressService (mastery stats, streaks, history)
        │      - SpeechService (expo-speech / AVSpeechSynthesizer)
        │      - container.ts (lazy DI + onDataMutated listener bus)
        │
        ├──▶ SQLite Data Layer (src/data/db.ts + repositories/)
        │      - Local DB: daily_english_widget.db (WAL, FK ON)
        │      - 500 B1 seed words (src/data/seed/words/*.ts)
        │
        └──▶ Shared Sync Layer (src/shared/widgetSyncService.ts)
               - Serializes WidgetSnapshotPayload v1 (JSON, <= 64 KB)
               - Writes to App Group UserDefaults via ExtensionStorage
               - Calls WidgetCenter.shared.reloadTimelines(ofKind: "DailyEnglishWidget")
                       │
                       ▼  (group.com.dailyenglishwidget.app)
Native WidgetKit Extension (targets/widget/)
  - DailyEnglishProvider (TimelineProvider + 3-day offline buffer)
  - Small / Medium / Large SwiftUI views
  - Deep links: dailyenglishwidget://word/<id>
```

---

## 3. SQLite Schema & Vocabulary Dataset

Database file: `daily_english_widget.db` (`SCHEMA_VERSION = 1`, `SEED_VERSION = 1`, `PRAGMA foreign_keys = ON`, `PRAGMA journal_mode = WAL`).

| Table | Primary Key | Columns & Constraints | Indexes |
| :--- | :--- | :--- | :--- |
| `words` | `id` | `id`, `word UNIQUE`, `phonetic`, `part_of_speech`, `meaning_vi`, `example_en`, `example_vi`, `topic`, `level DEFAULT 'B1'`, `sort_order` | `idx_words_topic`, `idx_words_sort_order` |
| `user_progress` | `word_id` (FK → `words.id` CASCADE) | `is_learned IN (0,1)`, `learned_at`, `is_favorite IN (0,1)`, `favorited_at`, `review_count DEFAULT 0`, `last_viewed_at` | `idx_user_progress_learned`, `idx_user_progress_favorite` |
| `daily_sets` | `(date, word_id)` (FK → `words.id` CASCADE) | `date` (`YYYY-MM-DD`), `word_id`, `position`, `created_at` | `idx_daily_sets_date_pos`, `idx_daily_sets_word_id` |
| `app_settings` | `key` | `key`, `value` (`seed_version`, `schema_version`, `widget_rotation_hours`, `speech_accent`, `speech_rate`, `daily_goal`) | PK only |

- **Seeding safety:** Uses `INSERT ... ON CONFLICT(id) DO UPDATE` inside one transaction whenever `seed_version` changes or `words` count is below `SEED_WORDS.length`. Never use `INSERT OR REPLACE` because it deletes and re-inserts rows, cascading into `user_progress` and `daily_sets`.
- **Boolean storage:** All flags are bound as integer `0` or `1`.

### 500 B1 Seed Word Distribution (`src/data/seed/words/`)

| File | Export | Topic ID | Count |
| :--- | :--- | :--- | ---: |
| `education.ts` | `educationWords` | `education` | 63 |
| `work.ts` | `workWords` | `work` | 63 |
| `travel.ts` | `travelWords` | `travel` | 63 |
| `health.ts` | `healthWords` | `health` | 63 |
| `technology.ts` | `technologyWords` | `technology` | 62 |
| `environment.ts` | `environmentWords` | `environment` | 62 |
| `communication.ts` | `communicationWords` | `communication` | 62 |
| `dailyLife.ts` | `dailyLifeWords` | `daily_life` | 62 |
| **Total** | `SEED_WORDS` | 8 topics | **500** |

Every entry has a stable slug `id`, American English IPA (`phonetic`), `partOfSpeech`, concise Vietnamese `meaningVi`, B1 `exampleEn` containing the headword, and Vietnamese `exampleVi`.

---

## 4. Core Business Logic & Algorithms

- **Daily 5-word selection (`src/services/dailySetService.ts`):**
  - `getOrCreateDailySet(date)` returns the persisted set if present; otherwise queries strictly unlearned words (`COALESCE(is_learned, 0) = 0`), prioritizing **fresh** unlearned words (never assigned in `daily_sets`) over **carryover** unlearned words (previously assigned, still unlearned).
  - `selectBalancedWords(candidates, count, seedKey)` hashes `seedKey` (FNV-1a) to rotate the starting topic daily, then selects round-robin across topics so today's 5 words span 5 distinct topics whenever possible.
  - Handles `< 5` remaining unlearned words and full mastery (`0` words, `isAllMastered: true`).
- **Swap & Regenerate:**
  - `swapWordInDailySet(date, wordId)` replaces a single slot in-place with an unlearned word not already in today's set.
  - `regenerateDailySet(date)` keeps words already marked `isLearned` in today's set and refills only unlearned slots (avoiding previous unlearned words when the pool permits).
- **Read-only 3-day buffer:** `previewUpcomingSets(startDate, 3)` simulates days `+1`, `+2`, `+3` without writing to `daily_sets` and excludes already-learned words, today's set, and earlier preview days.
- **Streak calculation (`src/services/progressService.ts`):** `calculateStreakDays` deduplicates local `YYYY-MM-DD` learned date keys and counts consecutive days backward from `today`, or from `yesterday` if today has no learned word yet.
- **Speech (`src/services/speechService.ts`):** Always calls `await Speech.stop()` before `Speech.speak()` with `useApplicationAudioSession: false` on iOS, configurable accent (`en-US`/`en-GB`), and rate (`1.0`/`0.75`).
- **Cross-store coordination (`src/store/learningActions.ts`):** `bootstrapApp` initializes SQLite, attaches `WidgetSyncService` to `onDataMutated`, hydrates all 3 Zustand stores in parallel, and pushes the initial snapshot. Mutations (`toggleWordLearned`, `toggleWordFavorite`, `swapWord`, `regenerateToday`, `updateSettings`) patch stores and automatically trigger widget sync. `recordWordViewed` increments `review_count` without reloading the widget timeline.

---

## 5. App Groups Contract & Native WidgetKit Extension

### Shared Identifiers

| Key | Value |
| :--- | :--- |
| Main App Bundle ID | `com.dailyenglishwidget.app` |
| Widget Bundle ID | `com.dailyenglishwidget.app.widget` |
| App Group ID | `group.com.dailyenglishwidget.app` |
| Widget Kind | `DailyEnglishWidget` |
| URL Scheme | `dailyenglishwidget` |
| UserDefaults Storage Key | `daily_english_widget_snapshot_v1` |

### JSON Payload v1 (`src/shared/widgetContract.ts` ↔ `targets/widget/SharedModels.swift`)

- `schemaVersion`: `1`
- `generatedAt`: ISO timestamp string
- `activeDate`: local `YYYY-MM-DD`
- `rotationIntervalHours`: `1 | 2 | 3 | 4 | 6` (default `3`)
- `dailySet`: `WidgetWordItem[]` (`id`, `word`, `phonetic`, `partOfSpeech`, `meaningVi`, `exampleEn`, `topic`, `topicLabelEn`, `isLearned`, `isFavorite`)
- `upcomingSets`: `{ date: string; words: WidgetWordItem[] }[]` (3 days)
- `stats`: `{ learnedCount, totalCount, todayLearnedCount, todayTotalCount, streakDays }`

### TimelineProvider Budget Strategy (`targets/widget/DailyEnglishProvider.swift`)

- Reads JSON string from `UserDefaults(suiteName: "group.com.dailyenglishwidget.app")`, falling back to 5 built-in B1 words (`WidgetFallbackData`) before first app launch.
- Resolves today's word list by matching local `YYYY-MM-DD` against `payload.activeDate`, then `payload.upcomingSets`, then `payload.dailySet`.
- Pre-generates timeline entries from `now` until next local midnight spaced by `rotationIntervalHours`, cycling through unlearned words first (while showing the full 5-word deck in `LargeWidgetView`).
- Uses reload policy `.after(nextMidnight + 5 min)` (~1 system reload per day, well inside Apple's daily budget, zero background app dependency).
- Note on Swift views: `SmallWidgetView` and `MediumWidgetView` use `.widgetURL(entry.currentWord.deepLinkURL)`. `LargeWidgetView` uses per-row SwiftUI `Link(destination: item.deepLinkURL)` plus a header link to `dailyenglishwidget://`.

---

## 6. Design Tokens & Navigation Routes

### Minimalist Theme (`src/theme/tokens.ts` ↔ `targets/widget/WidgetTheme.swift`)

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `background` | `#F8F8F7` | Screen & widget canvas |
| `surface` | `#FFFFFF` | Cards, tab bar, inputs |
| `border` | `#E7E6E2` | 1px hairline borders & dividers |
| `textPrimary` | `#141413` | Headings, vocabulary words, active accent |
| `textSecondary` | `#666661` | Phonetics, example translations, secondary labels |
| `textTertiary` | `#9A9993` | Metadata labels, inactive tab icons |
| `learned` / `learnedSoft` | `#5E7A65` / `#EAF0EB` | Learned badges & progress fills |
| `favorite` / `favoriteSoft` | `#B7832F` / `#F6EEDF` | Favorite stars & streak pill |

### Expo Router Routes (`src/app/`)

- `/(tabs)` (`index.tsx`): **Today** — goal bar, 1–5 selector, `DailyWordCard`, swap/refresh actions.
- `/(tabs)/vocabulary`: **Vocabulary** — English/Vietnamese search, topic & status chips, `FlatList` of `WordRow`.
- `/(tabs)/progress`: **Progress** — `X / 500` mastery card, 8-topic breakdown, Favorites / Daily History toggle.
- `/(tabs)/settings`: **Widget & Settings** — live Small/Medium/Large preview, rotation interval, App Group sync trigger, US/UK & speed audio controls, Home Screen setup guide.
- `/word/[id]`: **Word Detail** (target of `dailyenglishwidget://word/<id>`) — full definition, audio for word & example, review count, learned/favorite toggles, cold deep-link SQLite fallback.

---

## 7. Automated Test Suites (`__tests__/`)

All 8 suites (41 tests) pass with `npm test`:

1. `appConfig.test.ts` — verifies bundle IDs, App Group entitlement, URL scheme, plugins, and `extra`.
2. `appIdentifiers.test.ts` — verifies runtime JS identifiers match `app.config.ts`.
3. `seedVocabulary.test.ts` — validates 500 total words, 63/62 topic balance, uniqueness, slug IDs, IPA format, Vietnamese diacritics, example length & headword match, and widget text bounds.
4. `database.test.ts` — tests SQLite schema, idempotent seeding, safe re-seeding (`ON CONFLICT DO UPDATE`), filtering (incl. Vietnamese diacritics), independent toggles, topic aggregation, and settings sanitization via real SQLite 3 (`node:sqlite`).
5. `dailySetService.test.ts` — tests 5-word topic balance, non-repetition of learned words, near-completion/mastery edge cases, swap, regenerate (preserving learned words), and read-only 3-day preview.
6. `progressAndStores.test.ts` — tests streak edge cases, mocked `expo-speech` ordering/options, Zustand stores, and `learningActions` cross-store sync.
7. `widgetSync.test.ts` — tests v1 payload validity, byte size < 64 KB, non-overlapping 3-day buffer, native bridge write + reload, graceful non-iOS fallback, and mutation-triggered auto-sync.
8. `widgetSwiftContract.test.ts` — verifies TS ↔ Swift parity for App Group, storage key, widget kind, schema version, URL scheme, every `Codable` field, `TimelineProvider`, `WidgetBundle`, and all 3 widget families.

---

## 8. What Remains (Cloud Build & Device QA)

Because Windows cannot generate `ios/` or compile Swift locally, the following steps require your Expo and Apple Developer accounts:

1. Copy `.env.example` to `.env` and set `APPLE_TEAM_ID=<10-char Team ID>`.
2. Run:
   ```powershell
   npx eas-cli@latest login
   npx eas-cli@latest init
   npx eas-cli@latest build --platform ios --profile preview     # physical iPhone
   # or: npx eas-cli@latest build --platform ios --profile simulator
   ```
3. Follow the 8-item physical iPhone QA checklist in `README.md` (widget gallery, 3 sizes, deep links, mutation-driven reload, offline speech, overnight scheduled rotation & midnight rollover).
4. Optional first-build note: if EAS reports any Swift compiler warning/error (since Swift is compiled on macOS for the first time during EAS Build), paste the build log into a new conversation in this workspace to fix it immediately inside `targets/widget/`.
