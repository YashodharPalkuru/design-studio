package studio.monodot

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import studio.monodot.tokens.MonodotDark
import studio.monodot.tokens.MonodotLight

enum class MonodotMode { Dark, Light }

/** Colours for one mode. Every value comes from the generated token files (tokens/). */
class MonodotColors(
    val bg: Color, val surface: Color, val surface2: Color, val ink: Color, val ink2: Color, val ink3: Color,
    val line: Color, val lineStrong: Color, val accent: Color, val onAccent: Color, val accentText: Color,
    val accentSoft: Color, val inverse: Color, val onInverse: Color, val focus: Color, val scrim: Color,
    val buttonBorderSecondary: Color, val toggleTrackOn: Color, val toggleTrackOff: Color,
    val toggleThumbOn: Color, val toggleThumbOff: Color, val checkboxChecked: Color, val checkboxMark: Color,
    val checkboxBorder: Color, val progressTrack: Color, val progressFill: Color, val inputBg: Color,
    val inputBorder: Color, val inputBorderError: Color, val badgeBg: Color, val listDivider: Color, val cardBg: Color,
) {
    companion object {
        val dark = MonodotColors(
            MonodotDark.colorBg, MonodotDark.colorSurface, MonodotDark.colorSurface2, MonodotDark.colorInk, MonodotDark.colorInk2, MonodotDark.colorInk3,
            MonodotDark.colorLine, MonodotDark.colorLineStrong, MonodotDark.colorAccent, MonodotDark.colorOnAccent, MonodotDark.colorAccentText,
            MonodotDark.colorAccentSoft, MonodotDark.colorInverse, MonodotDark.colorOnInverse, MonodotDark.colorFocus, MonodotDark.colorScrim,
            MonodotDark.componentButtonBorderSecondary, MonodotDark.componentToggleTrackOn, MonodotDark.componentToggleTrackOff,
            MonodotDark.componentToggleThumbOn, MonodotDark.componentToggleThumbOff, MonodotDark.componentCheckboxBgChecked, MonodotDark.componentCheckboxMark,
            MonodotDark.componentCheckboxBorder, MonodotDark.componentProgressTrack, MonodotDark.componentProgressFill, MonodotDark.componentInputBg,
            MonodotDark.componentInputBorder, MonodotDark.componentInputBorderError, MonodotDark.componentBadgeBg, MonodotDark.componentListDivider, MonodotDark.componentCardBg,
        )
        val light = MonodotColors(
            MonodotLight.colorBg, MonodotLight.colorSurface, MonodotLight.colorSurface2, MonodotLight.colorInk, MonodotLight.colorInk2, MonodotLight.colorInk3,
            MonodotLight.colorLine, MonodotLight.colorLineStrong, MonodotLight.colorAccent, MonodotLight.colorOnAccent, MonodotLight.colorAccentText,
            MonodotLight.colorAccentSoft, MonodotLight.colorInverse, MonodotLight.colorOnInverse, MonodotLight.colorFocus, MonodotLight.colorScrim,
            MonodotLight.componentButtonBorderSecondary, MonodotLight.componentToggleTrackOn, MonodotLight.componentToggleTrackOff,
            MonodotLight.componentToggleThumbOn, MonodotLight.componentToggleThumbOff, MonodotLight.componentCheckboxBgChecked, MonodotLight.componentCheckboxMark,
            MonodotLight.componentCheckboxBorder, MonodotLight.componentProgressTrack, MonodotLight.componentProgressFill, MonodotLight.componentInputBg,
            MonodotLight.componentInputBorder, MonodotLight.componentInputBorderError, MonodotLight.componentBadgeBg, MonodotLight.componentListDivider, MonodotLight.componentCardBg,
        )
    }
}

/** Sizes do not change between modes (read from the dark token file). */
object MonodotSizes {
    val hitMin: Dp = MonodotDark.componentHitMin
    val buttonHeight: Dp = MonodotDark.componentButtonHeightMd
    val buttonPaddingX: Dp = MonodotDark.componentButtonPaddingX
    val buttonRadius: Dp = MonodotDark.componentButtonRadius
    val buttonRadiusPrimary: Dp = MonodotDark.componentButtonRadiusPrimary
    val inputHeight: Dp = MonodotDark.componentInputHeight
    val inputRadius: Dp = MonodotDark.componentInputRadius
    val inputPaddingX: Dp = MonodotDark.componentInputPaddingX
    val cardRadius: Dp = MonodotDark.componentCardRadius
    val cardPadding: Dp = MonodotDark.componentCardPadding
    val toggleWidth: Dp = MonodotDark.componentToggleWidth
    val toggleHeight: Dp = MonodotDark.componentToggleHeight
    val checkboxSize: Dp = MonodotDark.componentCheckboxSize
    val checkboxRadius: Dp = MonodotDark.componentCheckboxRadius
    val badgeHeight: Dp = MonodotDark.componentBadgeHeight
    val listRowMinHeight: Dp = MonodotDark.componentListRowMinHeight
    val progressHeight: Dp = MonodotDark.componentProgressHeight
    val opacityDisabled: Float = MonodotDark.opacityDisabled
    val opacityPressed: Float = MonodotDark.opacityPressed
    val space1: Dp = MonodotDark.space1
    val space2: Dp = MonodotDark.space2
    val space3: Dp = MonodotDark.space3
    val space4: Dp = MonodotDark.space4
}

val LocalMonodot = staticCompositionLocalOf { MonodotColors.dark }
val LocalMonodotIndic = staticCompositionLocalOf { false }

object Monodot { val colors: MonodotColors @Composable get() = LocalMonodot.current }

/** Wrap your root content. `indic = true` for hi, mr, te, ta, kn, ml, bn, gu, pa, or: no uppercase or tracking. */
@Composable
fun MonodotTheme(mode: MonodotMode = if (isSystemInDarkTheme()) MonodotMode.Dark else MonodotMode.Light, indic: Boolean = false, content: @Composable () -> Unit) {
    CompositionLocalProvider(
        LocalMonodot provides (if (mode == MonodotMode.Dark) MonodotColors.dark else MonodotColors.light),
        LocalMonodotIndic provides indic,
        content = content,
    )
}

/** Font families are the token names; bundle Space Grotesk, Inter and Space Mono in res/font and map them here. */
object MonodotFonts {
    var display: FontFamily = FontFamily.Default
    var text: FontFamily = FontFamily.Default
    var label: FontFamily = FontFamily.Monospace
}

object MonodotType {
    fun body(color: Color) = TextStyle(fontFamily = MonodotFonts.text, fontSize = MonodotDark.typeBodyFontSize, lineHeight = MonodotDark.typeBodyLineHeight, fontWeight = MonodotDark.typeBodyFontWeight, color = color)
    fun label(color: Color, indic: Boolean) = TextStyle(
        fontFamily = MonodotFonts.label, fontSize = MonodotDark.typeLabelFontSize, fontWeight = MonodotDark.typeLabelFontWeight,
        lineHeight = if (indic) MonodotDark.typeLabelLineHeight * 1.4f else MonodotDark.typeLabelLineHeight,
        letterSpacing = if (indic) androidx.compose.ui.unit.TextUnit.Unspecified else MonodotDark.typeLabelLetterSpacing, color = color,
    )
    fun display(color: Color) = TextStyle(fontFamily = MonodotFonts.display, fontSize = MonodotDark.typeDisplayLFontSize, lineHeight = MonodotDark.typeDisplayLLineHeight, fontWeight = MonodotDark.typeDisplayLFontWeight, color = color)
}
