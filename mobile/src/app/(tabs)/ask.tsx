import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowUp, Camera, NotePencil, Sparkle } from "phosphor-react-native";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from "react-native";
import Animated, { FadeInUp, ReduceMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useKeyboardVisible, useTabBarSpace } from "@/components/layout";
import { AppHeader, IconButton } from "@/components/parts";
import { Press, T } from "@/components/ui";
import { aiStatus, askAssistant, type ChatMessage } from "@/data/api";
import { usePrefs, useT } from "@/data/prefs";
import { font, radius, useTheme } from "@/theme/theme";

const CHAT_KEY = "fp-chat-v1";

/** Renders **bold** spans; everything else stays plain text. */
function RichText({ text, tone }: { text: string; tone: "ink" | "bg" }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <T size={15} tone={tone} selectable>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**") ? (
          <T key={i} size={15} tone={tone} weight="semibold">
            {p.slice(2, -2)}
          </T>
        ) : (
          p
        ),
      )}
    </T>
  );
}

export default function AskScreen() {
  const { c } = useTheme();
  const { t, lang } = useT();
  const { prefs } = usePrefs();
  const params = useLocalSearchParams<{ q?: string }>();
  const insets = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  const keyboard = useKeyboardVisible();
  const scroll = useRef<ScrollView>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demo, setDemo] = useState<boolean | null>(null);

  // A search with no results can hand its words over to the assistant.
  const [appliedQ, setAppliedQ] = useState<string | undefined>(undefined);
  if (params.q !== appliedQ) {
    setAppliedQ(params.q);
    if (params.q) setInput(params.q);
  }

  useEffect(() => {
    AsyncStorage.getItem(CHAT_KEY)
      .then((v) => v && setMessages(JSON.parse(v)))
      .catch(() => {});
    aiStatus().then((enabled) => enabled !== null && setDemo(!enabled));
  }, []);

  function save(next: ChatMessage[]) {
    setMessages(next);
    AsyncStorage.setItem(CHAT_KEY, JSON.stringify(next.slice(-40))).catch(() => {});
  }

  async function send(text: string) {
    const q = text.trim();
    if (!q || pending) return;
    const next = [...messages, { role: "user" as const, content: q }];
    save(next);
    setInput("");
    setError(null);
    setPending(true);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    const res = await askAssistant(next, { lang, area: prefs.area, visitor: prefs.visitor });
    setPending(false);
    if (res.ok) {
      setDemo(res.demo);
      save([...next, { role: "assistant", content: res.reply }]);
    } else {
      // Keep the question so it can be resent; show why it failed.
      setError(res.error ?? t.ask.error);
    }
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
  }

  const empty = messages.length === 0;
  const bottom = keyboard ? 8 : tabSpace - 4;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20 }}>
        <AppHeader
          right={
            !empty ? (
              <IconButton label={t.ask.newChat} onPress={() => save([])}>
                <NotePencil size={18} color={c.ink} weight="bold" />
              </IconButton>
            ) : null
          }
        />
      </View>

      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        onContentSizeChange={() => !empty && scroll.current?.scrollToEnd({ animated: false })}
      >
        {empty ? (
          <View style={{ paddingTop: 8 }}>
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.accent, alignItems: "center", justifyContent: "center" }}>
              <Sparkle size={26} color={c.accentInk} weight="fill" />
            </View>
            <T size={30} weight="semibold" tight style={{ marginTop: 18 }} accessibilityRole="header">
              {t.ask.title}
            </T>
            <T tone="ink2" style={{ marginTop: 10 }}>
              {t.ask.intro}
            </T>
            <View style={{ gap: 8, marginTop: 22 }}>
              {t.ask.suggestions.map((s) => (
                <Press
                  key={s}
                  onPress={() => send(s)}
                  accessibilityRole="button"
                  style={{ borderRadius: radius.panel, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 16, paddingVertical: 14 }}
                >
                  <T size={15}>{s}</T>
                </Press>
              ))}
            </View>
          </View>
        ) : (
          <View style={{ gap: 10, paddingTop: 4 }}>
            {messages.map((m, i) => {
              const mine = m.role === "user";
              return (
                <Animated.View
                  key={i}
                  entering={FadeInUp.duration(280).reduceMotion(ReduceMotion.System)}
                  style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "88%" }}
                >
                  <Press
                    haptic={false}
                    onLongPress={() => Clipboard.setStringAsync(m.content).catch(() => {})}
                    style={{
                      backgroundColor: mine ? c.ink : c.surface,
                      borderWidth: mine ? 0 : 1,
                      borderColor: c.line,
                      borderRadius: radius.panel,
                      borderBottomRightRadius: mine ? 6 : radius.panel,
                      borderBottomLeftRadius: mine ? radius.panel : 6,
                      paddingHorizontal: 15,
                      paddingVertical: 11,
                    }}
                  >
                    <RichText text={m.content} tone={mine ? "bg" : "ink"} />
                  </Press>
                </Animated.View>
              );
            })}
            {pending && (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 }}>
                <ActivityIndicator size="small" color={c.ink2} />
                <T size={13} tone="ink2">
                  {t.ask.thinking}
                </T>
              </View>
            )}
          </View>
        )}
        {error && (
          <T size={14} weight="medium" style={{ marginTop: 12 }}>
            {error}
          </T>
        )}
      </ScrollView>

      <View style={{ paddingHorizontal: 12, paddingTop: 6, paddingBottom: bottom, gap: 6 }}>
        {demo && (
          <T size={12} tone="ink2" style={{ textAlign: "center" }}>
            {t.ask.demo}
          </T>
        )}
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            gap: 8,
            borderRadius: 28,
            borderWidth: 1,
            borderColor: c.line,
            backgroundColor: c.surface,
            padding: 6,
          }}
        >
          <Press
            onPress={() => router.push("/scan")}
            accessibilityRole="button"
            accessibilityLabel={t.ask.scanPhoto}
            style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: c.surface2 }}
          >
            <Camera size={20} color={c.ink} weight="bold" />
          </Press>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={t.ask.placeholder}
            placeholderTextColor={c.ink2}
            multiline
            maxLength={1000}
            accessibilityLabel={t.ask.placeholder}
            style={{
              flex: 1,
              minWidth: 0,
              maxHeight: 120,
              minHeight: 44,
              paddingTop: Platform.OS === "ios" ? 12 : 10,
              paddingBottom: Platform.OS === "ios" ? 12 : 10,
              paddingHorizontal: 6,
              fontFamily: font.regular,
              fontSize: 16,
              color: c.ink,
            }}
          />
          <Press
            onPress={() => send(input)}
            disabled={!input.trim() || pending}
            accessibilityRole="button"
            accessibilityLabel={t.ask.send}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: input.trim() && !pending ? c.accent : c.surface2,
            }}
          >
            <ArrowUp size={20} color={input.trim() && !pending ? c.accentInk : c.ink3} weight="bold" />
          </Press>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
