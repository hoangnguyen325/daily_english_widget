import SwiftUI
import WidgetKit

struct LargeWidgetView: View {
    let entry: DailyEnglishEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Link(destination: WidgetConstants.homeURL) {
                HStack(alignment: .firstTextBaseline) {
                    Text("Daily English")
                        .font(.system(size: 16, weight: .bold))
                        .foregroundColor(WidgetTheme.textPrimary)

                    Spacer()

                    Text("\(entry.stats.todayLearnedCount)/\(max(1, entry.dailyWords.count)) learned")
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundColor(WidgetTheme.textTertiary)
                }
            }

            Rectangle()
                .fill(WidgetTheme.border)
                .frame(height: 1)

            VStack(alignment: .leading, spacing: 9) {
                ForEach(entry.dailyWords.prefix(5)) { item in
                    Link(destination: item.deepLinkURL) {
                        HStack(alignment: .center, spacing: 10) {
                            if item.isLearned {
                                Image(systemName: "checkmark.circle.fill")
                                    .font(.system(size: 13))
                                    .foregroundColor(WidgetTheme.learned)
                            } else {
                                Circle()
                                    .strokeBorder(WidgetTheme.border, lineWidth: 1.5)
                                    .frame(width: 13, height: 13)
                            }

                            VStack(alignment: .leading, spacing: 1) {
                                HStack(alignment: .firstTextBaseline, spacing: 6) {
                                    Text(item.word)
                                        .font(.system(size: 14, weight: .semibold))
                                        .foregroundColor(WidgetTheme.textPrimary)
                                        .lineLimit(1)

                                    Text(item.phonetic)
                                        .font(.system(size: 11, weight: .regular))
                                        .foregroundColor(WidgetTheme.textTertiary)
                                        .lineLimit(1)
                                }

                                Text(item.meaningVi)
                                    .font(.system(size: 12, weight: .regular))
                                    .foregroundColor(WidgetTheme.textSecondary)
                                    .lineLimit(1)
                            }

                            Spacer(minLength: 4)

                            if item.isFavorite {
                                Image(systemName: "star.fill")
                                    .font(.system(size: 10))
                                    .foregroundColor(WidgetTheme.favorite)
                            }
                        }
                    }
                }
            }

            Spacer(minLength: 0)

            Rectangle()
                .fill(WidgetTheme.border)
                .frame(height: 1)

            HStack {
                Text("\(entry.stats.learnedCount) / \(entry.stats.totalCount) B1 mastered")
                    .font(.system(size: 11, weight: .medium))
                    .foregroundColor(WidgetTheme.textTertiary)

                Spacer()

                if entry.stats.streakDays > 0 {
                    Text("\(entry.stats.streakDays)d streak")
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundColor(WidgetTheme.favorite)
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}
