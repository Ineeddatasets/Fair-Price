import * as Location from "expo-location";

/** Rough centres of the launch areas. Used only to preselect the nearest one. */
const CENTRES: Record<string, [number, number]> = {
  makati: [14.5547, 121.0244],
  bgc: [14.5508, 121.0509],
  "quezon-city": [14.676, 121.0437],
  manila: [14.5794, 120.9842],
  pasay: [14.5235, 121.0105],
  pasig: [14.5764, 121.0851],
  mandaluyong: [14.5794, 121.0359],
};

function km([a1, o1]: [number, number], [a2, o2]: [number, number]) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(a2 - a1) / 2) ** 2 + Math.cos(r(a1)) * Math.cos(r(a2)) * Math.sin(r(o2 - o1) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Returns the nearest launch area slug, or null when permission is denied or the user is outside Metro Manila. */
export async function nearestArea(): Promise<string | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;
    const pos =
      (await Location.getLastKnownPositionAsync({ maxAge: 30 * 60_000 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    const here: [number, number] = [pos.coords.latitude, pos.coords.longitude];
    let best: string | null = null;
    let bestKm = 25;
    for (const [slug, c] of Object.entries(CENTRES)) {
      const d = km(here, c);
      if (d < bestKm) {
        best = slug;
        bestKm = d;
      }
    }
    return best;
  } catch {
    return null;
  }
}
