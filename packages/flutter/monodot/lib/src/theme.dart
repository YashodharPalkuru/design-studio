import 'package:flutter/widgets.dart';

import 'tokens/monodot_dark.dart';
import 'tokens/monodot_light.dart';

/// Colours for one mode. Every value comes from the generated token files; nothing is typed by hand.
class MonodotColors {
  const MonodotColors({
    required this.bg, required this.surface, required this.surface2, required this.ink, required this.ink2, required this.ink3,
    required this.line, required this.lineStrong, required this.accent, required this.onAccent, required this.accentText, required this.accentSoft,
    required this.inverse, required this.onInverse, required this.focus, required this.scrim,
    required this.buttonBorderSecondary, required this.toggleTrackOn, required this.toggleTrackOff, required this.toggleThumbOn, required this.toggleThumbOff,
    required this.checkboxChecked, required this.checkboxMark, required this.checkboxBorder, required this.progressTrack, required this.progressFill,
    required this.inputBg, required this.inputBorder, required this.inputBorderError, required this.badgeBg, required this.listDivider, required this.cardBg,
  });
  final Color bg, surface, surface2, ink, ink2, ink3, line, lineStrong, accent, onAccent, accentText, accentSoft, inverse, onInverse, focus, scrim;
  final Color buttonBorderSecondary, toggleTrackOn, toggleTrackOff, toggleThumbOn, toggleThumbOff, checkboxChecked, checkboxMark, checkboxBorder;
  final Color progressTrack, progressFill, inputBg, inputBorder, inputBorderError, badgeBg, listDivider, cardBg;

  static const dark = MonodotColors(
    bg: MonodotDark.colorBg, surface: MonodotDark.colorSurface, surface2: MonodotDark.colorSurface2, ink: MonodotDark.colorInk, ink2: MonodotDark.colorInk2, ink3: MonodotDark.colorInk3,
    line: MonodotDark.colorLine, lineStrong: MonodotDark.colorLineStrong, accent: MonodotDark.colorAccent, onAccent: MonodotDark.colorOnAccent, accentText: MonodotDark.colorAccentText, accentSoft: MonodotDark.colorAccentSoft,
    inverse: MonodotDark.colorInverse, onInverse: MonodotDark.colorOnInverse, focus: MonodotDark.colorFocus, scrim: MonodotDark.colorScrim,
    buttonBorderSecondary: MonodotDark.componentButtonBorderSecondary, toggleTrackOn: MonodotDark.componentToggleTrackOn, toggleTrackOff: MonodotDark.componentToggleTrackOff,
    toggleThumbOn: MonodotDark.componentToggleThumbOn, toggleThumbOff: MonodotDark.componentToggleThumbOff, checkboxChecked: MonodotDark.componentCheckboxBgChecked,
    checkboxMark: MonodotDark.componentCheckboxMark, checkboxBorder: MonodotDark.componentCheckboxBorder, progressTrack: MonodotDark.componentProgressTrack, progressFill: MonodotDark.componentProgressFill,
    inputBg: MonodotDark.componentInputBg, inputBorder: MonodotDark.componentInputBorder, inputBorderError: MonodotDark.componentInputBorderError, badgeBg: MonodotDark.componentBadgeBg,
    listDivider: MonodotDark.componentListDivider, cardBg: MonodotDark.componentCardBg,
  );
  static const light = MonodotColors(
    bg: MonodotLight.colorBg, surface: MonodotLight.colorSurface, surface2: MonodotLight.colorSurface2, ink: MonodotLight.colorInk, ink2: MonodotLight.colorInk2, ink3: MonodotLight.colorInk3,
    line: MonodotLight.colorLine, lineStrong: MonodotLight.colorLineStrong, accent: MonodotLight.colorAccent, onAccent: MonodotLight.colorOnAccent, accentText: MonodotLight.colorAccentText, accentSoft: MonodotLight.colorAccentSoft,
    inverse: MonodotLight.colorInverse, onInverse: MonodotLight.colorOnInverse, focus: MonodotLight.colorFocus, scrim: MonodotLight.colorScrim,
    buttonBorderSecondary: MonodotLight.componentButtonBorderSecondary, toggleTrackOn: MonodotLight.componentToggleTrackOn, toggleTrackOff: MonodotLight.componentToggleTrackOff,
    toggleThumbOn: MonodotLight.componentToggleThumbOn, toggleThumbOff: MonodotLight.componentToggleThumbOff, checkboxChecked: MonodotLight.componentCheckboxBgChecked,
    checkboxMark: MonodotLight.componentCheckboxMark, checkboxBorder: MonodotLight.componentCheckboxBorder, progressTrack: MonodotLight.componentProgressTrack, progressFill: MonodotLight.componentProgressFill,
    inputBg: MonodotLight.componentInputBg, inputBorder: MonodotLight.componentInputBorder, inputBorderError: MonodotLight.componentInputBorderError, badgeBg: MonodotLight.componentBadgeBg,
    listDivider: MonodotLight.componentListDivider, cardBg: MonodotLight.componentCardBg,
  );
}

