import 'package:flutter/widgets.dart';

import 'theme.dart';

Color _over(Color base, Color fg, bool pressed) => pressed ? Color.alphaBlend(fg.withValues(alpha: MonodotSizes.opacityPressed), base) : base;

/// Text in a Monodot type style. Labels and captions are uppercase for Latin text.
class MdText extends StatelessWidget {
  const MdText(this.text, {super.key, this.variant = MdTextVariant.body, this.secondary = false, this.color, this.textAlign, this.maxLines});
  final String text; final MdTextVariant variant; final bool secondary; final Color? color; final TextAlign? textAlign; final int? maxLines;
  @override
  Widget build(BuildContext context) {
    final t = MonodotTheme.of(context);
    final upper = (variant == MdTextVariant.label || variant == MdTextVariant.caption) && !t.indic;
    final isHeading = variant == MdTextVariant.title || variant == MdTextVariant.heading;
    return Semantics(header: isHeading, child: Text(upper ? text.toUpperCase() : text, textAlign: textAlign, maxLines: maxLines,
      overflow: maxLines == null ? null : TextOverflow.ellipsis, style: monodotTextStyle(variant, color: color ?? (secondary ? t.colors.ink2 : t.colors.ink), indic: t.indic)));
  }
}

/// Tappable surface: pressed overlay, keyboard focus ring, 44 dp minimum hit area, semantics.
class _Pressable extends StatefulWidget {
  const _Pressable({required this.onTap, required this.builder, this.label, this.enabled = true, this.minHeight = 0, this.button = true, this.toggled, this.selected});
  final VoidCallback? onTap; final Widget Function(BuildContext, bool pressed, bool focused) builder; final String? label; final bool enabled; final double minHeight; final bool button; final bool? toggled; final bool? selected;
  @override
  State<_Pressable> createState() => _PressableState();
}
class _PressableState extends State<_Pressable> {
  bool _pressed = false, _focused = false;
  @override
  Widget build(BuildContext context) {
    final on = widget.enabled && widget.onTap != null;
    final focus = MonodotTheme.of(context).colors.focus;
    return Semantics(button: widget.button, enabled: on, label: widget.label, toggled: widget.toggled, selected: widget.selected, onTap: on ? widget.onTap : null,
      child: FocusableActionDetector(enabled: on, onShowFocusHighlight: (v) => setState(() => _focused = v),
        actions: {ActivateIntent: CallbackAction<ActivateIntent>(onInvoke: (_) { widget.onTap?.call(); return null; })},
        child: GestureDetector(behavior: HitTestBehavior.opaque, onTapDown: on ? (_) => setState(() => _pressed = true) : null,
          onTapUp: on ? (_) => setState(() => _pressed = false) : null, onTapCancel: on ? () => setState(() => _pressed = false) : null, onTap: on ? widget.onTap : null,
          child: ConstrainedBox(constraints: BoxConstraints(minHeight: widget.minHeight, minWidth: widget.minHeight),
            child: Center(widthFactor: 1, heightFactor: 1, child: DecoratedBox(
              decoration: _focused ? BoxDecoration(borderRadius: BorderRadius.circular(MonodotSizes.buttonRadiusPrimary), border: Border.all(color: focus, width: MonodotSizes.focusRingWidth)) : const BoxDecoration(),
              child: Opacity(opacity: widget.enabled ? 1 : MonodotSizes.opacityDisabled, child: widget.builder(context, _pressed, _focused))))))));
  }
}

enum MdButtonVariant { primary, secondary, inverse, ghost }

