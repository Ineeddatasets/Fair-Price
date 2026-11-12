import { Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold, useFonts } from "@expo-google-fonts/geist";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PrefsProvider, usePrefs } from "@/data/prefs";
import { DataProvider } from "@/data/store";
import { ThemeProvider, useTheme } from "@/theme/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});

function Root({ fontsReady }: { fontsReady: boolean }) {
  const { c, scheme } = useTheme();
  const { prefs, ready } = usePrefs();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg).catch(() => {});
  }, [c.bg]);
  useEffect(() => {
    if (fontsReady && ready) SplashScreen.hideAsync().catch(() => {});
  }, [fontsReady, ready]);

  // Hold the splash until fonts and saved preferences are in, so the welcome flow never flashes.
  if (!fontsReady || !ready) return null;

  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Protected guard={prefs.onboarded}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="p/[slug]" options={{ animation: "slide_from_right" }} />
          <Stack.Screen name="scan" options={{ animation: "slide_from_bottom" }} />
          <Stack.Screen name="settings" options={{ presentation: "modal" }} />
        </Stack.Protected>
        <Stack.Protected guard={!prefs.onboarded}>
          <Stack.Screen name="welcome" options={{ animation: "fade" }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold });
  return (
    <SafeAreaProvider>
      <PrefsProvider>
        <ThemeProvider>
          <DataProvider>
            <Root fontsReady={loaded || Boolean(error)} />
          </DataProvider>
        </ThemeProvider>
      </PrefsProvider>
    </SafeAreaProvider>
  );
}
