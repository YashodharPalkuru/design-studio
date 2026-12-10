import SwiftUI

// MARK: Button

public enum MDButtonVariant { case primary, secondary, inverse, ghost }

private struct MDButtonBody: View {
    let configuration: ButtonStyleConfiguration; let variant: MDButtonVariant; let small: Bool
    @Environment(\.monodot) private var c
    @Environment(\.isEnabled) private var enabled
    var body: some View {
        let fill: Color = variant == .primary ? c.accent : variant == .inverse ? c.inverse : .clear
        let fg: Color = variant == .primary ? c.onAccent : variant == .inverse ? c.onInverse : c.ink
        let border: Color = variant == .secondary ? c.buttonBorderSecondary : variant == .ghost ? .clear : fill
        let radius = variant == .primary && !small ? MonodotSizes.buttonRadiusPrimary : MonodotSizes.buttonRadius
        let height = small ? MonodotSizes.buttonHeightSm : MonodotSizes.buttonHeight
        configuration.label
            .mdText(.label).foregroundColor(fg)
            .padding(.horizontal, variant == .ghost ? MonodotSizes.space3 : small ? MonodotSizes.space4 : MonodotSizes.buttonPaddingX)
            .frame(height: height)
            .background(RoundedRectangle(cornerRadius: radius).fill(fill))
            .overlay(RoundedRectangle(cornerRadius: radius).fill(fg.opacity(configuration.isPressed ? MonodotSizes.opacityPressed : 0)))
            .overlay(RoundedRectangle(cornerRadius: radius).stroke(border, lineWidth: 1))
            .opacity(enabled ? 1 : MonodotSizes.opacityDisabled)
            .frame(minWidth: MonodotSizes.hitMin, minHeight: MonodotSizes.hitMin) // 44 pt hit area
            .contentShape(Rectangle())
    }
}
/// `Button("Save") { }.buttonStyle(MDButtonStyle(.primary))`
public struct MDButtonStyle: ButtonStyle {
    let variant: MDButtonVariant; let small: Bool
    public init(_ variant: MDButtonVariant = .secondary, small: Bool = false) { self.variant = variant; self.small = small }
    public func makeBody(configuration: Configuration) -> some View { MDButtonBody(configuration: configuration, variant: variant, small: small) }
}

private struct MDIconButtonBody: View {
    let configuration: ButtonStyleConfiguration; let primary: Bool; let ghost: Bool
    @Environment(\.monodot) private var c
    @Environment(\.isEnabled) private var enabled
    var body: some View {
        let fg = primary ? c.onAccent : c.ink
        configuration.label.foregroundColor(fg)
            .frame(width: MonodotSizes.buttonHeight, height: MonodotSizes.buttonHeight)
            .background(Circle().fill(primary ? c.accent : .clear))
            .overlay(Circle().fill(fg.opacity(configuration.isPressed ? MonodotSizes.opacityPressed : 0)))
            .overlay(Circle().stroke(ghost ? .clear : primary ? c.accent : c.lineStrong, lineWidth: 1))
            .opacity(enabled ? 1 : MonodotSizes.opacityDisabled).contentShape(Circle())
    }
}
/// Icon-only button. `label` is read by VoiceOver.
public struct MDIconButton: View {
    let icon: Image; let label: String; let primary: Bool; let ghost: Bool; let action: () -> Void
    public init(_ icon: Image, label: String, primary: Bool = false, ghost: Bool = false, action: @escaping () -> Void) { self.icon = icon; self.label = label; self.primary = primary; self.ghost = ghost; self.action = action }
    public var body: some View {
        Button(action: action) { icon.font(.system(size: 20, weight: .light)) }
            .buttonStyle(MDIconStyle(primary: primary, ghost: ghost)).accessibilityLabel(label)
    }
}
private struct MDIconStyle: ButtonStyle {
    let primary: Bool; let ghost: Bool
    func makeBody(configuration: Configuration) -> some View { MDIconButtonBody(configuration: configuration, primary: primary, ghost: ghost) }
}