class MdButton extends StatelessWidget {
  const MdButton({super.key, required this.label, required this.onPressed, this.variant = MdButtonVariant.secondary, this.small = false, this.icon, this.loading = false});
  final String label; final VoidCallback? onPressed; final MdButtonVariant variant; final bool small; final Widget? icon; final bool loading;
  @override
  Widget build(BuildContext context) {
    final c = MonodotTheme.of(context).colors;
    final fill = switch (variant) { MdButtonVariant.primary => c.accent, MdButtonVariant.inverse => c.inverse, _ => const Color(0x00000000) };
    final fg = switch (variant) { MdButtonVariant.primary => c.onAccent, MdButtonVariant.inverse => c.onInverse, _ => c.ink };
    final border = variant == MdButtonVariant.secondary ? c.buttonBorderSecondary : fill;
    final radius = variant == MdButtonVariant.primary && !small ? MonodotSizes.buttonRadiusPrimary : MonodotSizes.buttonRadius;
    final h = small ? MonodotSizes.buttonHeightSm : MonodotSizes.buttonHeight;
    return _Pressable(label: label, enabled: onPressed != null && !loading, onTap: onPressed, minHeight: MonodotSizes.hitMin,
      builder: (context, pressed, _) => Container(height: h, padding: EdgeInsets.symmetric(horizontal: variant == MdButtonVariant.ghost ? MonodotSizes.space3 : small ? MonodotSizes.space4 : MonodotSizes.buttonPaddingX),
        decoration: BoxDecoration(color: _over(fill, fg, pressed), borderRadius: BorderRadius.circular(radius), border: Border.all(color: variant == MdButtonVariant.ghost ? const Color(0x00000000) : border)),
        child: Row(mainAxisSize: MainAxisSize.min, mainAxisAlignment: MainAxisAlignment.center, children: [
          if (icon != null && !loading) ...[icon!, SizedBox(width: MonodotSizes.space2)],
          MdText(loading ? '···' : label, variant: MdTextVariant.label, color: fg),
        ])));
  }
}

class MdIconButton extends StatelessWidget {
  const MdIconButton({super.key, required this.icon, required this.label, required this.onPressed, this.primary = false, this.ghost = false});
  final Widget icon; final String label; final VoidCallback? onPressed; final bool primary; final bool ghost;
  @override
  Widget build(BuildContext context) {
    final c = MonodotTheme.of(context).colors; final fill = primary ? c.accent : const Color(0x00000000); final fg = primary ? c.onAccent : c.ink;
    return _Pressable(label: label, enabled: onPressed != null, onTap: onPressed, minHeight: MonodotSizes.hitMin,
      builder: (context, pressed, _) => Container(width: MonodotSizes.buttonHeight, height: MonodotSizes.buttonHeight, alignment: Alignment.center,
        decoration: BoxDecoration(color: _over(fill, fg, pressed), shape: BoxShape.circle, border: Border.all(color: ghost ? const Color(0x00000000) : primary ? c.accent : c.lineStrong)),
        child: IconTheme(data: IconThemeData(color: fg, size: 24), child: icon)));
  }
}

class MdCard extends StatelessWidget {
  const MdCard({super.key, this.label, this.value, this.live = false, this.child});
  final String? label, value; final bool live; final Widget? child;
  @override
  Widget build(BuildContext context) {
    final c = MonodotTheme.of(context).colors;
    return Container(padding: const EdgeInsets.all(MonodotSizes.cardPadding), decoration: BoxDecoration(color: c.cardBg, borderRadius: BorderRadius.circular(MonodotSizes.cardRadius)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
        if (label != null || live) Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          if (label != null) MdText(label!, variant: MdTextVariant.label, secondary: true),
          if (live) Semantics(label: 'Live', child: Container(width: 8, height: 8, decoration: BoxDecoration(color: c.accent, shape: BoxShape.circle))),
        ]),
        if (value != null) Padding(padding: EdgeInsets.only(top: MonodotSizes.space3), child: FittedBox(fit: BoxFit.scaleDown, alignment: Alignment.centerLeft, child: MdText(value!, variant: MdTextVariant.displayL, maxLines: 1))),
        if (child != null) Padding(padding: EdgeInsets.only(top: MonodotSizes.space3), child: child),
      ]));
  }
}

class MdToggle extends StatelessWidget {
  const MdToggle({super.key, required this.label, required this.value, required this.onChanged});
  final String label; final bool value; final ValueChanged<bool>? onChanged;
  @override
  Widget build(BuildContext context) {
    final c = MonodotTheme.of(context).colors;
    return _Pressable(label: label, toggled: value, enabled: onChanged != null, onTap: onChanged == null ? null : () => onChanged!(!value), minHeight: MonodotSizes.hitMin,
      builder: (context, pressed, _) => AnimatedContainer(duration: const Duration(milliseconds: 80), width: MonodotSizes.toggleWidth, height: MonodotSizes.toggleHeight, padding: const EdgeInsets.all(5),
        alignment: value ? Alignment.centerRight : Alignment.centerLeft,
        decoration: BoxDecoration(color: value ? c.toggleTrackOn : c.toggleTrackOff, borderRadius: BorderRadius.circular(999), border: Border.all(color: value ? c.toggleTrackOn : c.lineStrong)),
        child: Container(width: 16, height: 16, decoration: BoxDecoration(color: value ? c.toggleThumbOn : c.toggleThumbOff, shape: BoxShape.circle))));
  }
}

