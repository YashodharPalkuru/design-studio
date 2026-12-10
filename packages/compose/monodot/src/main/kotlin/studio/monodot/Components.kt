package studio.monodot

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp

enum class MDButtonVariant { Primary, Secondary, Ghost, Destructive }

@Composable
fun MDText(text: String, modifier: Modifier = Modifier, label: Boolean = false, muted: Boolean = false) {
    val c = Monodot.colors
    val indic = LocalMonodotIndic.current
    val color = if (muted) c.ink2 else c.ink
    BasicText(
        text = if (label && !indic) text.uppercase() else text,
        modifier = modifier,
        style = if (label) MonodotType.label(color, indic) else MonodotType.body(color),
    )
}

/** Primary is a pill, the rest use the 8dp radius ("Mix" buttons). Min 44dp hit area. */
@Composable
fun MDButton(
    text: String, onClick: () -> Unit, modifier: Modifier = Modifier,
    variant: MDButtonVariant = MDButtonVariant.Secondary, enabled: Boolean = true,
) {
    val c = Monodot.colors
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val shape = RoundedCornerShape(if (variant == MDButtonVariant.Primary) MonodotSizes.buttonRadiusPrimary else MonodotSizes.buttonRadius)
    val (bg, fg) = when (variant) {
        MDButtonVariant.Primary -> c.accent to c.onAccent
        MDButtonVariant.Destructive -> c.accentSoft to c.accentText
        else -> androidx.compose.ui.graphics.Color.Transparent to c.ink
    }
    Box(
        modifier = modifier
            .heightIn(min = MonodotSizes.buttonHeight).defaultMinSize(minWidth = MonodotSizes.hitMin)
            .alpha(if (!enabled) MonodotSizes.opacityDisabled else if (pressed) MonodotSizes.opacityPressed.let { 1f - it } else 1f)
            .clip(shape).background(bg, shape)
            .then(if (variant == MDButtonVariant.Secondary) Modifier.border(BorderStroke(1.dp, c.buttonBorderSecondary), shape) else Modifier)
            .clickable(interactionSource = source, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
            .padding(horizontal = MonodotSizes.buttonPaddingX),
        contentAlignment = Alignment.Center,
    ) { BasicText(text, style = MonodotType.body(fg)) }
}

@Composable
fun MDCard(modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) {
    val c = Monodot.colors
    val shape = RoundedCornerShape(MonodotSizes.cardRadius)
    Column(modifier.clip(shape).background(c.cardBg, shape).border(BorderStroke(1.dp, c.line), shape).padding(MonodotSizes.cardPadding), content = content)
}

@Composable
fun MDBadge(text: String, modifier: Modifier = Modifier) {
    val c = Monodot.colors
    Box(
        modifier.height(MonodotSizes.badgeHeight).clip(RoundedCornerShape(999.dp)).background(c.badgeBg).padding(horizontal = MonodotSizes.space3),
        contentAlignment = Alignment.Center,
    ) { MDText(text, label = true) }
}

@Composable
fun MDDivider(modifier: Modifier = Modifier) {
    Box(modifier.fillMaxWidth().height(1.dp).background(Monodot.colors.line))
}

@Composable
fun MDToggle(checked: Boolean, onCheckedChange: (Boolean) -> Unit, label: String, modifier: Modifier = Modifier, enabled: Boolean = true) {
    val c = Monodot.colors
    val track = if (checked) c.toggleTrackOn else c.toggleTrackOff
    val thumb = if (checked) c.toggleThumbOn else c.toggleThumbOff
    val thumbSize = MonodotSizes.toggleHeight - 8.dp
    Box(
        modifier
            .minimumInteractiveComponentSizeCompat()
            .alpha(if (enabled) 1f else MonodotSizes.opacityDisabled)
            .toggleable(value = checked, enabled = enabled, role = Role.Switch, onValueChange = onCheckedChange)
            .semantics { contentDescription = label }
            .size(MonodotSizes.toggleWidth, MonodotSizes.toggleHeight)
            .clip(RoundedCornerShape(999.dp)).background(track).border(BorderStroke(1.dp, c.lineStrong), RoundedCornerShape(999.dp)),
        contentAlignment = if (checked) Alignment.CenterEnd else Alignment.CenterStart,
    ) { Box(Modifier.padding(4.dp).size(thumbSize).clip(RoundedCornerShape(999.dp)).background(thumb)) }
}

@Composable
fun MDCheckbox(checked: Boolean, onCheckedChange: (Boolean) -> Unit, label: String, modifier: Modifier = Modifier) {
    val c = Monodot.colors
    val shape = RoundedCornerShape(MonodotSizes.checkboxRadius)
    Row(
        modifier.heightIn(min = MonodotSizes.hitMin).toggleable(value = checked, role = Role.Checkbox, onValueChange = onCheckedChange),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(MonodotSizes.space3),
    ) {
        Box(
            Modifier.size(MonodotSizes.checkboxSize).clip(shape).background(if (checked) c.checkboxChecked else androidx.compose.ui.graphics.Color.Transparent)
                .border(BorderStroke(1.5.dp, if (checked) c.checkboxChecked else c.checkboxBorder), shape),
            contentAlignment = Alignment.Center,
        ) { if (checked) BasicText("✓", style = MonodotType.body(c.checkboxMark)) }
        MDText(label)
    }
}

@Composable
fun MDInput(
    value: String, onValueChange: (String) -> Unit, label: String, modifier: Modifier = Modifier,
    error: String? = null, placeholder: String = "",
) {
    val c = Monodot.colors
    val shape = RoundedCornerShape(MonodotSizes.inputRadius)
    Column(modifier, verticalArrangement = Arrangement.spacedBy(MonodotSizes.space2)) {
        MDText(label, label = true, muted = true)
        BasicTextField(
            value = value, onValueChange = onValueChange, singleLine = true,
            textStyle = MonodotType.body(c.ink), cursorBrush = SolidColor(c.ink),
            modifier = Modifier.fillMaxWidth().semantics { if (error != null) this.error(error) },
            decorationBox = { inner ->
                Box(
                    Modifier.fillMaxWidth().heightIn(min = MonodotSizes.inputHeight).clip(shape).background(c.inputBg)
                        .border(BorderStroke(1.dp, if (error != null) c.inputBorderError else c.inputBorder), shape)
                        .padding(horizontal = MonodotSizes.inputPaddingX),
                    contentAlignment = Alignment.CenterStart,
                ) {
                    if (value.isEmpty() && placeholder.isNotEmpty()) BasicText(placeholder, style = MonodotType.body(c.ink3))
                    inner()
                }
            },
        )
        if (error != null) BasicText(error, style = MonodotType.body(c.accentText))
    }
}

@Composable
fun MDProgress(fraction: Float, modifier: Modifier = Modifier, label: String = "Progress") {
    val c = Monodot.colors
    val f = fraction.coerceIn(0f, 1f)
    val shape = RoundedCornerShape(999.dp)
    Box(
        modifier.fillMaxWidth().height(MonodotSizes.progressHeight).clip(shape).background(c.progressTrack)
            .semantics { contentDescription = label; progressBarRangeInfo = ProgressBarRangeInfo(f, 0f..1f) },
    ) { Box(Modifier.fillMaxWidth(f).fillMaxHeight().background(c.progressFill)) }
}

/** Error/info message. Red text is allowed here: it is the error signal. */
@Composable
fun MDAlert(title: String, message: String, modifier: Modifier = Modifier, error: Boolean = false) {
    val c = Monodot.colors
    val shape = RoundedCornerShape(MonodotSizes.buttonRadius)
    Column(
        modifier.fillMaxWidth().clip(shape).background(if (error) c.accentSoft else c.surface)
            .border(BorderStroke(1.dp, if (error) c.accent else c.line), shape).padding(MonodotSizes.space4)
            .semantics { liveRegion = LiveRegionMode.Assertive },
        verticalArrangement = Arrangement.spacedBy(MonodotSizes.space1),
    ) {
        BasicText(title, style = MonodotType.body(if (error) c.accentText else c.ink))
        BasicText(message, style = MonodotType.body(c.ink2))
    }
}

@Composable
fun MDListItem(title: String, modifier: Modifier = Modifier, subtitle: String? = null, onClick: (() -> Unit)? = null) {
    val c = Monodot.colors
    Column(modifier) {
        Row(
            Modifier.fillMaxWidth().heightIn(min = MonodotSizes.listRowMinHeight)
                .then(if (onClick != null) Modifier.clickable(role = Role.Button, onClick = onClick) else Modifier)
                .padding(vertical = MonodotSizes.space2),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(Modifier.weight(1f)) {
                BasicText(title, style = MonodotType.body(c.ink), maxLines = 1, overflow = TextOverflow.Ellipsis)
                if (subtitle != null) BasicText(subtitle, style = MonodotType.body(c.ink2), maxLines = 2, overflow = TextOverflow.Ellipsis)
            }
        }
        MDDivider()
    }
}

// Placeholder so the 44dp rule is visible in one place; toggles already size to >= hitMin via the outer Box.
private fun Modifier.minimumInteractiveComponentSizeCompat(): Modifier = this.sizeIn(minWidth = MonodotSizes.hitMin, minHeight = MonodotSizes.hitMin)