// MARK: Card, Badge, Chip, Divider

public struct MDCard<Content: View>: View {
    let label: String?; let value: String?; let live: Bool; let content: Content
    @Environment(\.monodot) private var c
    public init(label: String? = nil, value: String? = nil, live: Bool = false, @ViewBuilder content: () -> Content = { EmptyView() }) { self.label = label; self.value = value; self.live = live; self.content = content() }
    public var body: some View {
        VStack(alignment: .leading, spacing: MonodotSizes.space3) {
            if label != nil || live {
                HStack {
                    if let label { Text(label).mdText(.label, secondary: true) }
                    Spacer()
                    if live { Circle().fill(c.accent).frame(width: 8, height: 8).accessibilityLabel("Live") }
                }
            }
            if let value { Text(value).mdText(.displayL).lineLimit(1).minimumScaleFactor(0.4) }
            content
        }
        .padding(MonodotSizes.cardPadding).frame(maxWidth: .infinity, alignment: .leading)
        .background(RoundedRectangle(cornerRadius: MonodotSizes.cardRadius).fill(c.cardBg))
    }
}

public enum MDBadgeVariant { case neutral, outline, accent, inverse }
public struct MDBadge: View {
    let label: String; let variant: MDBadgeVariant
    @Environment(\.monodot) private var c
    public init(_ label: String, variant: MDBadgeVariant = .neutral) { self.label = label; self.variant = variant }
    public var body: some View {
        let fill: Color = variant == .accent ? c.accent : variant == .inverse ? c.inverse : variant == .neutral ? c.badgeBg : .clear
        let fg: Color = variant == .accent ? c.onAccent : variant == .inverse ? c.onInverse : c.ink
        let line: Color = variant == .outline ? c.lineStrong : fill
        Text(label).mdText(.caption).foregroundColor(fg).padding(.horizontal, MonodotSizes.space2).frame(height: MonodotSizes.badgeHeight)
            .background(Capsule().fill(fill)).overlay(Capsule().stroke(line, lineWidth: 1))
    }
}

public struct MDChip: View {
    let label: String; let selected: Bool; let action: (() -> Void)?; let onRemove: (() -> Void)?
    @Environment(\.monodot) private var c
    public init(_ label: String, selected: Bool = false, action: (() -> Void)? = nil, onRemove: (() -> Void)? = nil) { self.label = label; self.selected = selected; self.action = action; self.onRemove = onRemove }
    public var body: some View {
        let fg = selected ? c.onInverse : c.ink
        HStack(spacing: MonodotSizes.space1) {
            Button { action?() } label: { Text(label).mdText(.bodyS).foregroundColor(fg).padding(.leading, MonodotSizes.space3).padding(.trailing, onRemove == nil ? MonodotSizes.space3 : 0).frame(height: 32) }
                .disabled(action == nil).accessibilityAddTraits(selected ? .isSelected : [])
            if let onRemove {
                Button(action: onRemove) { Image(systemName: "xmark").font(.system(size: 12)).foregroundColor(fg).frame(width: 28, height: 28) }
                    .accessibilityLabel("Remove \(label)")
            }
        }
        .background(Capsule().fill(selected ? c.inverse : .clear)).overlay(Capsule().stroke(selected ? c.inverse : c.lineStrong, lineWidth: 1))
        .frame(minHeight: MonodotSizes.hitMin)
    }
}

public struct MDDivider: View {
    let label: String?
    @Environment(\.monodot) private var c
    public init(_ label: String? = nil) { self.label = label }
    public var body: some View {
        HStack(spacing: MonodotSizes.space3) {
            Rectangle().fill(c.line).frame(height: 1)
            if let label { Text(label).mdText(.caption, secondary: true); Rectangle().fill(c.line).frame(height: 1) }
        }.padding(.vertical, MonodotSizes.space4).accessibilityElement(children: .combine)
    }
}

