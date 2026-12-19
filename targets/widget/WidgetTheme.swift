import SwiftUI

/// Neutral design tokens mirrored from `src/theme/tokens.ts`.
enum WidgetTheme {
    static let background = Color(hex: 0xF8F8F7)
    static let surface = Color(hex: 0xFFFFFF)
    static let border = Color(hex: 0xE7E6E2)
    static let textPrimary = Color(hex: 0x141413)
    static let textSecondary = Color(hex: 0x666661)
    static let textTertiary = Color(hex: 0x9A9993)
    static let learned = Color(hex: 0x5E7A65)
    static let learnedSoft = Color(hex: 0xEAF0EB)
    static let favorite = Color(hex: 0xB7832F)
}

private extension Color {
    init(hex: UInt32, opacity: Double = 1.0) {
        let red = Double((hex >> 16) & 0xFF) / 255.0
        let green = Double((hex >> 8) & 0xFF) / 255.0
        let blue = Double(hex & 0xFF) / 255.0
        self.init(.sRGB, red: red, green: green, blue: blue, opacity: opacity)
    }
}
