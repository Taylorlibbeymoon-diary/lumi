import SwiftUI
import UIKit
import LumiCore

/// Sunrise palette: coral, peach, golden yellow and sky blue on soft cream.
enum Theme {
    static let coral = Color(light: 0xF2705E, dark: 0xFF8C7A)
    static let peach = Color(light: 0xFFB38A, dark: 0xF5A47C)
    static let gold = Color(light: 0xF5B83D, dark: 0xF7C75C)
    static let sky = Color(light: 0x6FB7E9, dark: 0x82C4F0)
    static let leaf = Color(light: 0x7BBF8E, dark: 0x8FD0A1)

    static let cream = Color(light: 0xFFF8EE, dark: 0x1E1916)
    static let card = Color(light: 0xFFFFFF, dark: 0x2A231F)
    static let softFill = Color(light: 0xFCEBDD, dark: 0x3A2F29)
    static let ink = Color(light: 0x3B2F2A, dark: 0xF6EDE6)
    static let inkSoft = Color(light: 0x7D6C64, dark: 0xBFAFA5)

    static let sunrise = LinearGradient(colors: [peach, coral], startPoint: .topLeading, endPoint: .bottomTrailing)
    static let morning = LinearGradient(colors: [gold.opacity(0.35), peach.opacity(0.25), cream],
                                        startPoint: .top, endPoint: .bottom)

    static let corner: CGFloat = 24

    static func color(for type: MovementType) -> Color {
        switch type {
        case .strength: coral
        case .cardio: peach
        case .swim: sky
        case .walk: gold
        case .bikram: Color(light: 0xE8875B, dark: 0xF09A70)
        }
    }

    static func color(for level: Level) -> Color {
        switch level {
        case .gentle: sky
        case .steady: gold
        case .strong: coral
        }
    }
}

extension Color {
    /// A color that adapts to light and dark mode, from hex values.
    init(light: UInt32, dark: UInt32) {
        self.init(uiColor: UIColor { traits in
            let hex = traits.userInterfaceStyle == .dark ? dark : light
            return UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255,
                           green: CGFloat((hex >> 8) & 0xFF) / 255,
                           blue: CGFloat(hex & 0xFF) / 255,
                           alpha: 1)
        })
    }
}

// MARK: - Reusable styling

struct CardStyle: ViewModifier {
    func body(content: Content) -> some View {
        content
            .padding(20)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Theme.card, in: RoundedRectangle(cornerRadius: Theme.corner, style: .continuous))
            .shadow(color: Theme.coral.opacity(0.08), radius: 16, y: 6)
    }
}

extension View {
    func lumiCard() -> some View { modifier(CardStyle()) }

    /// Cream background that fills the screen.
    func lumiBackground() -> some View {
        background(Theme.cream.ignoresSafeArea())
    }
}

struct PrimaryButtonStyle: ButtonStyle {
    var color: Color = Theme.coral
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline)
            .foregroundStyle(.white)
            .padding(.vertical, 14)
            .frame(maxWidth: .infinity)
            .background(color, in: Capsule())
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.spring(duration: 0.25), value: configuration.isPressed)
    }
}

struct SoftButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.subheadline.weight(.semibold))
            .foregroundStyle(Theme.ink)
            .padding(.vertical, 10)
            .padding(.horizontal, 14)
            .frame(maxWidth: .infinity)
            .background(Theme.softFill, in: Capsule())
            .scaleEffect(configuration.isPressed ? 0.96 : 1)
            .animation(.spring(duration: 0.25), value: configuration.isPressed)
    }
}

/// A big friendly tap tile used by the check-in.
struct TapTile<Label: View>: View {
    var isSelected: Bool
    var tint: Color = Theme.coral
    var action: () -> Void
    @ViewBuilder var label: () -> Label

    var body: some View {
        Button(action: action) {
            label()
                .frame(maxWidth: .infinity, minHeight: 56)
                .padding(.vertical, 8)
                .padding(.horizontal, 6)
                .foregroundStyle(isSelected ? .white : Theme.ink)
                .background(isSelected ? AnyShapeStyle(tint) : AnyShapeStyle(Theme.card),
                            in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .strokeBorder(isSelected ? .clear : Theme.softFill, lineWidth: 1.5))
        }
        .buttonStyle(.plain)
        .sensoryFeedback(.selection, trigger: isSelected)
        .animation(.spring(duration: 0.3), value: isSelected)
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }
}

struct Chip: View {
    var text: String
    var color: Color
    var body: some View {
        Text(text)
            .font(.caption.weight(.semibold))
            .padding(.horizontal, 10)
            .padding(.vertical, 4)
            .foregroundStyle(color)
            .background(color.opacity(0.15), in: Capsule())
    }
}
