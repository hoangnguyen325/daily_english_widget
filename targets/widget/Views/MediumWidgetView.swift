import SwiftUI
import WidgetKit

struct MediumWidgetView: View {
    let entry: DailyEnglishEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .center) {
                Text("\(entry.currentWord.topicLabelEn.uppercased()) · \(entry.currentWord.partOfSpeech)")
                    .font(.system(size: 10, weight: .semibold))
                    .tracking(0.4)
                    .foregroundColor(WidgetTheme.textTertiary)
                    .lineLimit(1)

                Spacer(minLength: 8)

                Text("\(entry.activeIndex + 1)/\(max(1, entry.dailyWords.count))")
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundColor(WidgetTheme.textTertiary)
            }

            HStack(alignment: .firstTextBaseline, spacing: 8) {
                Text(entry.currentWord.word)
                    .font(.system(size: 22, weight: .bold))
                    .foregroundColor(WidgetTheme.textPrimary)
                    .lineLimit(1)
                    .minimumScaleFactor(0.75)

                Text(entry.currentWord.phonetic)
                    .font(.system(size: 12, weight: .regular))
                    .foregroundColor(WidgetTheme.textSecondary)
                    .lineLimit(1)

                if entry.currentWord.isLearned {
                    Spacer(minLength: 2)
                    Image(systemName: "checkmark.circle.fill")
                        .font(.system(size: 13))
                        .foregroundColor(WidgetTheme.learned)
                }
            }

            Text(entry.currentWord.meaningVi)
                .font(.system(size: 14, weight: .medium))
                .foregroundColor(WidgetTheme.textPrimary)
                .lineLimit(1)

            Rectangle()
                .fill(WidgetTheme.border)
                .frame(height: 1)
                .padding(.vertical, 1)

            Text(entry.currentWord.exampleEn)
                .font(.system(size: 12, weight: .regular))
                .foregroundColor(WidgetTheme.textSecondary)
                .lineLimit(2)
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .widgetURL(entry.currentWord.deepLinkURL)
    }
}
