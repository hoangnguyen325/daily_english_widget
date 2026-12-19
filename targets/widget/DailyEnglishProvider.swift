import Foundation
import WidgetKit

struct DailyEnglishEntry: TimelineEntry {
    let date: Date
    let currentWord: WidgetWordItem
    let dailyWords: [WidgetWordItem]
    let activeIndex: Int
    let stats: WidgetStats
    let activeDate: String
}

struct DailyEnglishProvider: TimelineProvider {
    func placeholder(in context: Context) -> DailyEnglishEntry {
        makeFallbackEntry(at: Date())
    }

    func getSnapshot(in context: Context, completion: @escaping (DailyEnglishEntry) -> Void) {
        if context.isPreview {
            completion(makeFallbackEntry(at: Date()))
            return
        }

        let now = Date()
        let todayKey = localDateKey(for: now)
        let payload = SharedSnapshotReader.load()
        let words = resolveWords(payload: payload, todayKey: todayKey)
        let stats = resolveStats(payload: payload, words: words)

        let entry = DailyEnglishEntry(
            date: now,
            currentWord: words.first ?? WidgetFallbackData.words[0],
            dailyWords: words,
            activeIndex: 0,
            stats: stats,
            activeDate: todayKey
        )
        completion(entry)
    }

    func getTimeline(
        in context: Context,
        completion: @escaping (Timeline<DailyEnglishEntry>) -> Void
    ) {
        let now = Date()
        let calendar = Calendar.current
        let todayKey = localDateKey(for: now)
        let payload = SharedSnapshotReader.load()

        let dailyWords = resolveWords(payload: payload, todayKey: todayKey)
        let stats = resolveStats(payload: payload, words: dailyWords)
        let intervalHours = max(1, min(12, payload?.rotationIntervalHours ?? 3))

        // Rotate across unlearned words first while keeping the full set visible in Large view.
        let rotationPool: [WidgetWordItem] = {
            let unlearned = dailyWords.filter { !$0.isLearned }
            return unlearned.isEmpty ? dailyWords : unlearned
        }()

        let startOfTomorrow = calendar.date(
            byAdding: .day,
            value: 1,
            to: calendar.startOfDay(for: now)
        ) ?? now.addingTimeInterval(24 * 3600)

        var entries: [DailyEnglishEntry] = []
        var cursorDate = now
        var step = 0

        while cursorDate < startOfTomorrow && step < 24 {
            let rotatedWord = rotationPool[step % rotationPool.count]
            let displayIndex = dailyWords.firstIndex(where: { $0.id == rotatedWord.id }) ?? (step % dailyWords.count)

            entries.append(
                DailyEnglishEntry(
                    date: cursorDate,
                    currentWord: rotatedWord,
                    dailyWords: dailyWords,
                    activeIndex: displayIndex,
                    stats: stats,
                    activeDate: todayKey
                )
            )

            step += 1
            guard let next = calendar.date(byAdding: .hour, value: intervalHours, to: cursorDate) else {
                break
            }
            cursorDate = next
        }

        if entries.isEmpty {
            entries.append(makeFallbackEntry(at: now))
        }

        // Reload once shortly after local midnight to consume ~1 reload/day from Apple's budget.
        let refreshDate = startOfTomorrow.addingTimeInterval(5 * 60)
        completion(Timeline(entries: entries, policy: .after(refreshDate)))
    }

    private func localDateKey(for date: Date) -> String {
        let components = Calendar.current.dateComponents([.year, .month, .day], from: date)
        let year = components.year ?? 2026
        let month = components.month ?? 1
        let day = components.day ?? 1
        return String(format: "%04d-%02d-%02d", year, month, day)
    }

    private func resolveWords(payload: WidgetSnapshotPayload?, todayKey: String) -> [WidgetWordItem] {
        guard let payload else {
            return WidgetFallbackData.words
        }

        if payload.activeDate == todayKey && !payload.dailySet.isEmpty {
            return payload.dailySet
        }

        if let buffered = payload.upcomingSets.first(where: { $0.date == todayKey && !$0.words.isEmpty }) {
            return buffered.words
        }

        if !payload.dailySet.isEmpty {
            return payload.dailySet
        }

        return WidgetFallbackData.words
    }

    private func resolveStats(payload: WidgetSnapshotPayload?, words: [WidgetWordItem]) -> WidgetStats {
        guard let payload else {
            return WidgetFallbackData.stats
        }
        return WidgetStats(
            learnedCount: payload.stats.learnedCount,
            totalCount: payload.stats.totalCount,
            todayLearnedCount: words.filter { $0.isLearned }.count,
            todayTotalCount: words.count,
            streakDays: payload.stats.streakDays
        )
    }

    private func makeFallbackEntry(at date: Date) -> DailyEnglishEntry {
        DailyEnglishEntry(
            date: date,
            currentWord: WidgetFallbackData.words[0],
            dailyWords: WidgetFallbackData.words,
            activeIndex: 0,
            stats: WidgetFallbackData.stats,
            activeDate: localDateKey(for: date)
        )
    }
}