// MARK: Toggle, Checkbox

/// `Toggle("Wi-Fi", isOn: $on).toggleStyle(MDToggleStyle())`
public struct MDToggleStyle: ToggleStyle {
    public init() {}
    public func makeBody(configuration: Configuration) -> some View { MDToggleBody(configuration: configuration) }
}
private struct MDToggleBody: View {
    let configuration: ToggleStyleConfiguration
    @Environment(\.monodot) private var c
    @Environment(\.isEnabled) private var enabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    var body: some View {
        let on = configuration.isOn
        Button { configuration.isOn.toggle() } label: {
            HStack { configuration.label.mdText(); Spacer()
                ZStack(alignment: on ? .trailing : .leading) {
                    Capsule().fill(on ? c.toggleTrackOn : c.toggleTrackOff).overlay(Capsule().stroke(on ? c.toggleTrackOn : c.lineStrong, lineWidth: 1))
                    Circle().fill(on ? c.toggleThumbOn : c.toggleThumbOff).frame(width: 16, height: 16).padding(5)
                }.frame(width: MonodotSizes.toggleWidth, height: MonodotSizes.toggleHeight).animation(reduceMotion ? nil : .easeOut(duration: 0.08), value: on)
            }.frame(minHeight: MonodotSizes.hitMin).contentShape(Rectangle())
        }
        .buttonStyle(.plain).opacity(enabled ? 1 : MonodotSizes.opacityDisabled)
        .accessibilityElement(children: .combine).accessibilityAddTraits(.isButton).accessibilityValue(on ? "On" : "Off")
    }
}

/// `Toggle("Agree", isOn: $on).toggleStyle(MDCheckboxStyle())`
public struct MDCheckboxStyle: ToggleStyle {
    public init() {}
    public func makeBody(configuration: Configuration) -> some View { MDCheckboxBody(configuration: configuration) }
}
private struct MDCheckboxBody: View {
    let configuration: ToggleStyleConfiguration
    @Environment(\.monodot) private var c
    var body: some View {
        let on = configuration.isOn
        Button { configuration.isOn.toggle() } label: {
            HStack(spacing: MonodotSizes.space3) {
                RoundedRectangle(cornerRadius: MonodotSizes.checkboxRadius).fill(on ? c.checkboxChecked : c.surface)
                    .overlay(RoundedRectangle(cornerRadius: MonodotSizes.checkboxRadius).stroke(on ? c.checkboxChecked : c.checkboxBorder, lineWidth: 1.5))
                    .overlay(Image(systemName: "checkmark").font(.system(size: 11, weight: .bold)).foregroundColor(c.checkboxMark).opacity(on ? 1 : 0))
                    .frame(width: MonodotSizes.checkboxSize, height: MonodotSizes.checkboxSize)
                configuration.label.mdText(); Spacer(minLength: 0)
            }.frame(minHeight: MonodotSizes.hitMin).contentShape(Rectangle())
        }
        .buttonStyle(.plain).accessibilityElement(children: .combine).accessibilityAddTraits(.isButton).accessibilityValue(on ? "Checked" : "Unchecked")
    }
}

// MARK: Alert, Progress, ListItem, Input

public struct MDAlert: View {
    let title: String?; let message: String?; let isError: Bool
    @Environment(\.monodot) private var c
    public init(title: String? = nil, message: String? = nil, isError: Bool = false) { self.title = title; self.message = message; self.isError = isError }
    public var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            if let title { Text(title).mdText().foregroundColor(isError ? c.accentText : c.ink) }
            if let message { Text(message).mdText(.bodyS, secondary: !isError) }
        }
        .frame(maxWidth: .infinity, alignment: .leading).padding(MonodotSizes.space4)
        .background(RoundedRectangle(cornerRadius: MonodotSizes.radiusMd).fill(isError ? c.accentSoft : c.surface))
        .accessibilityElement(children: .combine)
    }
}

