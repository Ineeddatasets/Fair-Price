import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import { Camera, Check as CheckIcon, Copy, NavigationArrow } from "phosphor-react-native";
import { useRef, useState } from "react";
import { Keyboard, View, type ScrollView } from "react-native";
import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";
import { checkQuote, type QuoteCheck, type Range } from "@shared/pricing";
import { haptic } from "@/components/haptics";
import { CategoryField, EmptyState, FilterBar, H1, PriceInput, Screen } from "@/components/parts";
import { RangeStrip } from "@/components/RangeStrip";
import { Button, Panel, Press, T } from "@/components/ui";
import { nearestArea } from "@/data/location";
import { useMoney, usePrefs, useT } from "@/data/prefs";
import { statsFor, tagsFromParams } from "@/data/stats";
import { useData } from "@/data/store";
import { radius, useTheme } from "@/theme/theme";

type Result = { quote: number; range: Range; check: QuoteCheck | null; areaName: string; category: string; area: string };

export default function CheckScreen() {
  const { c } = useTheme();
  const { t } = useT();
  const { prefs, update } = usePrefs();
  const params = useLocalSearchParams<Record<string, string>>();
  const { snapshot } = useData();
  const scroll = useRef<ScrollView>(null);

  const [category, setCategory] = useState("");
  const [area, setArea] = useState(prefs.area);
  const [tags, setTags] = useState<Record<string, string>>({});
  const [quote, setQuote] = useState("");
  const [errors, setErrors] = useState<{ category?: string; quote?: string }>({});
  const [result, setResult] = useState<Result | null>(null);
  const [locating, setLocating] = useState(false);

  // Tabs stay mounted, so apply new params whenever another screen sends us here.
  const paramKey = JSON.stringify(params);
  const [appliedKey, setAppliedKey] = useState<string | null>(null);
  if (paramKey !== appliedKey) {
    setAppliedKey(paramKey);
    if (params.category) {
      setCategory(params.category);
      setTags(tagsFromParams(params));
      setResult(null);
    }
    if (params.area !== undefined) setArea(params.area);
    if (params.quote) setQuote(params.quote);
  }

  const cat = snapshot?.categories.find((x) => x.slug === category);

  function pickArea(a: string) {
    setArea(a);
    setResult(null);
    if (a) update({ area: a });
  }

  async function locate() {
    setLocating(true);
    const slug = await nearestArea();
    setLocating(false);
    if (slug) pickArea(slug);
  }

  function run() {
    Keyboard.dismiss();
    const amount = Number(quote);
    const next: typeof errors = {};
    if (!cat) next.category = t.check.errCategory;
    if (!quote || !Number.isFinite(amount) || amount <= 0) next.quote = t.check.errAmount;
    setErrors(next);
    if (next.category || next.quote || !snapshot || !cat) return;

    const cents = Math.round(amount * 100);
    const { range } = statsFor(snapshot, cat.slug, { area, tags });
    const check = range.enough ? checkQuote(cents, range) : null;
    setResult({ quote: cents, range, check, areaName: snapshot.areas.find((a) => a.slug === area)?.name ?? t.filters.allMetro, category: cat.slug, area });
    if (check?.verdict === "high") haptic.warning();
    else if (check) haptic.success();
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 150);
  }

  return (
    <Screen ref={scroll}>
      <H1>{t.check.title}</H1>
      <T tone="ink2" style={{ marginTop: 10 }}>
        {t.check.intro}
      </T>

      <Press
        onPress={() => router.push("/scan")}
        accessibilityRole="button"
        style={{ marginTop: 18, flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: radius.panel, backgroundColor: c.surface2 }}
      >
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.accent, alignItems: "center", justifyContent: "center" }}>
          <Camera size={20} color={c.accentInk} weight="bold" />
        </View>
        <T size={15} weight="semibold" style={{ flex: 1 }}>
          {t.check.scan}
        </T>
      </Press>

      <Panel style={{ marginTop: 14, gap: 24 }}>
        <CategoryField
          categories={snapshot?.categories ?? []}
          value={category}
          onChange={(s) => {
            setCategory(s);
            setTags({});
            setResult(null);
            setErrors((e) => ({ ...e, category: undefined }));
          }}
          label={t.check.quoteFor}
          placeholder={t.check.pickCategory}
          error={errors.category}
        />
        <PriceInput
          label={t.check.quoteGiven}
          value={quote}
          onChange={(v) => {
            setQuote(v);
            setResult(null);
            setErrors((e) => ({ ...e, quote: undefined }));
          }}
          onSubmit={run}
          error={errors.quote}
        />
        {cat && snapshot && (
          <>
            <Press onPress={locate} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", paddingVertical: 4 }}>
              <NavigationArrow size={16} color={c.ink} weight="bold" />
              <T size={14} weight="medium" style={{ textDecorationLine: "underline" }}>
                {locating ? t.filters.finding : t.filters.useLocation}
              </T>
            </Press>
            <FilterBar
              areas={snapshot.areas}
              tagSchema={cat.tagSchema}
              area={area}
              tags={tags}
              onArea={pickArea}
              onTag={(k, v) => {
                const n = { ...tags, [k]: v };
                if (!v) delete n[k];
                setTags(n);
                setResult(null);
              }}
              areaLabel={t.filters.whereAreYou}
              allLabel={t.filters.anywhere}
            />
          </>
        )}
        <Button label={t.check.button} big onPress={run} />
      </Panel>

      {result && (
        <Animated.View entering={FadeInDown.duration(500).reduceMotion(ReduceMotion.System)} style={{ marginTop: 16 }}>
          <Verdict result={result} />
        </Animated.View>
      )}
    </Screen>
  );
}

