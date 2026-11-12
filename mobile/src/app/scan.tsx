import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { ArrowRight, Camera, ImageSquare, X } from "phosphor-react-native";
import { useState } from "react";
import { ActivityIndicator, Image, View } from "react-native";
import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";
import { haptic } from "@/components/haptics";
import { Screen } from "@/components/parts";
import { Button, Panel, Press, T } from "@/components/ui";
import { scanPhoto, type ScanItem, type ScanResult } from "@/data/api";
import { useMoney, usePrefs, useT } from "@/data/prefs";
import { radius, useTheme } from "@/theme/theme";

const MAX_EDGE = 1600;

/** Shrink big camera photos before upload: faster on mobile data and plenty for reading text. */
async function prepare(asset: ImagePicker.ImagePickerAsset): Promise<string> {
  const ctx = ImageManipulator.manipulate(asset.uri);
  const longest = Math.max(asset.width, asset.height);
  if (longest > MAX_EDGE) ctx.resize(asset.width >= asset.height ? { width: MAX_EDGE } : { height: MAX_EDGE });
  const image = await ctx.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.72, base64: true });
  return saved.base64 ?? "";
}

export default function ScanScreen() {
  const { c } = useTheme();
  const { t, lang } = useT();
  const { prefs } = usePrefs();
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);

  async function pick(source: "camera" | "library") {
    setError(null);
    if (source === "camera") {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return setError(t.scan.cameraDenied);
    }
    const res =
      source === "camera"
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.85 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85 });
    if (res.canceled || !res.assets?.[0]) return;

    const asset = res.assets[0];
    setPhoto(asset.uri);
    setResult(null);
    setBusy(true);
    try {
      const base64 = await prepare(asset);
      const out = await scanPhoto(base64, lang, prefs.area);
      if (out.ok) {
        setResult(out.result);
        haptic.success();
      } else {
        setError(out.error ?? t.scan.error);
        haptic.error();
      }
    } catch {
      setError(t.scan.error);
    } finally {
      setBusy(false);
    }
  }

  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

  return (
    <Screen tabs={false} header={false}>
      <View style={{ flexDirection: "row", justifyContent: "flex-end", height: 56, alignItems: "center" }}>
        <Press
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface2, alignItems: "center", justifyContent: "center" }}
        >
          <X size={18} color={c.ink} weight="bold" />
        </Press>
      </View>

      <T size={32} weight="semibold" tight accessibilityRole="header">
        {t.scan.title}
      </T>
      <T tone="ink2" style={{ marginTop: 10 }}>
        {t.scan.intro}
      </T>

      {photo && (
        <View style={{ marginTop: 20, borderRadius: radius.panel, overflow: "hidden", backgroundColor: c.surface2 }}>
          <Image source={{ uri: photo }} style={{ width: "100%", aspectRatio: 4 / 3 }} resizeMode="cover" accessibilityIgnoresInvertColors />
          {busy && (
            <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(14,16,15,0.55)", alignItems: "center", justifyContent: "center", gap: 10 }}>
              <ActivityIndicator color="#E9EBE6" />
              <T size={15} weight="medium" style={{ color: "#E9EBE6" }}>
                {t.scan.reading}
              </T>
            </View>
          )}
        </View>
      )}

      {!busy && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 20 }}>
          <Button
            label={result ? t.scan.another : t.scan.takePhoto}
            big
            icon={<Camera size={20} color={c.accentInk} weight="bold" />}
            style={{ flexGrow: 1 }}
            onPress={() => pick("camera")}
          />
          <Button label={t.scan.choosePhoto} big variant="ghost" icon={<ImageSquare size={20} color={c.ink} weight="bold" />} style={{ flexGrow: 1 }} onPress={() => pick("library")} />
        </View>
      )}

      {error && (
        <T size={14} weight="medium" style={{ marginTop: 14 }}>
          {error}
        </T>
      )}

      {result && !busy && (
        <Animated.View entering={FadeInDown.duration(450).reduceMotion(ReduceMotion.System)} style={{ marginTop: 24, gap: 10 }}>
          <Panel style={{ gap: 6, backgroundColor: result.demo ? c.surface2 : c.surface }}>
            <T size={15} weight="semibold">
              {result.items.length ? t.scan.found(result.items.length) : t.scan.noItems}
            </T>
            <T tone="ink2">{result.summary}</T>
          </Panel>
          {result.items.map((item, i) => (
            <ItemRow key={i} item={item} />
          ))}
        </Animated.View>
      )}
    </Screen>
  );
}

function ItemRow({ item }: { item: ScanItem }) {
  const { c } = useTheme();
  const { t } = useT();
  const money = useMoney();
  const price = item.price_pesos != null ? Math.round(item.price_pesos * 100) : null;
  const alt = price ? money.alt(price) : null;
  const check = item.check;
  const verdictBg = check?.verdict === "high" ? c.ink : c.accent;
  const verdictInk = check?.verdict === "high" ? c.bg : c.accentInk;

  const body = (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T size={16} weight="medium">
            {item.translated}
          </T>
          {item.original !== item.translated && (
            <T size={13} tone="ink2">
              {item.original}
            </T>
          )}
        </View>
        {price !== null && (
          <View style={{ alignItems: "flex-end" }}>
            <T size={17} weight="semibold" num>
              {money.peso(price)}
            </T>
            {alt && (
              <T size={12} tone="ink2" num>
                {alt}
              </T>
            )}
          </View>
        )}
      </View>
      {check ? (
        <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <View style={{ borderRadius: radius.pill, backgroundColor: verdictBg, paddingHorizontal: 10, paddingVertical: 4 }}>
            <T size={12} weight="semibold" style={{ color: verdictInk }}>
              {t.scan.verdict[check.verdict]}
            </T>
          </View>
          <T size={13} tone="ink2" num style={{ flexShrink: 1 }}>
            {t.scan.typical(money.peso(check.p25), money.peso(check.p75))}
            {price !== null && check.counter < price ? `. ${t.scan.tryOffering(money.peso(check.counter))}` : ""}
          </T>
        </View>
      ) : price !== null ? (
        <T size={12} tone="ink3">
          {t.scan.noData}
        </T>
      ) : null}
    </View>
  );

  const style = { borderRadius: radius.panel, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, padding: 16 } as const;

  if (item.category_slug && price !== null) {
    return (
      <Press
        onPress={() => router.navigate({ pathname: "/check", params: { category: item.category_slug!, quote: String(item.price_pesos) } })}
        accessibilityRole="button"
        style={style}
      >
        {body}
        <View style={{ position: "absolute", right: 14, bottom: 14 }}>
          <ArrowRight size={16} color={c.ink3} weight="bold" />
        </View>
      </Press>
    );
  }
  return <View style={style}>{body}</View>;
}
