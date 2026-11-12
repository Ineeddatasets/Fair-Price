import { router } from "expo-router";
import { X } from "phosphor-react-native";
import { useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";
import { ChipRow, Screen } from "@/components/parts";
import { Button, Chip, Press, T } from "@/components/ui";
import { aiStatus } from "@/data/api";
import { CURRENCIES, usePrefs, useT } from "@/data/prefs";
import { LANG_NAMES, type Lang } from "@/i18n";
import { useTheme } from "@/theme/theme";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <T size={14} weight="medium">
        {title}
      </T>
      {children}
    </View>
  );
}

export default function Settings() {
  const { c, scheme, toggle } = useTheme();
  const { t } = useT();
  const { prefs, rates, update } = usePrefs();
  const [ai, setAi] = useState<boolean | null>(null);

  useEffect(() => {
    aiStatus().then(setAi);
  }, []);

  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

  return (
    <Screen tabs={false} header={false}>
      <View style={{ height: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <T size={28} weight="semibold" accessibilityRole="header">
          {t.settings.title}
        </T>
        <Press
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={t.settings.done}
          style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface2, alignItems: "center", justifyContent: "center" }}
        >
          <X size={18} color={c.ink} weight="bold" />
        </Press>
      </View>

      <View style={{ gap: 28, marginTop: 16 }}>
        <Section title={t.settings.language}>
          <ChipRow wrap>
            {(Object.keys(LANG_NAMES) as Lang[]).map((l) => (
              <Chip key={l} label={LANG_NAMES[l]} active={prefs.lang === l} onPress={() => update({ lang: l })} />
            ))}
          </ChipRow>
        </Section>

        <Section title={t.settings.currency}>
          <ChipRow wrap>
            <Chip label={t.settings.pesosOnly} active={!prefs.currency} onPress={() => update({ currency: null })} />
            {CURRENCIES.map((cur) => (
              <Chip key={cur.code} label={cur.code} active={prefs.currency === cur.code} onPress={() => update({ currency: cur.code })} />
            ))}
          </ChipRow>
          {rates && (
            <T size={12} tone="ink2">
              {t.settings.rates(rates.updated, rates.approximate)}
            </T>
          )}
        </Section>

        <Section title={t.settings.iAm}>
          <ChipRow wrap>
            <Chip label={t.settings.visitor} active={prefs.visitor === true} onPress={() => update({ visitor: true })} />
            <Chip label={t.settings.local} active={prefs.visitor === false} onPress={() => update({ visitor: false })} />
          </ChipRow>
        </Section>

        <Section title={t.settings.theme}>
          <ChipRow wrap>
            <Chip label={t.settings.light} active={scheme === "light"} onPress={() => scheme !== "light" && toggle()} />
            <Chip label={t.settings.dark} active={scheme === "dark"} onPress={() => scheme !== "dark" && toggle()} />
          </ChipRow>
        </Section>

        <View style={{ gap: 6 }}>
          {ai !== null && (
            <T size={13} tone="ink2">
              {ai ? t.settings.aiOn : t.settings.aiDemo}
            </T>
          )}
          <T size={13} tone="ink2">
            {t.settings.data}
          </T>
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          <Button label={t.settings.welcome} variant="ghost" onPress={() => update({ onboarded: false })} />
          <Button label={t.settings.done} variant="ink" onPress={close} />
        </View>
      </View>
    </Screen>
  );
}