class MdCheckbox extends StatelessWidget {
  const MdCheckbox({super.key, required this.label, required this.value, required this.onChanged});
  final String label; final bool value; final ValueChanged<bool>? onChanged;
  @override
  Widget build(BuildContext context) {
    final c = MonodotTheme.of(context).colors;
    return _Pressable(label: label, toggled: value, enabled: onChanged != null, onTap: onChanged == null ? null : () => onChanged!(!value), minHeight: MonodotSizes.hitMin,
      builder: (context, pressed, _) => Row(mainAxisSize: MainAxisSize.min, children: [
        Container(width: MonodotSizes.checkboxSize, height: MonodotSizes.checkboxSize, alignment: Alignment.center,
          decoration: BoxDecoration(color: value ? c.checkboxChecked : c.surface, borderRadius: BorderRadius.circular(MonodotSizes.checkboxRadius), border: Border.all(color: value ? c.checkboxChecked : c.checkboxBorder, width: 1.5)),
          child: value ? Text('✓', style: TextStyle(fontSize: 14, height: 1, color: c.checkboxMark)) : null),
        SizedBox(width: MonodotSizes.space3), MdText(label),
      ]));
  }
}

class MdChip extends StatelessWidget {
  const MdChip({super.key, required this.label, this.selected = false, this.onPressed, this.onRemove});
  final String label; final bool selected; final VoidCallback? onPressed; final VoidCallback? onRemove;
  @override
  Widget build(BuildContext context) {
    final c = MonodotTheme.of(context).colors; final fg = selected ? c.onInverse : c.ink;
    return _Pressable(label: label, selected: selected, enabled: onPressed != null, onTap: onPressed, minHeight: MonodotSizes.hitMin,
      builder: (context, pressed, _) => Container(height: 32, padding: EdgeInsets.symmetric(horizontal: MonodotSizes.space3), alignment: Alignment.center,
        decoration: BoxDecoration(color: _over(selected ? c.inverse : const Color(0x00000000), fg, pressed), borderRadius: BorderRadius.circular(999), border: Border.all(color: selected ? c.inverse : c.lineStrong)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [MdText(label, variant: MdTextVariant.bodyS, color: fg)])));
  }
}

enum MdBadgeVariant { neutral, outline, accent, inverse }
class MdBadge extends StatelessWidget {
  const MdBadge(this.label, {super.key, this.variant = MdBadgeVariant.neutral});
  final String label; final MdBadgeVariant variant;
  @override
  Widget build(BuildContext context) {
    final c = MonodotTheme.of(context).colors;
    final (fill, fg, border) = switch (variant) {
      MdBadgeVariant.neutral => (c.badgeBg, c.ink, const Color(0x00000000)), MdBadgeVariant.outline => (const Color(0x00000000), c.ink, c.lineStrong),
      MdBadgeVariant.accent => (c.accent, c.onAccent, c.accent), MdBadgeVariant.inverse => (c.inverse, c.onInverse, c.inverse),
    };
    return Container(height: MonodotSizes.badgeHeight, padding: EdgeInsets.symmetric(horizontal: MonodotSizes.space2), alignment: Alignment.center,
      decoration: BoxDecoration(color: fill, borderRadius: BorderRadius.circular(999), border: Border.all(color: border)), child: MdText(label, variant: MdTextVariant.caption, color: fg));
  }
}

class MdDivider extends StatelessWidget {
  const MdDivider({super.key, this.label});
  final String? label;
  @override
  Widget build(BuildContext context) {
    final c = MonodotTheme.of(context).colors; final line = Expanded(child: Container(height: 1, color: c.line));
    return Padding(padding: EdgeInsets.symmetric(vertical: MonodotSizes.space4), child: Row(children: [line, if (label != null) ...[Padding(padding: EdgeInsets.symmetric(horizontal: MonodotSizes.space3), child: MdText(label!, variant: MdTextVariant.caption, secondary: true)), line]]));
  }
}

class MdAlert extends StatelessWidget {
  const MdAlert({super.key, this.title, this.message, this.error = false});
  final String? title, message; final bool error;
  @override
  Widget build(BuildContext context) {
    final c = MonodotTheme.of(context).colors;
    return Semantics(liveRegion: true, container: true, child: Container(padding: EdgeInsets.all(MonodotSizes.space4),
      decoration: BoxDecoration(color: error ? c.accentSoft : c.surface, borderRadius: BorderRadius.circular(MonodotSizes.radiusMd)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        if (title != null) MdText(title!, color: error ? c.accentText : null),
        if (message != null) MdText(message!, variant: MdTextVariant.bodyS, secondary: !error),
      ])));
  }
}

