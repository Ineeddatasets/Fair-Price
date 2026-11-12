import { router } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, RefreshControl, View } from "react-native";
import { searchList } from "@shared/search";
import { CategoryRow, ChipRow, EmptyState, H1, Screen, SearchBox, useSearchable } from "@/components/parts";
import { Button, Chip, T } from "@/components/ui";
import { useT } from "@/data/prefs";
import { summarize } from "@/data/stats";
import { useData } from "@/data/store";
import { useTheme } from "@/theme/theme";

const GROUPS = ["All", "Transport", "Home services", "Repairs", "Personal care", "Market"];

export default function SearchScreen() {
  const { c } = useTheme();
  const { t, group: groupName } = useT();
  const { snapshot, status, refresh } = useData();
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All");
  const [refreshing, setRefreshing] = useState(false);

  const searchable = useSearchable(snapshot?.categories ?? []);
  const summaries = useMemo(() => (snapshot ? snapshot.categories.map((cat) => summarize(snapshot, cat)) : []), [snapshot]);

  const list = useMemo(() => {
    if (query.trim()) {
      const bySlug = new Map(summaries.map((s) => [s.category.slug, s]));
      return searchList(query, searchable).map((h) => bySlug.get(h.slug)!).filter(Boolean);
    }
    return group === "All" ? summaries : summaries.filter((s) => s.category.group === group);
  }, [query, group, summaries, searchable]);

  const searching = query.trim().length > 0;

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={c.ink2}
          onRefresh={async () => {
            setRefreshing(true);
            await refresh();
            setRefreshing(false);
          }}
        />
      }
    >
      <H1>{t.search.title}</H1>
      <View style={{ marginTop: 20 }}>
        <SearchBox value={query} onChange={setQuery} placeholder={t.search.placeholder} />
      </View>

      {!searching && (
        <View style={{ marginTop: 14 }}>
          <ChipRow>
            {GROUPS.map((g) => (
              <Chip key={g} label={groupName(g)} active={group === g} onPress={() => setGroup(g)} />
            ))}
          </ChipRow>
        </View>
      )}

      <T size={14} tone="ink2" style={{ marginTop: 26, marginBottom: 10, marginLeft: 4 }}>
        {searching ? t.search.matches(list.length) : group === "All" ? t.search.popular : groupName(group)}
      </T>

      {status === "loading" && !snapshot ? (
        <View style={{ paddingVertical: 48, alignItems: "center", gap: 12 }}>
          <ActivityIndicator color={c.ink2} />
          <T tone="ink2">{t.search.loading}</T>
        </View>
      ) : status === "offline-empty" ? (
        <EmptyState title={t.search.cantReachTitle} body={t.search.cantReachBody} action={<Button label={t.search.tryAgain} variant="ink" onPress={refresh} />} />
      ) : searching && list.length === 0 ? (
        <EmptyState
          title={t.search.noResultsTitle(query.trim())}
          body={t.search.noResultsBody}
          action={
            <>
              <Button label={t.search.askInstead} variant="ink" onPress={() => router.navigate({ pathname: "/ask", params: { q: query.trim() } })} />
              <Button label={t.tabs.add} variant="ghost" onPress={() => router.navigate("/add")} />
            </>
          }
        />
      ) : (
        <View style={{ gap: 8 }}>
          {list.map((s) => (
            <CategoryRow key={s.category.slug} item={s} />
          ))}
        </View>
      )}

      {!searching && snapshot && (
        <T size={13} tone="ink2" style={{ marginTop: 24, marginHorizontal: 4 }}>
          {t.search.footnote}
        </T>
      )}
    </Screen>
  );
}
