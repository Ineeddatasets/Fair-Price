import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import Animated, {
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { formatPeso, type Range } from "@shared/pricing";
import { useT } from "@/data/prefs";
import { useTheme } from "@/theme/theme";
import { T } from "./ui";

/** Deterministic vertical jitter so the dots read as a swarm, not a line. */
function jitter(i: number) {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * The signature visual: every report is a dot, the lime band is the typical
 * range (middle half of reports), the tick is the median, the ring is your quote.
 */
export function RangeStrip({
  range,
  quote,
  size = "lg",
  labels = size === "lg",
}: {
  range: Range;
  quote?: number | null;
  size?: "sm" | "lg";
  labels?: boolean;
}) {
  const { c } = useTheme();
  const { t } = useT();
  const [w, setW] = useState(0);
  const lg = size === "lg";
  const H = lg ? 72 : 26;
  const dot = lg ? 8 : 5;

  const domain = useMemo(() => {
    const span = Math.max(range.max - range.min, range.median * 0.2, 1);
    let lo = Math.max(0, range.min - span * 0.08);
    let hi = range.max + span * 0.08;
    if (quote && quote > 0) {
      lo = Math.min(lo, Math.max(0, quote - span * 0.1));
      hi = Math.max(hi, Math.min(quote + span * 0.12, range.max + span * 0.7));
    }
    return { lo, hi };
  }, [range, quote]);

  const x = (v: number) => Math.min(1, Math.max(0, (v - domain.lo) / (domain.hi - domain.lo))) * w;

  const dots = useMemo(() => {
    const step = Math.max(1, Math.ceil(range.kept.length / (lg ? 80 : 36)));
    return range.kept.filter((_, i) => i % step === 0);
  }, [range.kept, lg]);

  // Band grows from the left, marker springs to the quote.
  const band = useSharedValue(0);
  const marker = useSharedValue(0);
  const markerOpacity = useSharedValue(0);
  useEffect(() => {
    band.value = 0;
    band.value = withDelay(120, withTiming(1, { duration: 800, easing: Easing.out(Easing.exp), reduceMotion: ReduceMotion.System }));
  }, [range, w, band]);
  useEffect(() => {
    if (quote && quote > 0 && w > 0) {
      marker.value = withSpring(x(quote), { damping: 15, stiffness: 120, mass: 0.9, reduceMotion: ReduceMotion.System });
      markerOpacity.value = withTiming(1, { duration: 200 });
    } else {
      markerOpacity.value = withTiming(0, { duration: 150 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quote, w, domain]);

  const bandStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: band.value }] }));
  const markerStyle = useAnimatedStyle(() => ({ opacity: markerOpacity.value, transform: [{ translateX: marker.value }] }));

  const clamped = quote != null && quote > domain.hi;

  return (
    <View>
      <View
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        style={{ height: H, marginHorizontal: 10 }}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Typical range ${formatPeso(range.p25)} to ${formatPeso(range.p75)}, median ${formatPeso(range.median)}, from ${range.count} reports.`}
      >
        {w > 0 && (
          <>
            <View style={{ position: "absolute", left: 0, right: 0, top: H / 2, height: 1, backgroundColor: c.line }} />
            <Animated.View
              style={[
                {
                  position: "absolute",
                  top: H * 0.18,
                  bottom: H * 0.18,
                  left: x(range.p25),
                  width: Math.max(x(range.p75) - x(range.p25), 6),
                  borderRadius: lg ? 10 : 6,
                  backgroundColor: c.accentSoft,
                  transformOrigin: "left",
                },
                bandStyle,
              ]}
            />
            {dots.map((v, i) => (
              <Animated.View
                key={`${i}-${v}`}
                entering={FadeIn.delay(200 + i * 8).duration(400).reduceMotion(ReduceMotion.System)}
                style={{
                  position: "absolute",
                  left: x(v) - dot / 2,
                  top: Math.round((lg ? 14 + jitter(i) * (H - 28) : 5 + jitter(i) * (H - 10)) - dot / 2),
                  width: dot,
                  height: dot,
                  borderRadius: dot,
                  backgroundColor: `${c.ink}D9`,
                  borderWidth: lg ? 1.5 : 1,
                  borderColor: c.surface,
                }}
              />
            ))}
            <View
              style={{
                position: "absolute",
                left: x(range.median) - 1,
                top: -6,
                bottom: -6,
                width: 2,
                borderRadius: 2,
                backgroundColor: c.ink,
              }}
            />
            {quote != null && quote > 0 && (
              <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: -14, bottom: -14, width: 0 }, markerStyle]}>
                <View style={{ position: "absolute", left: -1.5, top: 0, bottom: 0, width: 3, borderRadius: 3, backgroundColor: c.ink }} />
                <View
                  style={{
                    position: "absolute",
                    left: lg ? -10 : -7,
                    top: (H + 28) / 2 - (lg ? 10 : 7),
                    width: lg ? 20 : 14,
                    height: lg ? 20 : 14,
                    borderRadius: 20,
                    borderWidth: 3,
                    borderColor: c.ink,
                    backgroundColor: c.accent,
                  }}
                />
              </Animated.View>
            )}
          </>
        )}
      </View>
      {clamped && lg && (
        <T size={11} tone="ink2" style={{ alignSelf: "flex-end", marginTop: 14 }}>
          {t.strip.offChart}
        </T>
      )}
      {labels && (
        <View style={{ flexDirection: "row", marginTop: clamped ? 10 : 20 }}>
          <Stat title={t.strip.lowEnd} value={range.p25} align="left" />
          <Stat title={t.strip.median} value={range.median} align="center" strong />
          <Stat title={t.strip.highEnd} value={range.p75} align="right" />
        </View>
      )}
    </View>
  );
}

function Stat({ title, value, align, strong }: { title: string; value: number; align: "left" | "center" | "right"; strong?: boolean }) {
  return (
    <View style={{ flex: 1 }}>
      <T size={12} tone="ink2" style={{ textAlign: align }}>
        {title}
      </T>
      <T size={strong ? 20 : 16} weight={strong ? "semibold" : "medium"} num style={{ textAlign: align, marginTop: 2 }}>
        {formatPeso(value)}
      </T>
    </View>
  );
}