public struct MDProgress: View {
    let value: Double; let label: String? // 0...1
    @Environment(\.monodot) private var c
    public init(value: Double, label: String? = nil) { self.value = value; self.label = label }
    public var body: some View {
        GeometryReader { g in
            ZStack(alignment: .leading) {
                Capsule().fill(c.progressTrack)
                Capsule().fill(c.progressFill).frame(width: g.size.width * CGFloat(min(max(value, 0), 1)))
            }
        }
        .frame(height: MonodotSizes.progressHeight)
        .accessibilityElement().accessibilityLabel(label ?? "Progress").accessibilityValue("\(Int((value * 100).rounded())) percent")
    }
}

public struct MDListItem<Leading: View>: View {
    let title: String; let subtitle: String?; let meta: String?; let leading: Leading; let action: (() -> Void)?
    @Environment(\.monodot) private var c
    public init(_ title: String, subtitle: String? = nil, meta: String? = nil, action: (() -> Void)? = nil, @ViewBuilder leading: () -> Leading = { EmptyView() }) {
        self.title = title; self.subtitle = subtitle; self.meta = meta; self.action = action; self.leading = leading()
    }
    private var row: some View {
        HStack(spacing: MonodotSizes.space4) {
            leading
            VStack(alignment: .leading, spacing: 0) { Text(title).mdText(); if let subtitle { Text(subtitle).mdText(.bodyS, secondary: true) } }
            Spacer(minLength: 0)
            if let meta { Text(meta).mdText(.label, secondary: true) }
        }
        .padding(.horizontal, MonodotSizes.space4).padding(.vertical, MonodotSizes.space3).frame(minHeight: MonodotSizes.listRowMinHeight).background(c.surface)
    }
    public var body: some View {
        if let action { Button(action: action) { row }.buttonStyle(MDRowStyle()) } else { row.accessibilityElement(children: .combine) }
    }
}
private struct MDRowStyle: ButtonStyle {
    @Environment(\.monodot) private var c
    func makeBody(configuration: Configuration) -> some View { configuration.label.overlay(c.ink.opacity(configuration.isPressed ? MonodotSizes.opacityPressed : 0)) }
}

public struct MDInput: View {
    let label: String?; let hint: String?; let error: String?; let placeholder: String; @Binding var text: String; let secure: Bool
    @Environment(\.monodot) private var c
    @Environment(\.isEnabled) private var enabled
    @FocusState private var focused: Bool
    public init(_ label: String? = nil, text: Binding<String>, placeholder: String = "", hint: String? = nil, error: String? = nil, secure: Bool = false) {
        self.label = label; self._text = text; self.placeholder = placeholder; self.hint = hint; self.error = error; self.secure = secure
    }
    public var body: some View {
        VStack(alignment: .leading, spacing: MonodotSizes.space2) {
            if let label { Text(label).mdText(.label, secondary: true) }
            Group { if secure { SecureField(placeholder, text: $text) } else { TextField(placeholder, text: $text) } }
                .focused($focused).mdText().padding(.horizontal, MonodotSizes.inputPaddingX).frame(height: MonodotSizes.inputHeight)
                .background(RoundedRectangle(cornerRadius: MonodotSizes.inputRadius).fill(c.inputBg))
                .overlay(RoundedRectangle(cornerRadius: MonodotSizes.inputRadius).stroke(error != nil ? c.inputBorderError : focused ? c.ink : c.inputBorder, lineWidth: focused ? 2 : 1))
                .opacity(enabled ? 1 : MonodotSizes.opacityDisabled)
                .accessibilityLabel(label ?? placeholder).accessibilityHint(error ?? hint ?? "")
            if let msg = error ?? hint { Text((error != nil ? "● " : "") + msg).mdText(.bodyS, secondary: error == nil).foregroundColor(error != nil ? c.accentText : c.ink2) }
        }
    }
}
