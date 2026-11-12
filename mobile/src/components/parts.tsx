import { router } from "expo-router";
import { ArrowUpRight, CaretDown, CloudSlash, GearSix, MagnifyingGlass, X } from "phosphor-react-native";
import { useMemo, useState, type ReactNode, type Ref } from "react";
import { FlatList, KeyboardAvoidingView, Modal, Platform, ScrollView, TextInput, View, type ScrollViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { searchList } from "@shared/search";
import { useMoney, useT } from "@/data/prefs";
import type { Summary } from "@/data/stats";
import { useData } from "@/data/store";
import type { Area, Category, TagSchema } from "@/data/types";
import { CATEGORY_NAMES } from "@/i18n/catalog";
import { font, radius, useTheme } from "@/theme/theme";
import { useTabBarSpace } from "./layout";
import { RangeStrip } from "./RangeStrip";
import { Chip, Logo, Press, T } from "./ui";

const GUTTER = 20;

/**
 * Scrollable screen: safe areas, app header, keyboard avoidance, and (on tab
 * screens) enough bottom space that the floating tab bar never covers content.
 */
export function Screen({
  children,
  header = true,
  tabs = true,
  ref,
  ...rest
}: ScrollViewProps & { children: ReactNode; header?: boolean; tabs?: boolean; ref?: Ref<ScrollView> }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        {...rest}
        ref={ref}
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: (tabs ? tabSpace : insets.bottom + 24) + 16,
          paddingHorizontal: GUTTER,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
      >
        {header && <AppHeader />}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function AppHeader({ right }: { right?: ReactNode }) {
  const { c } = useTheme();
  const { t } = useT();
  const { status, queued } = useData();
  const offline = status === "offline-cached" || status === "offline-empty";
  return (
    <View style={{ height: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
      <Logo />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {(offline || queued > 0) && (
          <View
            style={{ flexDirection: "row", alignItems: "center", gap: 6, height: 32, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: c.surface2 }}
            accessibilityLabel={offline ? t.header.offline : t.header.waiting(queued)}
          >
            <CloudSlash size={15} color={c.ink} weight="bold" />
            <T size={12} weight="medium">
              {offline ? t.header.offline : t.header.waiting(queued)}
            </T>
          </View>
        )}
        {right}
        <IconButton label={t.header.settings} onPress={() => router.push("/settings")}>
          <GearSix size={19} color={c.ink} weight="bold" />
        </IconButton>
      </View>
    </View>
  );
}

export function IconButton({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  const { c } = useTheme();
  return (
    <Press
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: c.line, alignItems: "center", justifyContent: "center" }}
    >
      {children}
    </Press>
  );
}

export function H1({ children }: { children: ReactNode }) {
  return (
    <T size={34} weight="semibold" tight accessibilityRole="header">
      {children}
    </T>
  );
}

export function SearchBox({ value, onChange, placeholder, autoFocus }: { value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean }) {
  const { c } = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View
      style={{
        height: 56,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: focus ? c.ink : c.line,
        backgroundColor: c.surface,
        flexDirection: "row",
        alignItems: "center",
        paddingLeft: 18,
        paddingRight: 6,
        gap: 10,
      }}
    >
      <MagnifyingGlass size={20} color={c.ink2} weight="bold" />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={c.ink2}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        autoFocus={autoFocus}
        returnKeyType="search"
        autoCorrect={false}
        accessibilityLabel={placeholder}
        style={{ flex: 1, minWidth: 0, fontFamily: font.regular, fontSize: 16, color: c.ink, height: "100%" }}
      />
      {value.length > 0 && (
        <Press onPress={() => onChange("")} accessibilityLabel="Clear" style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}>
          <X size={18} color={c.ink2} weight="bold" />
        </Press>
      )}
    </View>
  );
}

export function variantParams(variant: Record<string, string>) {
  return Object.fromEntries(Object.entries(variant).map(([k, v]) => [`tag.${k}`, v]));
}

/** Searchable categories in the current language: English name, aliases and every translated name. */
export function useSearchable(categories: Category[]) {
  return useMemo(
    () => categories.map((c) => ({ ...c, aliases: [...c.aliases, ...Object.values(CATEGORY_NAMES[c.slug] ?? {})] })),
    [categories],
  );
}

export function CategoryRow({ item }: { item: Summary }) {
  const { c } = useTheme();
  const { t, catName, unit, tagValue } = useT();
  const money = useMoney();
  const variant = Object.values(item.variant).map(tagValue).join(", ");
  const alt = item.range.enough ? money.alt(item.range.median) : null;
  return (
    <Press
      onPress={() => router.push({ pathname: "/p/[slug]", params: { slug: item.category.slug, ...variantParams(item.variant) } })}
      accessibilityRole="link"
      accessibilityLabel={`${catName(item.category)}, ${money.peso(item.range.median)}`}
      style={{ backgroundColor: c.surface, borderRadius: radius.panel, paddingHorizontal: 18, paddingVertical: 16, gap: 12 }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T size={16} weight="medium" numberOfLines={2}>
            {catName(item.category)}
          </T>
          <T size={13} tone="ink2" numberOfLines={1}>
            {variant ? `${variant}, ` : ""}
            {unit(item.category.unit)}
          </T>
        </View>
        {item.range.enough ? (
          <View style={{ alignItems: "flex-end", flexShrink: 0 }}>
            <T size={18} weight="semibold" num>
              {money.peso(item.range.median)}
            </T>
            <T size={12} tone="ink2" num>
              {alt ?? t.search.reports(item.range.count)}
            </T>
          </View>
        ) : (
          <ArrowUpRight size={18} color={c.ink3} weight="bold" />
        )}
      </View>
      {item.range.enough ? (
        <RangeStrip range={item.range} size="sm" />
      ) : (
        <T size={13} tone="ink2">
          {t.search.notEnough}
        </T>
      )}
    </Press>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return (
    <T size={14} weight="medium" style={{ marginBottom: 10 }}>
      {children}
    </T>
  );
}

/**
 * A row of chips. `bleed` lets a horizontally scrolling row run to the edges of
 * its container (pass the container's horizontal padding).
 */
export function ChipRow({ children, wrap, bleed = GUTTER }: { children: ReactNode; wrap?: boolean; bleed?: number }) {
  if (wrap) return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{children}</View>;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -bleed, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: bleed, gap: 8 }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

/** Area chips plus one chip row per tag. Tapping an active chip clears it. */
export function FilterBar({
  areas,
  tagSchema,
  area,
  tags,
  onArea,
  onTag,
  areaLabel,
  allLabel,
  bleed,
}: {
  areas: Area[];
  tagSchema: TagSchema;
  area: string;
  tags: Record<string, string>;
  onArea: (slug: string) => void;
  onTag: (key: string, value: string) => void;
  areaLabel?: string;
  /** Label for the "no area" chip; null hides it. */
  allLabel?: string | null;
  bleed?: number;
}) {
  const { t, tagLabel, tagValue } = useT();
  const all = allLabel === undefined ? t.filters.allMetro : allLabel;
  return (
    <View style={{ gap: 20 }}>
      <View>
        <Label>{areaLabel ?? t.filters.area}</Label>
        <ChipRow bleed={bleed}>
          {all && <Chip label={all} active={!area} onPress={() => onArea("")} />}
          {areas.map((a) => (
            <Chip key={a.slug} label={a.name} active={area === a.slug} onPress={() => onArea(area === a.slug && all ? "" : a.slug)} />
          ))}
        </ChipRow>
      </View>
      {Object.entries(tagSchema).map(([key, values]) => (
        <View key={key}>
          <Label>{tagLabel(key)}</Label>
          <ChipRow wrap>
            {values.map((v) => (
              <Chip key={v} label={tagValue(v)} active={tags[key] === v} onPress={() => onTag(key, tags[key] === v ? "" : v)} />
            ))}
          </ChipRow>
        </View>
      ))}
    </View>
  );
}

/** A field that opens a full-height searchable sheet of categories. */
export function CategoryField({
  categories,
  value,
  onChange,
  label,
  placeholder,
  error,
}: {
  categories: Category[];
  value: string;
  onChange: (slug: string) => void;
  label: string;
  placeholder: string;
  error?: string;
}) {
  const { c } = useTheme();
  const { catName } = useT();
  const [open, setOpen] = useState(false);
  const selected = categories.find((x) => x.slug === value);
  return (
    <View>
      <Label>{label}</Label>
      <Press
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={selected ? `${label}: ${catName(selected)}` : label}
        style={{
          minHeight: 56,
          borderRadius: radius.pill,
          borderWidth: 1,
          borderColor: error ? c.ink : c.line,
          backgroundColor: c.bg,
          paddingHorizontal: 20,
          paddingVertical: 12,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        <T size={16} tone={selected ? "ink" : "ink2"} numberOfLines={1} style={{ flex: 1 }}>
          {selected ? catName(selected) : placeholder}
        </T>
        <CaretDown size={18} color={c.ink2} weight="bold" />
      </Press>
      {error && (
        <T size={14} weight="medium" style={{ marginTop: 8 }}>
          {error}
        </T>
      )}
      <CategorySheet
        visible={open}
        categories={categories}
        title={label}
        placeholder={placeholder}
        onClose={() => setOpen(false)}
        onPick={(slug) => {
          onChange(slug);
          setOpen(false);
        }}
      />
    </View>
  );
}

function CategorySheet({
  visible,
  categories,
  title,
  placeholder,
  onClose,
  onPick,
}: {
  visible: boolean;
  categories: Category[];
  title: string;
  placeholder: string;
  onClose: () => void;
  onPick: (slug: string) => void;
}) {
  const { c } = useTheme();
  const { catName, group } = useT();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const searchable = useSearchable(categories);
  const list = useMemo(() => (q.trim() ? searchList(q, searchable, 25) : searchable), [q, searchable]);
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <View style={{ flex: 1, paddingTop: Platform.OS === "ios" ? 20 : insets.top + 12, paddingHorizontal: GUTTER }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16, gap: 12 }}>
            <T size={21} weight="semibold" style={{ flex: 1 }}>
              {title}
            </T>
            <Press onPress={onClose} accessibilityLabel="Close" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface2, alignItems: "center", justifyContent: "center" }}>
              <X size={18} color={c.ink} weight="bold" />
            </Press>
          </View>
          <SearchBox value={q} onChange={setQ} placeholder={placeholder} />
          <FlatList
            data={list}
            keyExtractor={(x) => x.slug}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            style={{ marginTop: 8 }}
            contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
            renderItem={({ item }) => (
              <Press onPress={() => onPick(item.slug)} style={{ paddingVertical: 14, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: c.line }}>
                <T size={16}>{catName(item)}</T>
                <T size={13} tone="ink2">
                  {group(item.group)}
                </T>
              </Press>
            )}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function PriceInput({
  value,
  onChange,
  label,
  error,
  help,
  autoFocus,
  onSubmit,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  error?: string | null;
  help?: string;
  autoFocus?: boolean;
  onSubmit?: () => void;
}) {
  const { c } = useTheme();
  const money = useMoney();
  const [focus, setFocus] = useState(false);
  const cents = Math.round(Number(value || 0) * 100);
  const alt = cents > 0 ? money.alt(cents) : null;
  return (
    <View>
      <Label>{label}</Label>
      <View
        style={{
          height: 76,
          borderRadius: radius.pill,
          borderWidth: 1,
          borderColor: focus || error ? c.ink : c.line,
          backgroundColor: c.bg,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 24,
          gap: 6,
        }}
      >
        <T size={30} tone="ink2">
          {"₱"}
        </T>
        <TextInput
          value={value}
          onChangeText={(v) => onChange(v.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1").slice(0, 9))}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={c.ink3}
          autoFocus={autoFocus}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onSubmitEditing={onSubmit}
          returnKeyType="done"
          accessibilityLabel={label}
          style={{ flex: 1, minWidth: 0, height: "100%", fontFamily: font.semibold, fontSize: 34, color: c.ink, fontVariant: ["tabular-nums"], letterSpacing: -1 }}
        />
        {alt && (
          <T size={13} tone="ink2" num numberOfLines={1}>
            {alt}
          </T>
        )}
      </View>
      {error ? (
        <T size={14} weight="medium" style={{ marginTop: 8 }}>
          {error}
        </T>
      ) : help ? (
        <T size={14} tone="ink2" style={{ marginTop: 8 }}>
          {help}
        </T>
      ) : null}
    </View>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ borderRadius: radius.panel, borderWidth: 1, borderStyle: "dashed", borderColor: c.line, padding: 22, gap: 8 }}>
      <T size={18} weight="semibold">
        {title}
      </T>
      <T tone="ink2">{body}</T>
      {action && <View style={{ marginTop: 10, flexDirection: "row", flexWrap: "wrap", gap: 10 }}>{action}</View>}
    </View>
  );
}
