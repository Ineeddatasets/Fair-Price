import { haptic as h } from "./haptics";
import type { ReactNode } from "react";
import { Pressable, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { usePrefs } from "@/data/prefs";
import { CJK } from "@/i18n";
import { font, radius, useTheme } from "@/theme/theme";

type Tone = "ink" | "ink2" | "ink3" | "accentInk" | "bg";
type Weight = keyof typeof font;

/** Text in Geist. `num` turns on tabular figures for prices. */
export function T({
  size = 16,
  weight = "regular",
  tone = "ink",
  num,
  tight,
  style,
  ...rest
}: TextProps & { size?: number; weight?: Weight; tone?: Tone; num?: boolean; tight?: boolean; style?: StyleProp<TextStyle> }) {
  const { c } = useTheme();
  const { prefs } = usePrefs();
  const cjk = CJK.has(prefs.lang);
  const color = tone === "bg" ? c.bg : c[tone];
  // CJK glyphs come from the system font and need more line height and no negative tracking.
  const tracking = cjk ? 0 : size >= 28 ? -size * 0.04 : size >= 20 ? -size * 0.02 : 0;
  const lineHeight = tight ? size * (cjk ? 1.22 : 1.08) : size * (cjk ? 1.5 : 1.38);
  return (
    <Text
      maxFontSizeMultiplier={size >= 28 ? 1.15 : 1.35}
      {...rest}
      style={[
        {
          fontFamily: font[weight],
          fontSize: size,
          lineHeight,
          letterSpacing: tracking,
          color,
          fontVariant: num ? ["tabular-nums"] : undefined,
        },
        style,
      ]}
    />
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Pressable with a spring "push" and a light haptic tick. */
export function Press({
  children,
  style,
  haptic = true,
  onPress,
  ...rest
}: PressableProps & { style?: StyleProp<ViewStyle>; haptic?: boolean; children: ReactNode }) {
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={() => scale.set(withSpring(0.96, { damping: 18, stiffness: 400 }))}
      onPressOut={() => scale.set(withSpring(1, { damping: 14, stiffness: 300 }))}
      onPress={(e) => {
        if (haptic) h.tick();
        onPress?.(e);
      }}
      style={[style, anim]}
    >
      {children}
    </AnimatedPressable>
  );
}

export function Button({
  label,
  onPress,
  variant = "primary",
  icon,
  disabled,
  big,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "ink" | "ghost";
  icon?: ReactNode;
  disabled?: boolean;
  big?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const bg = variant === "primary" ? c.accent : variant === "ink" ? c.ink : "transparent";
  const tone: Tone = variant === "primary" ? "accentInk" : variant === "ink" ? "bg" : "ink";
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[
        {
          height: big ? 58 : 48,
          paddingHorizontal: big ? 28 : 20,
          borderRadius: radius.pill,
          backgroundColor: bg,
          borderWidth: variant === "ghost" ? 1 : 0,
          borderColor: c.line,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: disabled ? 0.4 : 1,
        },
        style,
      ]}
    >
      {icon}
      <T size={big ? 17 : 15} weight="semibold" tone={tone} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ flexShrink: 1 }}>
        {label}
      </T>
    </Press>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  const { c } = useTheme();
  return (
    <Press
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={{
        height: 38,
        paddingHorizontal: 15,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: active ? c.ink : c.line,
        backgroundColor: active ? c.ink : "transparent",
        justifyContent: "center",
      }}
    >
      <T size={14} weight={active ? "medium" : "regular"} tone={active ? "bg" : "ink"}>
        {label}
      </T>
    </Press>
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <View style={[{ backgroundColor: c.surface, borderRadius: radius.panel, borderWidth: 1, borderColor: c.line, padding: 20, overflow: "hidden" }, style]}>
      {children}
    </View>
  );
}

export function Logo({ size = 18 }: { size?: number }) {
  const { c } = useTheme();
  const box = size * 1.35;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View style={{ width: box, height: box, borderRadius: box * 0.3, backgroundColor: c.accent, alignItems: "center", justifyContent: "center" }}>
        <View style={{ position: "absolute", width: 2.5, top: box * 0.2, bottom: box * 0.2, borderRadius: 2, backgroundColor: c.accentInk }} />
        <View style={{ position: "absolute", height: 2, left: box * 0.17, right: box * 0.17, borderRadius: 2, backgroundColor: c.accentInk, opacity: 0.35 }} />
      </View>
      <T size={size} weight="semibold">
        Fair Price
      </T>
    </View>
  );
}