class MdProgress extends StatelessWidget {
  const MdProgress({super.key, required this.value, this.label});
  final double value; final String? label; // 0..1
  @override
  Widget build(BuildContext context) {
    final c = MonodotTheme.of(context).colors;
    return Semantics(label: label, value: '${(value * 100).round()}%', child: ClipRRect(borderRadius: BorderRadius.circular(999), child: Container(height: MonodotSizes.progressHeight, color: c.progressTrack,
      alignment: Alignment.centerLeft, child: FractionallySizedBox(widthFactor: value.clamp(0.0, 1.0), child: Container(color: c.progressFill)))));
  }
}

class MdListItem extends StatelessWidget {
  const MdListItem({super.key, required this.title, this.subtitle, this.meta, this.leading, this.onTap, this.last = false});
  final String title; final String? subtitle, meta; final Widget? leading; final VoidCallback? onTap; final bool last;
  @override
  Widget build(BuildContext context) {
    final c = MonodotTheme.of(context).colors;
    return _Pressable(label: title, enabled: onTap != null, onTap: onTap, button: onTap != null,
      builder: (context, pressed, _) => Container(constraints: const BoxConstraints(minHeight: MonodotSizes.listRowMinHeight), padding: EdgeInsets.symmetric(horizontal: MonodotSizes.space4, vertical: MonodotSizes.space3),
        decoration: BoxDecoration(color: _over(c.surface, c.ink, pressed), border: last ? null : Border(bottom: BorderSide(color: c.listDivider))),
        child: Row(children: [
          if (leading != null) ...[leading!, SizedBox(width: MonodotSizes.space4)],
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [MdText(title), if (subtitle != null) MdText(subtitle!, variant: MdTextVariant.bodyS, secondary: true)])),
          if (meta != null) MdText(meta!, variant: MdTextVariant.label, secondary: true),
        ])));
  }
}

class MdInput extends StatefulWidget {
  const MdInput({super.key, this.label, this.hint, this.error, this.controller, this.onChanged, this.enabled = true, this.obscure = false, this.keyboardType});
  final String? label, hint, error; final TextEditingController? controller; final ValueChanged<String>? onChanged; final bool enabled; final bool obscure; final TextInputType? keyboardType;
  @override
  State<MdInput> createState() => _MdInputState();
}
class _MdInputState extends State<MdInput> {
  final _focus = FocusNode();
  @override
  void initState() { super.initState(); _focus.addListener(() => setState(() {})); }
  @override
  void dispose() { _focus.dispose(); _c?.dispose(); super.dispose(); }
  @override
  Widget build(BuildContext context) {
    final t = MonodotTheme.of(context); final c = t.colors; final hasError = widget.error != null;
    final style = monodotTextStyle(MdTextVariant.body, color: c.ink, indic: t.indic);
    return Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
      if (widget.label != null) Padding(padding: EdgeInsets.only(bottom: MonodotSizes.space2), child: MdText(widget.label!, variant: MdTextVariant.label, secondary: true)),
      Semantics(label: widget.label, hint: widget.error ?? widget.hint, textField: true, child: Opacity(opacity: widget.enabled ? 1 : MonodotSizes.opacityDisabled, child: Container(height: MonodotSizes.inputHeight, padding: const EdgeInsets.symmetric(horizontal: MonodotSizes.inputPaddingX), alignment: Alignment.centerLeft,
        decoration: BoxDecoration(color: c.inputBg, borderRadius: BorderRadius.circular(MonodotSizes.inputRadius), border: Border.all(color: hasError ? c.inputBorderError : _focus.hasFocus ? c.ink : c.inputBorder, width: _focus.hasFocus ? 2 : 1)),
        child: EditableText(controller: widget.controller ?? (_c ??= TextEditingController()), focusNode: _focus, style: style, cursorColor: c.ink, backgroundCursorColor: c.ink3, readOnly: !widget.enabled,
          obscureText: widget.obscure, keyboardType: widget.keyboardType, onChanged: widget.onChanged)))),
      if (widget.error != null || widget.hint != null) Padding(padding: EdgeInsets.only(top: MonodotSizes.space2), child: MdText((hasError ? '● ' : '') + (widget.error ?? widget.hint!), variant: MdTextVariant.bodyS, color: hasError ? c.accentText : c.ink2)),
    ]);
  }
  TextEditingController? _c;
}
