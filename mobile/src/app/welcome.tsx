import { AirplaneTilt, House } from "phosphor-react-native";
import { useEffect, useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import Animated, { FadeIn, FadeInRight, ReduceMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChipRow } from "@/components/parts";
import { RangeStrip } from "@/components/RangeStrip";
import { Button, Chip, Logo, Press, T } from "@/components/ui";
import { CURRENCIES, LANG_CURRENCY, usePrefs, useT } from "@/data/prefs";
import { statsFor } from "@/data/stats";
import { useData } from "@/data/store";
import { LANG_NAMES, type Lang } from "@/i18n";
import { radius, useTheme } from "@/theme/theme";

/** In-app landing: what Fair Price is, then two quick choices that tailor the app. */
export default function Welcome() {
  const { c } = useTheme();
  const { t, lang } = useT();
  const { prefs, update } = usePrefs();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [visitor, setVisitor] = useState<boolean | null>(prefs.visitor);
  // Until the person picks one, the suggested currency follows the language they chose.
  const [picked, setPicked] = useState<string | null | undefined>(prefs.currency ?? undefined);
  const currency = picked === undefined ? LANG_CURRENCY[lang] : picked;

  const steps = visitor ? 3 : 2;
  const finish = () => update({ onboarded: true, visitor, currency: visitor ? currency : prefs.currency });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 16) }}>
      <View style={{ height: 56, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Logo />
        <Press onPress={finish} accessibilityRole="button" style={{ paddingHorizontal: 8, paddingVertical: 10 }}>
          <T size={15} weight="medium" tone="ink2">
            {t.welcome.skip}
          </T>
        </Press>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, flexGrow: 1 }}>
        <Animated.View key={step} entering={(step === 0 ? FadeIn : FadeInRight).duration(420).reduceMotion(ReduceMotion.System)} style={{ flex: 1 }}>
          {step === 0 && <Intro />}
          {step === 1 && <WhoAreYou visitor={visitor} onChange={setVisitor} />}
          {step === 2 && <Currency value={currency} onChange={setPicked} />}
        </Animated.View>
      </ScrollView>

      <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 6 }} accessibilityElementsHidden>
          {Array.from({ length: steps }, (_, i) => (
            <View key={i} style={{ width: i === step ? 22 : 6, height: 6, borderRadius: 3, backgroundColor: i === step ? c.ink : c.line }} />
          ))}
        </View>
        <Button
          label={step >= steps - 1 ? t.welcome.start : t.welcome.next}
          big
          disabled={step === 1 && visitor === null}
          onPress={() => (step >= steps - 1 ? finish() : setStep(step + 1))}
        />
      </View>
    </View>
  );
}

function Intro() {
  const { c } = useTheme();
  const { t, lang } = useT();
  const { update } = usePrefs();
  const { snapshot } = useData();

  // A live sample from real data: Makati aircon cleaning, with a quote that moves along the strip.
  const range = useMemo(() => {
    if (!snapshot) return null;
    const r = statsFor(snapshot, "aircon-cleaning", { area: "makati", tags: { type: "split" } }).range;
    return r.enough ? r : null;
  }, [snapshot]);
  const quotes = useMemo(() => (range ? [Math.round(range.max * 1.35), range.median, Math.round(range.p25 * 0.92)] : []), [range]);
  const [qi, setQi] = useState(0);
  useEffect(() => {
    if (!quotes.length) return;
    const id = setInterval(() => setQi((i) => (i + 1) % quotes.length), 2200);
    return () => clearInterval(id);
  }, [quotes.length]);

  return (
    <View style={{ gap: 18 }}>
      <View>
        <T size={13} tone="ink2" style={{ marginBottom: 8 }}>
          {t.welcome.language}
        </T>
        <ChipRow>
          {(Object.keys(LANG_NAMES) as Lang[]).map((l) => (
            <Chip key={l} label={LANG_NAMES[l]} active={lang === l} onPress={() => update({ lang: l })} />
          ))}
        </ChipRow>
      </View>

      <T size={40} weight="semibold" tight style={{ marginTop: 10 }} accessibilityRole="header">
        {t.welcome.slide1Title}
      </T>
      <T size={16} tone="ink2">
        {t.welcome.slide1Body}
      </T>

      {range && (
        <View style={{ marginTop: 8, borderRadius: radius.panel, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, padding: 18 }}>
          <RangeStrip range={range} quote={quotes[qi]} />
        </View>
      )}
    </View>
  );
}

function WhoAreYou({ visitor, onChange }: { visitor: boolean | null; onChange: (v: boolean) => void }) {
  const { t } = useT();
  return (
    <View style={{ gap: 14 }}>
      <T size={34} weight="semibold" tight accessibilityRole="header" style={{ marginBottom: 10 }}>
        {t.welcome.slide2Title}
      </T>
      <Choice active={visitor === true} title={t.welcome.visiting} body={t.welcome.visitingBody} icon="plane" onPress={() => onChange(true)} />
      <Choice active={visitor === false} title={t.welcome.local} body={t.welcome.localBody} icon="house" onPress={() => onChange(false)} />
    </View>
  );
}

function Choice({ active, title, body, icon, onPress }: { active: boolean; title: string; body: string; icon: "plane" | "house"; onPress: () => void }) {
  const { c } = useTheme();
  const Icon = icon === "plane" ? AirplaneTilt : House;
  return (
    <Press
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
        padding: 18,
        borderRadius: radius.panel,
        borderWidth: active ? 2 : 1,
        borderColor: active ? c.ink : c.line,
        backgroundColor: c.surface,
      }}
    >
      <View style={{ width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: active ? c.accent : c.surface2 }}>
        <Icon size={24} color={active ? c.accentInk : c.ink} weight="bold" />
      </View>
      <View style={{ flex: 1 }}>
        <T size={18} weight="semibold">
          {title}
        </T>
        <T size={14} tone="ink2">
          {body}
        </T>
      </View>
    </Press>
  );
}

function Currency({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const { t, lang } = useT();
  const suggested = LANG_CURRENCY[lang];
  const ordered = [...CURRENCIES].sort((a, b) => (a.code === suggested ? -1 : b.code === suggested ? 1 : 0));
  return (
    <View style={{ gap: 18 }}>
      <T size={34} weight="semibold" tight accessibilityRole="header">
        {t.welcome.slide3Title}
      </T>
      <ChipRow wrap>
        {ordered.map((cur) => (
          <Chip key={cur.code} label={cur.code} active={value === cur.code} onPress={() => onChange(cur.code)} />
        ))}
        <Chip label={t.welcome.pesosOnly} active={value === null} onPress={() => onChange(null)} />
      </ChipRow>
    </View>
  );
}
