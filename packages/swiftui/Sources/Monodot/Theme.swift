import SwiftUI
import UIKit

public enum MonodotMode { case dark, light }

/// Colours for one mode. Every value comes from the generated token files (Tokens/).
public struct MonodotColors {
    public let bg, surface, surface2, ink, ink2, ink3, line, lineStrong, accent, onAccent, accentText, accentSoft, inverse, onInverse, focus, scrim: Color
    public let buttonBorderSecondary, toggleTrackOn, toggleTrackOff, toggleThumbOn, toggleThumbOff, checkboxChecked, checkboxMark, checkboxBorder: Color
    public let progressTrack, progressFill, inputBg, inputBorder, inputBorderError, badgeBg, listDivider, cardBg: Color

    public static let dark = MonodotColors(
        bg: Color(uiColor: MonodotDark.colorBg), surface: Color(uiColor: MonodotDark.colorSurface), surface2: Color(uiColor: MonodotDark.colorSurface2),
        ink: Color(uiColor: MonodotDark.colorInk), ink2: Color(uiColor: MonodotDark.colorInk2), ink3: Color(uiColor: MonodotDark.colorInk3),
        line: Color(uiColor: MonodotDark.colorLine), lineStrong: Color(uiColor: MonodotDark.colorLineStrong), accent: Color(uiColor: MonodotDark.colorAccent),
        onAccent: Color(uiColor: MonodotDark.colorOnAccent), accentText: Color(uiColor: MonodotDark.colorAccentText), accentSoft: Color(uiColor: MonodotDark.colorAccentSoft),
        inverse: Color(uiColor: MonodotDark.colorInverse), onInverse: Color(uiColor: MonodotDark.colorOnInverse), focus: Color(uiColor: MonodotDark.colorFocus), scrim: Color(uiColor: MonodotDark.colorScrim),
        buttonBorderSecondary: Color(uiColor: MonodotDark.componentButtonBorderSecondary), toggleTrackOn: Color(uiColor: MonodotDark.componentToggleTrackOn),
        toggleTrackOff: Color(uiColor: MonodotDark.componentToggleTrackOff), toggleThumbOn: Color(uiColor: MonodotDark.componentToggleThumbOn), toggleThumbOff: Color(uiColor: MonodotDark.componentToggleThumbOff),
        checkboxChecked: Color(uiColor: MonodotDark.componentCheckboxBgChecked), checkboxMark: Color(uiColor: MonodotDark.componentCheckboxMark), checkboxBorder: Color(uiColor: MonodotDark.componentCheckboxBorder),
        progressTrack: Color(uiColor: MonodotDark.componentProgressTrack), progressFill: Color(uiColor: MonodotDark.componentProgressFill), inputBg: Color(uiColor: MonodotDark.componentInputBg),
        inputBorder: Color(uiColor: MonodotDark.componentInputBorder), inputBorderError: Color(uiColor: MonodotDark.componentInputBorderError), badgeBg: Color(uiColor: MonodotDark.componentBadgeBg),
        listDivider: Color(uiColor: MonodotDark.componentListDivider), cardBg: Color(uiColor: MonodotDark.componentCardBg))