/// Sizes that do not change between modes (read from the dark token file; both files hold the same numbers).
class MonodotSizes {
  const MonodotSizes._();
  static const hitMin = MonodotDark.componentHitMin;
  static const buttonHeight = MonodotDark.componentButtonHeightMd;
  static const buttonHeightSm = MonodotDark.componentButtonHeightSm;
  static const buttonPaddingX = MonodotDark.componentButtonPaddingX;
  static const buttonRadius = MonodotDark.componentButtonRadius;
  static const buttonRadiusPrimary = MonodotDark.componentButtonRadiusPrimary;
  static const inputHeight = MonodotDark.componentInputHeight;
  static const inputRadius = MonodotDark.componentInputRadius;
  static const inputPaddingX = MonodotDark.componentInputPaddingX;
  static const cardRadius = MonodotDark.componentCardRadius;
  static const cardPadding = MonodotDark.componentCardPadding;
  static const toggleWidth = MonodotDark.componentToggleWidth;
  static const toggleHeight = MonodotDark.componentToggleHeight;
  static const checkboxSize = MonodotDark.componentCheckboxSize;
  static const checkboxRadius = MonodotDark.componentCheckboxRadius;
  static const badgeHeight = MonodotDark.componentBadgeHeight;
  static const listRowMinHeight = MonodotDark.componentListRowMinHeight;
  static const listRadius = MonodotDark.componentListRadius;
  static const progressHeight = MonodotDark.componentProgressHeight;
  static const focusRingWidth = MonodotDark.componentFocusRingWidth;
  static const opacityDisabled = MonodotDark.opacityDisabled;
  static const opacityPressed = MonodotDark.opacityPressed;
  static const space1 = MonodotDark.space1, space2 = MonodotDark.space2, space3 = MonodotDark.space3, space4 = MonodotDark.space4, space5 = MonodotDark.space5;
  static const radiusMd = MonodotDark.radiusMd, radiusSm = MonodotDark.radiusSm;
}

/// Scope that gives every Monodot widget its colours. Put it above your app content.
class MonodotTheme extends InheritedWidget {
  const MonodotTheme({super.key, required this.colors, this.indic = false, required super.child});
  final MonodotColors colors;
  /// True for Indian-script locales: labels lose uppercase and letter spacing, lines get taller (like the web `lang` rules).
  final bool indic;
  static MonodotTheme of(BuildContext context) {
    final t = context.dependOnInheritedWidgetOfExactType<MonodotTheme>();
    assert(t != null, 'Wrap your app in MonodotTheme');
    return t!;
  }
  @override
  bool updateShouldNotify(MonodotTheme old) => old.colors != colors || old.indic != indic;
}

enum MdTextVariant { displayXl, displayL, displayM, title, heading, body, bodyS, label, caption }

TextStyle monodotTextStyle(MdTextVariant v, {required Color color, bool indic = false}) {
  late String family; late double size; late double line; late double spacing; late FontWeight weight;
  switch (v) {
    case MdTextVariant.displayXl: family = MonodotDark.typeDisplayXlFontFamily; size = MonodotDark.typeDisplayXlFontSize; line = MonodotDark.typeDisplayXlLineHeight; spacing = MonodotDark.typeDisplayXlLetterSpacing; weight = MonodotDark.typeDisplayXlFontWeight;
    case MdTextVariant.displayL: family = MonodotDark.typeDisplayLFontFamily; size = MonodotDark.typeDisplayLFontSize; line = MonodotDark.typeDisplayLLineHeight; spacing = MonodotDark.typeDisplayLLetterSpacing; weight = MonodotDark.typeDisplayLFontWeight;
    case MdTextVariant.displayM: family = MonodotDark.typeDisplayMFontFamily; size = MonodotDark.typeDisplayMFontSize; line = MonodotDark.typeDisplayMLineHeight; spacing = MonodotDark.typeDisplayMLetterSpacing; weight = MonodotDark.typeDisplayMFontWeight;
    case MdTextVariant.title: family = MonodotDark.typeTitleFontFamily; size = MonodotDark.typeTitleFontSize; line = MonodotDark.typeTitleLineHeight; spacing = MonodotDark.typeTitleLetterSpacing; weight = MonodotDark.typeTitleFontWeight;
    case MdTextVariant.heading: family = MonodotDark.typeHeadingFontFamily; size = MonodotDark.typeHeadingFontSize; line = MonodotDark.typeHeadingLineHeight; spacing = MonodotDark.typeHeadingLetterSpacing; weight = MonodotDark.typeHeadingFontWeight;
    case MdTextVariant.body: family = MonodotDark.typeBodyFontFamily; size = MonodotDark.typeBodyFontSize; line = MonodotDark.typeBodyLineHeight; spacing = MonodotDark.typeBodyLetterSpacing; weight = MonodotDark.typeBodyFontWeight;
    case MdTextVariant.bodyS: family = MonodotDark.typeBodySFontFamily; size = MonodotDark.typeBodySFontSize; line = MonodotDark.typeBodySLineHeight; spacing = MonodotDark.typeBodySLetterSpacing; weight = MonodotDark.typeBodySFontWeight;
    case MdTextVariant.label: family = MonodotDark.typeLabelFontFamily; size = MonodotDark.typeLabelFontSize; line = MonodotDark.typeLabelLineHeight; spacing = MonodotDark.typeLabelLetterSpacing; weight = MonodotDark.typeLabelFontWeight;
    case MdTextVariant.caption: family = MonodotDark.typeCaptionFontFamily; size = MonodotDark.typeCaptionFontSize; line = MonodotDark.typeCaptionLineHeight; spacing = MonodotDark.typeCaptionLetterSpacing; weight = MonodotDark.typeCaptionFontWeight;
  }
  final mono = v == MdTextVariant.label || v == MdTextVariant.caption;
  return TextStyle(
    fontFamily: indic && mono ? MonodotDark.fontSans : family, fontSize: size, height: indic ? 1.6 : line / size,
    letterSpacing: indic ? 0 : spacing, fontWeight: weight, color: color,
  );
}
