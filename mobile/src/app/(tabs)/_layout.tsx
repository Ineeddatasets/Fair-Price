import { Tabs } from "expo-router";
import { ChatsCircle, MagnifyingGlass, Plus, Scales } from "phosphor-react-native";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TAB_BAR_GAP, TAB_BAR_HEIGHT, useKeyboardVisible } from "@/components/layout";
import { Press, T } from "@/components/ui";
import { useT } from "@/data/prefs";
import { radius, useTheme } from "@/theme/theme";

const ICONS = { index: MagnifyingGlass, check: Scales, ask: ChatsCircle, add: Plus } as const;
const KEYS = { index: "search", check: "check", ask: "ask", add: "add" } as const;

type BarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigation: { navigate: (name: string) => void; emit: (e: { type: "tabPress"; target: string; canPreventDefault: true }) => { defaultPrevented: boolean } };
};

/** Floating pill tab bar. Hidden while the keyboard is open so it never sits on top of a field. */
function TabBar({ state, navigation }: BarProps) {
  const { c } = useTheme();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardVisible();
  if (keyboard) return null;

  return (
    <View
      style={{
        position: "absolute",
        left: 12,
        right: 12,
        bottom: Math.max(insets.bottom, TAB_BAR_GAP),
        height: TAB_BAR_HEIGHT,
        flexDirection: "row",
        gap: 2,
        padding: 5,
        borderRadius: radius.pill,
        backgroundColor: c.surface,
        borderWidth: 1,
        borderColor: c.line,
        ...Platform.select({
          ios: { shadowColor: c.shadow, shadowOpacity: 0.12, shadowRadius: 24, shadowOffset: { width: 0, height: 10 } },
          android: { elevation: 8 },
          default: { boxShadow: "0 10px 30px rgba(18,20,19,0.12)" },
        }),
      }}
    >
      {state.routes.map((route, i) => {
        const name = route.name as keyof typeof ICONS;
        const Icon = ICONS[name];
        if (!Icon) return null;
        const active = state.index === i;
        const label = t.tabs[KEYS[name]];
        return (
          <Press
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={label}
            onPress={() => {
              const e = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!active && !e.defaultPrevented) navigation.navigate(route.name);
            }}
            style={{
              flex: 1,
              borderRadius: radius.pill,
              backgroundColor: active ? c.ink : "transparent",
              alignItems: "center",
              justifyContent: "center",
              gap: 2,
            }}
          >
            <Icon size={20} weight={active ? "fill" : "bold"} color={active ? c.bg : c.ink2} />
            <T size={11} weight="semibold" tone={active ? "bg" : "ink2"} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ lineHeight: 14 }}>
              {label}
            </T>
          </Press>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { c } = useTheme();
  return (
    <Tabs tabBar={(props) => <TabBar {...(props as unknown as BarProps)} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="check" />
      <Tabs.Screen name="ask" />
      <Tabs.Screen name="add" />
    </Tabs>
  );
}