    public static let light = MonodotColors(
        bg: Color(uiColor: MonodotLight.colorBg), surface: Color(uiColor: MonodotLight.colorSurface), surface2: Color(uiColor: MonodotLight.colorSurface2),
        ink: Color(uiColor: MonodotLight.colorInk), ink2: Color(uiColor: MonodotLight.colorInk2), ink3: Color(uiColor: MonodotLight.colorInk3),
        line: Color(uiColor: MonodotLight.colorLine), lineStrong: Color(uiColor: MonodotLight.colorLineStrong), accent: Color(uiColor: MonodotLight.colorAccent),
        onAccent: Color(uiColor: MonodotLight.colorOnAccent), accentText: Color(uiColor: MonodotLight.colorAccentText), accentSoft: Color(uiColor: MonodotLight.colorAccentSoft),
        inverse: Color(uiColor: MonodotLight.colorInverse), onInverse: Color(uiColor: MonodotLight.colorOnInverse), focus: Color(uiColor: MonodotLight.colorFocus), scrim: Color(uiColor: MonodotLight.colorScrim),
        buttonBorderSecondary: Color(uiColor: MonodotLight.componentButtonBorderSecondary), toggleTrackOn: Color(uiColor: MonodotLight.componentToggleTrackOn),
        toggleTrackOff: Color(uiColor: MonodotLight.componentToggleTrackOff), toggleThumbOn: Color(uiColor: MonodotLight.componentToggleThumbOn), toggleThumbOff: Color(uiColor: MonodotLight.componentToggleThumbOff),
        checkboxChecked: Color(uiColor: MonodotLight.componentCheckboxBgChecked), checkboxMark: Color(uiColor: MonodotLight.componentCheckboxMark), checkboxBorder: Color(uiColor: MonodotLight.componentCheckboxBorder),
        progressTrack: Color(uiColor: MonodotLight.componentProgressTrack), progressFill: Color(uiColor: MonodotLight.componentProgressFill), inputBg: Color(uiColor: MonodotLight.componentInputBg),
        inputBorder: Color(uiColor: MonodotLight.componentInputBorder), inputBorderError: Color(uiColor: MonodotLight.componentInputBorderError), badgeBg: Color(uiColor: MonodotLight.componentBadgeBg),
        listDivider: Color(uiColor: MonodotLight.componentListDivider), cardBg: Color(uiColor: MonodotLight.componentCardBg))
}

/// Sizes that do not change between modes (read from the dark token file).
public enum MonodotSizes {
    public static let hitMin = MonodotDark.componentHitMin
    public static let buttonHeight = MonodotDark.componentButtonHeightMd
    public static let buttonHeightSm = MonodotDark.componentButtonHeightSm
    public static let buttonPaddingX = MonodotDark.componentButtonPaddingX
    public static let buttonRadius = MonodotDark.componentButtonRadius
    public static let buttonRadiusPrimary = MonodotDark.componentButtonRadiusPrimary
    public static let inputHeight = MonodotDark.componentInputHeight
    public static let inputRadius = MonodotDark.componentInputRadius
    public static let inputPaddingX = MonodotDark.componentInputPaddingX
    public static let cardRadius = MonodotDark.componentCardRadius
    public static let cardPadding = MonodotDark.componentCardPadding
    public static let toggleWidth = MonodotDark.componentToggleWidth
    public static let toggleHeight = MonodotDark.componentToggleHeight
    public static let checkboxSize = MonodotDark.componentCheckboxSize
    public static let checkboxRadius = MonodotDark.componentCheckboxRadius
    public static let badgeHeight = MonodotDark.componentBadgeHeight
    public static let listRowMinHeight = MonodotDark.componentListRowMinHeight
    public static let progressHeight = MonodotDark.componentProgressHeight
    public static let opacityDisabled = MonodotDark.opacityDisabled
    public static let opacityPressed = MonodotDark.opacityPressed
    public static let space1 = MonodotDark.space1, space2 = MonodotDark.space2, space3 = MonodotDark.space3, space4 = MonodotDark.space4
    public static let radiusMd = MonodotDark.radiusMd
}

private struct MonodotColorsKey: EnvironmentKey { static let defaultValue = MonodotColors.dark }
private struct MonodotIndicKey: EnvironmentKey { static let defaultValue = false }
public extension EnvironmentValues {
    var monodot: MonodotColors { get { self[MonodotColorsKey.self] } set { self[MonodotColorsKey.self] = newValue } }
    /// True for Indian-script locales: labels lose uppercase and tracking, lines get taller (like the web `lang` rules).
    var monodotIndic: Bool { get { self[MonodotIndicKey.self] } set { self[MonodotIndicKey.self] = newValue } }
}
public extension View {
    /// Put this on your root view. `indic: true` for hi, mr, te, ta, kn, ml, bn, gu, pa, or.
    func monodotTheme(_ mode: MonodotMode = .dark, indic: Bool = false) -> some View {
        self.environment(\.monodot, mode == .dark ? .dark : .light).environment(\.monodotIndic, indic)
            .preferredColorScheme(mode == .dark ? .dark : .light)
    }
}

public enum MDTextStyle {
    case displayXl, displayL, displayM, title, heading, body, bodyS, label, caption

