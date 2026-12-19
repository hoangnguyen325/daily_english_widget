import SwiftUI
import WidgetKit

struct DailyEnglishWidgetEntryView: View {
    @Environment(\.widgetFamily) private var family
    let entry: DailyEnglishEntry

    var body: some View {
        Group {
            switch family {
            case .systemSmall:
                SmallWidgetView(entry: entry)
            case .systemMedium:
                MediumWidgetView(entry: entry)
            case .systemLarge:
                LargeWidgetView(entry: entry)
            default:
                MediumWidgetView(entry: entry)
            }
        }
        .containerBackground(WidgetTheme.background, for: .widget)
    }
}
