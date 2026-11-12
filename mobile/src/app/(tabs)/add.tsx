import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, CheckCircle, CloudArrowUp, Hourglass, NavigationArrow } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { Keyboard, Switch, View } from "react-native";
import Animated, { FadeIn, FadeInRight, FadeOutLeft, ReduceMotion } from "react-native-reanimated";
import { haptic } from "@/components/haptics";
import { CategoryField, FilterBar, H1, PriceInput, Screen } from "@/components/parts";
import { Button, Press, T } from "@/components/ui";
import { nearestArea } from "@/data/location";
import { useMoney, usePrefs, useT } from "@/data/prefs";
import { useData } from "@/data/store";
import { radius, useTheme } from "@/theme/theme";

type Done = { kind: "live" | "held"; count: number; amount: number } | { kind: "queued"; amount: number };

export default function AddScreen() {
  const { c } = useTheme();
  const { t, catName, unit } = useT();
  const money = useMoney();
  const { prefs, update } = usePrefs();
  const params = useLocalSearchParams<{ category?: string; area?: string }>();
  const { snapshot, addReport } = useData();

  const [step, setStep] = useState(0);
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [area, setArea] = useState(prefs.area);
  const [tags, setTags] = useState<Record<string, string>>({});
  const [haggled, setHaggled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  // Tabs stay mounted, so apply new params whenever another screen sends us here.
  const paramKey = `${params.category ?? ""}|${params.area ?? ""}`;
  const [appliedKey, setAppliedKey] = useState<string | null>(null);
  if (paramKey !== appliedKey) {
    setAppliedKey(paramKey);
    if (params.category) {
      setCategory(params.category);
      setTags({});
      setStep(1);
      setDone(null);
    }
    if (params.area) setArea(params.area);
  }

  // Preselect the nearest area once we reach the last screen.
  useEffect(() => {
    if (step === 2 && !area) nearestArea().then((s) => s && setArea((a) => a || s));
  }, [step, area]);

  const cat = snapshot?.categories.find((x) => x.slug === category);

  function next() {
    setError(null);
    if (step === 0 && !cat) return setError(t.add.errCategory);
    if (step === 1) {
      const n = Number(amount);
      if (!amount || !Number.isFinite(n) || n <= 0) return setError(t.add.errAmount);
      Keyboard.dismiss();
    }
    setStep((s) => s + 1);
  }

  async function submit() {
    if (!area) return setError(t.add.errArea);
    setError(null);
    setPending(true);
    const res = await addReport({ category, area, amount: Number(amount), tags, haggled });
    setPending(false);
    const cents = Math.round(Number(amount) * 100);
    if (res.kind === "rejected") {
      haptic.error();
      return setError(res.error);
    }
    haptic.success();
    update({ area });
    if (res.kind === "queued") setDone({ kind: "queued", amount: cents });
    else if (res.kind === "saved") setDone({ kind: res.status, count: res.count, amount: cents });
  }

  function reset() {
    setDone(null);
    setStep(0);
    setCategory("");
    setAmount("");
    setTags({});
    setHaggled(false);
    router.setParams({ category: undefined, area: undefined });
  }

  if (done) {
    const Icon = done.kind === "live" ? CheckCircle : done.kind === "held" ? Hourglass : CloudArrowUp;
    const title = done.kind === "live" ? t.add.doneLive : done.kind === "held" ? t.add.doneHeld : t.add.doneQueued;
    const body =
      done.kind === "live"
        ? t.add.bodyLive(money.peso(done.amount), cat ? catName(cat) : "", done.count)
        : done.kind === "held"
          ? t.add.bodyHeld(money.peso(done.amount))
          : t.add.bodyQueued(money.peso(done.amount));
    return (
      <Screen>
        <Animated.View entering={FadeIn.duration(400).reduceMotion(ReduceMotion.System)} style={{ paddingTop: 20 }}>
          <Icon size={52} color={c.ink} weight="bold" />
          <View style={{ marginTop: 16 }}>
            <H1>{title}</H1>
          </View>
          <T tone="ink2" style={{ marginTop: 12 }}>
            {body}
          </T>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 26 }}>
            <Button label={t.add.seeRange} variant="ink" onPress={() => router.push({ pathname: "/p/[slug]", params: { slug: category, area } })} />
            <Button label={t.add.another} variant="ghost" onPress={reset} />
          </View>
        </Animated.View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 40 }}>
        {step > 0 && (
          <Press
            onPress={() => {
              setError(null);
              setStep((s) => s - 1);
            }}
            accessibilityRole="button"
            accessibilityLabel={t.add.back}
            style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: c.line, alignItems: "center", justifyContent: "center" }}
          >
            <ArrowLeft size={18} color={c.ink} weight="bold" />
          </Press>
        )}
        <View style={{ flex: 1, flexDirection: "row", gap: 6 }} accessibilityLabel={t.add.part(step + 1)}>
          {t.add.titles.map((_, i) => (
            <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? c.ink : c.surface2 }} />
          ))}
        </View>
      </View>

      <Animated.View
        key={step}
        entering={FadeInRight.duration(380).reduceMotion(ReduceMotion.System)}
        exiting={FadeOutLeft.duration(200).reduceMotion(ReduceMotion.System)}
        style={{ marginTop: 28 }}
      >
        <H1>{t.add.titles[step]}</H1>

        {step === 0 && (
          <View style={{ marginTop: 24 }}>
            <CategoryField
              categories={snapshot?.categories ?? []}
              value={category}
              onChange={(s) => {
                setCategory(s);
                setTags({});
                setError(null);
                setStep(1);
              }}
              label={t.add.searchList}
              placeholder={t.check.pickCategory}
              error={error ?? undefined}
            />
          </View>
        )}

        {step === 1 && (
          <View style={{ marginTop: 24 }}>
            <T tone="ink2" style={{ marginBottom: 18 }}>
              {cat ? `${catName(cat)}, ${unit(cat.unit)}` : ""}
            </T>
            <PriceInput
              label={t.add.amountPaid}
              value={amount}
              onChange={(v) => {
                setAmount(v);
                setError(null);
              }}
              onSubmit={next}
              error={error}
              help={t.add.amountHelp}
              autoFocus
            />
          </View>
        )}

        {step === 2 && cat && snapshot && (
          <View style={{ marginTop: 24, gap: 22 }}>
            <Press
              onPress={async () => {
                const s = await nearestArea();
                if (s) setArea(s);
              }}
              accessibilityRole="button"
              style={{ flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", paddingVertical: 4 }}
            >
              <NavigationArrow size={16} color={c.ink} weight="bold" />
              <T size={14} weight="medium" style={{ textDecorationLine: "underline" }}>
                {t.filters.useLocation}
              </T>
            </Press>
            <FilterBar
              areas={snapshot.areas}
              tagSchema={cat.tagSchema}
              area={area}
              tags={tags}
              onArea={(a) => {
                setArea(a);
                setError(null);
              }}
              onTag={(k, v) => {
                const n = { ...tags, [k]: v };
                if (!v) delete n[k];
                setTags(n);
              }}
              allLabel={null}
            />
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 16, borderRadius: radius.panel, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 18, paddingVertical: 14 }}
            >
              <View style={{ flex: 1 }}>
                <T size={15} weight="medium">
                  {t.add.haggledTitle}
                </T>
                <T size={13} tone="ink2">
                  {t.add.haggledBody}
                </T>
              </View>
              <Switch
                value={haggled}
                onValueChange={setHaggled}
                trackColor={{ false: c.surface2, true: c.ink }}
                thumbColor={haggled ? c.accent : c.surface}
                ios_backgroundColor={c.surface2}
                accessibilityLabel={t.add.haggledTitle}
              />
            </View>
            {error && (
              <T size={14} weight="medium">
                {error}
              </T>
            )}
          </View>
        )}
      </Animated.View>

      {step > 0 && (
        <View style={{ marginTop: 28 }}>
          <Button label={step < 2 ? t.add.next : pending ? t.add.saving : t.add.submit} big disabled={pending} onPress={step < 2 ? next : submit} />
        </View>
      )}
    </Screen>
  );
}