function Verdict({ result }: { result: Result }) {
  const { c } = useTheme();
  const { t } = useT();
  const money = useMoney();
  const { check, range, quote } = result;

  if (!check) return <EmptyState title={t.check.notEnoughTitle} body={t.check.notEnoughBody} />;

  const pct = Math.round(Math.abs(check.vsMedian) * 100);
  const comparison = pct < 3 ? t.check.atMedian(money.peso(quote)) : t.check.vsMedian(money.peso(quote), pct, check.vsMedian > 0, money.peso(range.median));
  const counter = check.counter < quote;
  const counterAlt = money.alt(check.counter);

  return (
    <View style={{ borderRadius: radius.panel, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, overflow: "hidden" }}>
      <View style={{ padding: 20 }}>
        <T size={13} tone="ink2">
          {result.areaName}
        </T>
        <T size={28} weight="semibold" tight style={{ marginTop: 4 }}>
          {t.check.headline[check.verdict]}
        </T>
        <T tone="ink2" style={{ marginTop: 8 }}>
          {comparison}
        </T>
        <View style={{ marginTop: 30 }}>
          <RangeStrip range={range} quote={quote} />
        </View>
        <T size={12} tone="ink2" style={{ marginTop: 16 }}>
          {t.check.basedOn(range.count)}
        </T>
      </View>

      <View style={{ backgroundColor: c.accent, padding: 20 }}>
        {counter ? (
          <>
            <T size={14} weight="medium" tone="accentInk">
              {t.check.tryOffering}
            </T>
            <View style={{ flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: 10 }}>
              <T size={44} weight="semibold" tone="accentInk" num tight>
                {money.peso(check.counter)}
              </T>
              {counterAlt && (
                <T size={15} tone="accentInk" num style={{ opacity: 0.75 }}>
                  {counterAlt}
                </T>
              )}
            </View>
            <View style={{ marginTop: 16 }}>
              <Script hint={t.check.sayIt} text={`Kuya, ${money.peso(check.counter)} na lang po?`} meaning={t.check.meaning(money.peso(check.counter))} />
            </View>
          </>
        ) : (
          <>
            <T size={21} weight="semibold" tone="accentInk">
              {check.verdict === "low" ? t.check.goodDeal : t.check.fairEnough}
            </T>
            <T tone="accentInk" style={{ marginTop: 6, opacity: 0.8 }}>
              {check.verdict === "low" ? t.check.goodDealBody : t.check.fairEnoughBody}
            </T>
          </>
        )}
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, padding: 16 }}>
        <Button
          label={t.check.addPaid}
          variant="ink"
          style={{ flexGrow: 1 }}
          onPress={() => router.navigate({ pathname: "/add", params: { category: result.category, area: result.area } })}
        />
        <Button
          label={t.check.reports}
          variant="ghost"
          style={{ flexGrow: 1 }}
          onPress={() => router.push({ pathname: "/p/[slug]", params: { slug: result.category, area: result.area } })}
        />
      </View>
    </View>
  );
}

/** The phrase to say (or show) to the seller, with its meaning. Tap to copy. */
function Script({ text, hint, meaning }: { text: string; hint: string; meaning: string }) {
  const { c } = useTheme();
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  return (
    <Press
      onPress={async () => {
        await Clipboard.setStringAsync(text).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
      accessibilityRole="button"
      accessibilityLabel={`${t.check.copy}: ${text}`}
      style={{ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radius.inner, backgroundColor: "rgba(18,20,19,0.08)", paddingHorizontal: 16, paddingVertical: 12 }}
    >
      <View style={{ flex: 1 }}>
        <T size={11} weight="medium" tone="accentInk" style={{ opacity: 0.7 }}>
          {hint}
        </T>
        <T size={17} weight="semibold" tone="accentInk">
          {`“${text}”`}
        </T>
        <T size={13} tone="accentInk" style={{ opacity: 0.75 }}>
          {meaning}
        </T>
      </View>
      {copied ? <CheckIcon size={18} color={c.accentInk} weight="bold" /> : <Copy size={18} color={c.accentInk} weight="bold" />}
    </Press>
  );
}
