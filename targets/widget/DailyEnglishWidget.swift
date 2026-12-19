import SwiftUI
import WidgetKit

struct DailyEnglishWidget: Widget {
    let kind: String = WidgetConstants.widgetKind

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: DailyEnglishProvider()) { entry in
            DailyEnglishWidgetEntryView(entry: entry)
        }
        .configurationDisplayName("Daily English")
        .description("Learn 5 B1 English words daily right from your Home Screen.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

@main
struct DailyEnglishWidgetBundle: WidgetBundle {
    var body: some Widget {
        DailyEnglishWidget()
    }
}
