import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, Handshake, Plus, Scales } from "phosphor-react-native";
import { useMemo, useState } from "react";
import { View } from "react-native";
import { EmptyState, FilterBar, Screen } from "@/components/parts";
import { RangeStrip } from "@/components/RangeStrip";
import { Button, Panel, Press, T } from "@/components/ui";
import { useMoney, usePrefs, useT } from "@/data/prefs";
import { statsFor, tagsFromParams } from "@/data/stats";
import { useData } from "@/data/store";
import { radius, useTheme } from "@/theme/theme";

export default function CategoryScreen() {
  const { c } = useTheme();
  const { t, catName, unit, tagValue } = useT();
  const money = useMoney();
  const { update } = usePrefs();
  const params = useLocalSearchParams<Record<string, string>>();
  const { snapshot } = useData();
  const [area, setArea] = useState(typeof params.area === "string" ? params.area : "");
  const [tags, setTags] = useState(() => tagsFromParams(params));
  // Read the clock once per visit; "3 days ago" doesn't need to tick.
  const [now] = useState(() => Date.now());

  const cat = snapshot?.categories.find((x) => x.slug === params.slug);
  const stats = useMemo(() => (snapshot && cat ? statsFor(snapshot, cat.slug, { area, tags }) : null), [snapshot, cat, area, tags]);

  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));

  if (!snapshot || !cat || !stats) {
    return (
      <Screen tabs={false}>
        <EmptyState title={t.category.notFound} body={t.category.notFoundBody} action={<Button label={t.category.allPrices} variant="ink" onPress={back} />} />
      </Screen>
    );
  }

  const { range } = stats;
  const areaName = snapshot.areas.find((a) => a.slug === area)?.name ?? t.filters.allMetro;
  const context = [areaName, ...Object.values(tags).map(tagValue)].join(", ");
  const tagParams = Object.fromEntries(Object.entries(tags).map(([k, v]) => [`tag.${k}`, v]));
  const altLow = money.alt(range.p25);
  const altHigh = money.alt(range.p75);
  const ago = (ms: number) => {
    const days = Math.floor((now - ms) / 86_400_000);
    if (days < 1) return t.category.today;
    if (days === 1) return t.category.yesterday;
    if (days < 30) return t.category.daysAgo(days);
    return t.category.monthsAgo(Math.floor(days / 30));
  };

  return (
    <Screen tabs={false}>
      <Press onPress={back} accessibilityRole="button" accessibilityLabel={t.category.allPrices} style={{ flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", paddingVertical: 8, paddingRight: 12 }}>
        <ArrowLeft size={16} color={c.ink2} weight="bold" />
        <T size={14} tone="ink2">
          {t.category.allPrices}
        </T>
      </Press>

      <T size={32} weight="semibold" tight style={{ marginTop: 10 }} accessibilityRole="header">
        {catName(cat)}
      </T>
      <T tone="ink2" style={{ marginTop: 6 }}>
        {context}, {unit(cat.unit)}
      </T>

      <Panel style={{ marginTop: 20, padding: 20 }}>
        {range.enough ? (
          <>
            <T size={13} tone="ink2">
              {t.category.typicalRange(range.count, range.excluded)}
            </T>
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 8, marginTop: 6 }}>
              <T size={34} weight="semibold" num>
                {money.peso(range.p25)}
              </T>
              <T size={22} tone="ink3">
                {t.category.to}
              </T>
              <T size={34} weight="semibold" num>
                {money.peso(range.p75)}
              </T>
            </View>
            {altLow && altHigh && (
              <T size={13} tone="ink2" num>
                {altLow} {t.category.to} {altHigh.replace("≈ ", "")}
              </T>
            )}
            <View style={{ marginTop: 26 }}>
              <RangeStrip key={`${area}-${JSON.stringify(tags)}`} range={range} />
            </View>
          </>
        ) : (
          <View style={{ gap: 6, paddingVertical: 6 }}>
            <T size={18} weight="semibold">
              {t.category.notEnoughTitle}
            </T>
            <T tone="ink2">{t.category.notEnoughBody}</T>
          </View>
        )}
      </Panel>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 14 }}>
        <Button
          label={t.category.checkQuote}
          icon={<Scales size={18} color={c.accentInk} weight="bold" />}
          style={{ flexGrow: 1 }}
          onPress={() => router.navigate({ pathname: "/check", params: { category: cat.slug, area, ...tagParams } })}
        />
        <Button
          label={t.category.add}
          variant="ghost"
          icon={<Plus size={18} color={c.ink} weight="bold" />}
          onPress={() => router.navigate({ pathname: "/add", params: { category: cat.slug, area } })}
        />
      </View>

      <T size={19} weight="semibold" style={{ marginTop: 36 }}>
        {t.category.narrow}
      </T>
      <T size={14} tone="ink2" style={{ marginTop: 4, marginBottom: 18 }}>
        {t.category.narrowBody}
      </T>
      <FilterBar
        areas={snapshot.areas}
        tagSchema={cat.tagSchema}
        area={area}
        tags={tags}
        onArea={(a) => {
          setArea(a);
          if (a) update({ area: a });
        }}
        onTag={(k, v) => {
          const next = { ...tags, [k]: v };
          if (!v) delete next[k];
          setTags(next);
        }}
      />

      {stats.recent.length > 0 && (
        <>
          <T size={19} weight="semibold" style={{ marginTop: 36, marginBottom: 12 }}>
            {t.category.recent}
          </T>
          <View style={{ gap: 8 }}>
            {stats.recent.map((r, i) => (
              <View
                key={i}
                style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: c.surface, borderRadius: radius.panel, paddingHorizontal: 16, paddingVertical: 13, gap: 12 }}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T size={14} numberOfLines={1}>
                    {[r.area, ...Object.values(r.tags).map(tagValue)].join(", ")}
                  </T>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 }}>
                    {r.haggled && <Handshake size={13} color={c.ink2} weight="bold" />}
                    <T size={12} tone="ink2">
                      {r.haggled ? `${t.category.haggled}, ` : ""}
                      {ago(r.createdAt)}
                    </T>
                  </View>
                </View>
                <T size={16} weight="semibold" num>
                  {money.peso(r.amount)}
                </T>
              </View>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}
