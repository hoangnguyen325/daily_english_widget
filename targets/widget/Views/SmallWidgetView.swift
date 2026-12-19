import SwiftUI
import WidgetKit

struct SmallWidgetView: View {
    let entry: DailyEnglishEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .center) {
                Text(entry.currentWord.topicLabelEn.uppercased())
                    .font(.system(size: 9, weight: .semibold))
                    .tracking(0.5)
                    .foregroundColor(WidgetTheme.textTertiary)
                    .lineLimit(1)

                Spacer(minLength: 4)

                Text("\(entry.activeIndex + 1)/\(max(1, entry.dailyWords.count))")
                    .font(.system(size: 10, weight: .semibold))
                    .foregroundColor(WidgetTheme.textTertiary)
            }

            Spacer(minLength: 2)

            VStack(alignment: .leading, spacing: 2) {
                HStack(spacing: 4) {
                    Text(entry.currentWord.word)
                        .font(.system(size: 21, weight: .bold))
                        .foregroundColor(WidgetTheme.textPrimary)
                        .lineLimit(1)
                        .minimumScaleFactor(0.72)

                    if entry.currentWord.isLearned {
                        Circle()
                            .fill(WidgetTheme.learned)
                            .frame(width: 6, height: 6)
                    }
                }

                Text(entry.currentWord.phonetic)
                    .font(.system(size: 11, weight: .regular))
                    .foregroundColor(WidgetTheme.textSecondary)
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
            }

            Spacer(minLength: 2)

            Text(entry.currentWord.meaningVi)
                .font(.system(size: 12, weight: .medium))
                .foregroundColor(WidgetTheme.textPrimary)
                .lineLimit(2)
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .widgetURL(entry.currentWord.deepLinkURL)
    }
}
