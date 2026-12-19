import Foundation

enum WidgetConstants {
    static let appGroup = "group.com.dailyenglishwidget.app"
    static let storageKey = "daily_english_widget_snapshot_v1"
    static let widgetKind = "DailyEnglishWidget"
    static let schemaVersion = 1
    static let urlScheme = "dailyenglishwidget"
    static let homeURL = URL(string: "dailyenglishwidget://")!
}

struct WidgetWordItem: Codable, Identifiable {
    let id: String
    let word: String
    let phonetic: String
    let partOfSpeech: String
    let meaningVi: String
    let exampleEn: String
    let topic: String
    let topicLabelEn: String
    let isLearned: Bool
    let isFavorite: Bool

    var deepLinkURL: URL {
        let encoded = id.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? id
        return URL(string: "\(WidgetConstants.urlScheme)://word/\(encoded)") ?? WidgetConstants.homeURL
    }
}

struct WidgetDaySet: Codable {
    let date: String
    let words: [WidgetWordItem]
}

struct WidgetStats: Codable {
    let learnedCount: Int
    let totalCount: Int
    let todayLearnedCount: Int
    let todayTotalCount: Int
    let streakDays: Int
}

struct WidgetSnapshotPayload: Codable {
    let schemaVersion: Int
    let generatedAt: String
    let activeDate: String
    let rotationIntervalHours: Int
    let dailySet: [WidgetWordItem]
    let upcomingSets: [WidgetDaySet]
    let stats: WidgetStats
}

enum SharedSnapshotReader {
    static func load() -> WidgetSnapshotPayload? {
        guard
            let defaults = UserDefaults(suiteName: WidgetConstants.appGroup),
            let jsonString = defaults.string(forKey: WidgetConstants.storageKey),
            let data = jsonString.data(using: .utf8)
        else {
            return nil
        }

        do {
            let payload = try JSONDecoder().decode(WidgetSnapshotPayload.self, from: data)
            guard payload.schemaVersion == WidgetConstants.schemaVersion else {
                return nil
            }
            return payload
        } catch {
            return nil
        }
    }
}

enum WidgetFallbackData {
    static let words: [WidgetWordItem] = [
        WidgetWordItem(
            id: "achieve",
            word: "achieve",
            phonetic: "/əˈtʃiːv/",
            partOfSpeech: "verb",
            meaningVi: "đạt được, hoàn thành",
            exampleEn: "She studied every evening to achieve her goal of fluency.",
            topic: "education",
            topicLabelEn: "Education",
            isLearned: false,
            isFavorite: false
        ),
        WidgetWordItem(
            id: "deadline",
            word: "deadline",
            phonetic: "/ˈdedlaɪn/",
            partOfSpeech: "noun",
            meaningVi: "hạn chót, thời hạn",
            exampleEn: "The deadline for this report is next Friday.",
            topic: "work",
            topicLabelEn: "Work",
            isLearned: false,
            isFavorite: false
        ),
        WidgetWordItem(
            id: "destination",
            word: "destination",
            phonetic: "/ˌdestɪˈneɪʃən/",
            partOfSpeech: "noun",
            meaningVi: "điểm đến",
            exampleEn: "Kyoto is a popular destination for travelers who love historic temples.",
            topic: "travel",
            topicLabelEn: "Travel",
            isLearned: false,
            isFavorite: false
        ),
        WidgetWordItem(
            id: "healthy",
            word: "healthy",
            phonetic: "/ˈhelθi/",
            partOfSpeech: "adjective",
            meaningVi: "khỏe mạnh, lành mạnh",
            exampleEn: "Getting eight hours of sleep is a healthy habit to keep.",
            topic: "health",
            topicLabelEn: "Health",
            isLearned: false,
            isFavorite: false
        ),
        WidgetWordItem(
            id: "innovation",
            word: "innovation",
            phonetic: "/ˌɪnəˈveɪʃən/",
            partOfSpeech: "noun",
            meaningVi: "sự đổi mới, sáng kiến công nghệ",
            exampleEn: "Medical innovation has made health tests faster and far less painful.",
            topic: "technology",
            topicLabelEn: "Technology",
            isLearned: false,
            isFavorite: false
        ),
    ]

    static let stats = WidgetStats(
        learnedCount: 0,
        totalCount: 500,
        todayLearnedCount: 0,
        todayTotalCount: 5,
        streakDays: 0
    )
}