    var family: String { switch self {
        case .displayXl: return MonodotDark.typeDisplayXlFontFamily; case .displayL: return MonodotDark.typeDisplayLFontFamily; case .displayM: return MonodotDark.typeDisplayMFontFamily
        case .title: return MonodotDark.typeTitleFontFamily; case .heading: return MonodotDark.typeHeadingFontFamily; case .body: return MonodotDark.typeBodyFontFamily
        case .bodyS: return MonodotDark.typeBodySFontFamily; case .label: return MonodotDark.typeLabelFontFamily; case .caption: return MonodotDark.typeCaptionFontFamily } }
    var size: CGFloat { switch self {
        case .displayXl: return MonodotDark.typeDisplayXlFontSize; case .displayL: return MonodotDark.typeDisplayLFontSize; case .displayM: return MonodotDark.typeDisplayMFontSize
        case .title: return MonodotDark.typeTitleFontSize; case .heading: return MonodotDark.typeHeadingFontSize; case .body: return MonodotDark.typeBodyFontSize
        case .bodyS: return MonodotDark.typeBodySFontSize; case .label: return MonodotDark.typeLabelFontSize; case .caption: return MonodotDark.typeCaptionFontSize } }
    var line: CGFloat { switch self {
        case .displayXl: return MonodotDark.typeDisplayXlLineHeight; case .displayL: return MonodotDark.typeDisplayLLineHeight; case .displayM: return MonodotDark.typeDisplayMLineHeight
        case .title: return MonodotDark.typeTitleLineHeight; case .heading: return MonodotDark.typeHeadingLineHeight; case .body: return MonodotDark.typeBodyLineHeight
        case .bodyS: return MonodotDark.typeBodySLineHeight; case .label: return MonodotDark.typeLabelLineHeight; case .caption: return MonodotDark.typeCaptionLineHeight } }
    var tracking: CGFloat { switch self {
        case .displayXl: return MonodotDark.typeDisplayXlLetterSpacing; case .displayL: return MonodotDark.typeDisplayLLetterSpacing; case .displayM: return MonodotDark.typeDisplayMLetterSpacing
        case .title: return MonodotDark.typeTitleLetterSpacing; case .heading: return MonodotDark.typeHeadingLetterSpacing; case .body: return MonodotDark.typeBodyLetterSpacing
        case .bodyS: return MonodotDark.typeBodySLetterSpacing; case .label: return MonodotDark.typeLabelLetterSpacing; case .caption: return MonodotDark.typeCaptionLetterSpacing } }
    var weight: CGFloat { switch self {
        case .displayXl: return MonodotDark.typeDisplayXlFontWeight; case .displayL: return MonodotDark.typeDisplayLFontWeight; case .displayM: return MonodotDark.typeDisplayMFontWeight
        case .title: return MonodotDark.typeTitleFontWeight; case .heading: return MonodotDark.typeHeadingFontWeight; case .body: return MonodotDark.typeBodyFontWeight
        case .bodyS: return MonodotDark.typeBodySFontWeight; case .label: return MonodotDark.typeLabelFontWeight; case .caption: return MonodotDark.typeCaptionFontWeight } }
    var isMono: Bool { self == .label || self == .caption }
    var isHeading: Bool { self == .title || self == .heading }
}

struct MDTextModifier: ViewModifier {
    let style: MDTextStyle; let secondary: Bool
    @Environment(\.monodot) private var c
    @Environment(\.monodotIndic) private var indic
    func body(content: Content) -> some View {
        let family = indic && style.isMono ? MonodotDark.fontSans : style.family
        let w: Font.Weight = style.weight >= 700 ? .bold : style.weight >= 500 ? .medium : .regular
        content.font(.custom(family, size: style.size).weight(w))
            .tracking(indic ? 0 : style.tracking)
            .lineSpacing(max(0, (indic ? style.size * 1.6 : style.line) - style.size))
            .textCase(style.isMono && !indic ? .uppercase : nil)
            .foregroundColor(secondary ? c.ink2 : c.ink)
            .accessibilityAddTraits(style.isHeading ? .isHeader : [])
    }
}
public extension View {
    /// Apply a Monodot type style: `Text("Battery").mdText(.label, secondary: true)`.
    func mdText(_ style: MDTextStyle = .body, secondary: Bool = false) -> some View { modifier(MDTextModifier(style: style, secondary: secondary)) }
}
