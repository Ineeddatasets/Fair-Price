import type { TagSchema } from "./schema";

/**
 * Starting catalog for Metro Manila. `base` is the typical price in pesos,
 * `spread` the log-normal sigma, and `mods` multiply the base per tag value.
 * These drive the sample seed data only; live data comes from reports.
 */
export type CatalogEntry = {
  slug: string;
  name: string;
  group: "Transport" | "Home services" | "Repairs" | "Personal care" | "Market";
  unit: string;
  aliases: string[];
  base: number;
  spread: number;
  tags: TagSchema;
  mods?: Record<string, Record<string, number>>;
  areas?: string[];
  weight?: number;
};

export const AREAS = [
  { slug: "makati", name: "Makati", mult: 1.12 },
  { slug: "bgc", name: "BGC, Taguig", mult: 1.18 },
  { slug: "quezon-city", name: "Quezon City", mult: 0.95 },
  { slug: "manila", name: "Manila (Ermita, Malate)", mult: 0.98 },
  { slug: "pasay", name: "Pasay, NAIA", mult: 1.02 },
  { slug: "pasig", name: "Pasig", mult: 1.0 },
  { slug: "mandaluyong", name: "Mandaluyong", mult: 1.02 },
] as const;

export const CATALOG: CatalogEntry[] = [
  // Transport
  {
    slug: "tricycle-short-trip", name: "Tricycle, short trip", group: "Transport", unit: "per trip",
    aliases: ["trike", "tricycle fare", "tryk"], base: 30, spread: 0.18,
    tags: { buyer: ["local", "tourist"], time: ["day", "night"] },
    mods: { buyer: { tourist: 1.9 }, time: { night: 1.3 } }, weight: 1.4,
  },
  {
    slug: "jeepney-minimum-fare", name: "Jeepney, minimum fare", group: "Transport", unit: "per ride",
    aliases: ["jeep", "jeepney fare", "jeep fare"], base: 13, spread: 0.04,
    tags: { type: ["traditional", "modern"] }, mods: { type: { modern: 1.15 } },
  },
  {
    slug: "taxi-naia-to-makati", name: "Taxi, NAIA to Makati", group: "Transport", unit: "per trip",
    aliases: ["airport taxi", "airport to city fare", "naia taxi", "taxi airport"], base: 360, spread: 0.2,
    tags: { buyer: ["local", "tourist"], time: ["day", "night"] },
    mods: { buyer: { tourist: 1.6 }, time: { night: 1.15 } }, areas: ["pasay"], weight: 1.5,
  },
  {
    slug: "grab-naia-to-makati", name: "Grab car, NAIA to Makati", group: "Transport", unit: "per trip",
    aliases: ["grab airport", "airport to city fare", "ride hailing airport"], base: 420, spread: 0.16,
    tags: { time: ["off-peak", "rush hour"] }, mods: { time: { "rush hour": 1.5 } }, areas: ["pasay"],
  },
  {
    slug: "motorcycle-taxi-5km", name: "Motorcycle taxi, 5 km", group: "Transport", unit: "per trip",
    aliases: ["angkas", "joyride", "moto taxi", "habal habal"], base: 115, spread: 0.15,
    tags: { time: ["off-peak", "rush hour"] }, mods: { time: { "rush hour": 1.3 } },
  },
  // Home services
  {
    slug: "aircon-cleaning", name: "Aircon cleaning", group: "Home services", unit: "per unit",
    aliases: ["ac cleaning", "aircon", "linis aircon", "air conditioner cleaning", "aircon service"], base: 950, spread: 0.2,
    tags: { type: ["split", "window"], size: ["1.5HP", "1HP", "2HP+"] },
    mods: { type: { window: 0.6 }, size: { "1HP": 0.9, "2HP+": 1.3 } }, weight: 4.5,
  },
  {
    slug: "laundry-per-kg", name: "Laundry, wash dry fold", group: "Home services", unit: "per kg",
    aliases: ["laundry", "laundromat", "labada", "wash and fold"], base: 38, spread: 0.15,
    tags: { service: ["full service", "self-service"] }, mods: { service: { "self-service": 0.75 } },
  },
  {
    slug: "plumber-leak-repair", name: "Plumber, leak repair", group: "Home services", unit: "per job",
    aliases: ["plumber", "tubero", "leak", "faucet repair", "plumbing"], base: 800, spread: 0.3,
    tags: { urgency: ["scheduled", "same day"] }, mods: { urgency: { "same day": 1.4 } },
  },
  {
    slug: "electrician-small-fix", name: "Electrician, small fix", group: "Home services", unit: "per job",
    aliases: ["electrician", "wiring", "outlet repair", "electric"], base: 700, spread: 0.3,
    tags: { urgency: ["scheduled", "same day"] }, mods: { urgency: { "same day": 1.35 } },
  },
  {
    slug: "house-cleaning-half-day", name: "House cleaning, half day", group: "Home services", unit: "per visit",
    aliases: ["cleaner", "cleaning service", "deep clean", "kasambahay"], base: 900, spread: 0.22,
    tags: { home: ["2BR", "studio", "house"] }, mods: { home: { studio: 0.8, house: 1.35 } },
  },
  {
    slug: "water-refill-5-gallon", name: "Water refill, 5 gallon", group: "Home services", unit: "per gallon",
    aliases: ["water", "mineral water", "purified water", "water station"], base: 30, spread: 0.15,
    tags: { delivery: ["pickup", "delivered"] }, mods: { delivery: { delivered: 1.15 } },
  },
  {
    slug: "lpg-refill-11kg", name: "LPG refill, 11 kg", group: "Home services", unit: "per tank",
    aliases: ["lpg", "gas tank", "cooking gas", "gasul"], base: 1050, spread: 0.07,
    tags: { brand: ["generic", "branded"] }, mods: { brand: { branded: 1.12 } },
  },
  // Repairs
  {
    slug: "phone-screen-replacement", name: "Phone screen replacement", group: "Repairs", unit: "per phone",
    aliases: ["phone screen", "lcd replacement", "cracked screen", "cellphone repair"], base: 3200, spread: 0.25,
    tags: { phone: ["mid-range", "budget Android", "iPhone"], part: ["OEM", "generic"] },
    mods: { phone: { "budget Android": 0.45, iPhone: 2.4 }, part: { generic: 0.6 } }, weight: 1.6,
  },
  {
    slug: "car-oil-change", name: "Car oil change, sedan", group: "Repairs", unit: "per service",
    aliases: ["oil change", "change oil", "pms", "car service"], base: 2200, spread: 0.2,
    tags: { oil: ["semi-synthetic", "mineral", "fully synthetic"] },
    mods: { oil: { mineral: 0.75, "fully synthetic": 1.45 } },
  },
  {
    slug: "motorcycle-oil-change", name: "Motorcycle oil change", group: "Repairs", unit: "per service",
    aliases: ["motor oil change", "change oil motor"], base: 320, spread: 0.18, tags: {},
  },
  {
    slug: "shoe-resole", name: "Shoe repair, resole", group: "Repairs", unit: "per pair",
    aliases: ["shoe repair", "sapatero", "resole"], base: 350, spread: 0.3, tags: {},
  },
  {
    slug: "pants-hemming", name: "Pants hemming", group: "Repairs", unit: "per pair",
    aliases: ["tailor", "hem", "alteration", "sastre"], base: 100, spread: 0.25,
    tags: { shop: ["neighborhood", "mall"] }, mods: { shop: { mall: 1.6 } },
  },
  // Personal care
  {
    slug: "haircut-barbershop", name: "Haircut, barbershop", group: "Personal care", unit: "per cut",
    aliases: ["haircut", "barber", "gupit", "barbershop"], base: 150, spread: 0.2,
    tags: { shop: ["neighborhood", "premium"] }, mods: { shop: { premium: 2.6 } }, weight: 1.3,
  },
  {
    slug: "haircut-salon", name: "Haircut, salon", group: "Personal care", unit: "per cut",
    aliases: ["salon", "haircut", "hair"], base: 380, spread: 0.3, tags: { shop: ["neighborhood", "mall"] },
    mods: { shop: { mall: 1.7 } },
  },
  {
    slug: "manicure-pedicure", name: "Manicure and pedicure", group: "Personal care", unit: "per session",
    aliases: ["mani pedi", "nails", "manicure", "pedicure"], base: 350, spread: 0.25,
    tags: { place: ["salon", "home service"] }, mods: { place: { "home service": 0.85 } },
  },
  {
    slug: "massage-1-hour", name: "Massage, 1 hour", group: "Personal care", unit: "per hour",
    aliases: ["massage", "hilot", "spa"], base: 600, spread: 0.25,
    tags: { place: ["spa", "home service"] }, mods: { place: { "home service": 1.2 } },
  },
  // Market
  {
    slug: "rice-per-kg", name: "Rice, per kg", group: "Market", unit: "per kg",
    aliases: ["rice", "bigas", "well milled rice"], base: 48, spread: 0.08,
    tags: { grade: ["well-milled", "regular", "premium"] }, mods: { grade: { regular: 0.88, premium: 1.25 } },
  },
  {
    slug: "pork-kasim-per-kg", name: "Pork kasim, per kg", group: "Market", unit: "per kg",
    aliases: ["pork", "baboy", "kasim", "pork shoulder"], base: 330, spread: 0.08,
    tags: { market: ["palengke", "supermarket"] }, mods: { market: { supermarket: 1.12 } },
  },
  {
    slug: "eggs-tray-of-30", name: "Eggs, tray of 30", group: "Market", unit: "per tray",
    aliases: ["eggs", "itlog", "egg tray"], base: 240, spread: 0.07,
    tags: { size: ["medium", "small", "large"] }, mods: { size: { small: 0.85, large: 1.15 } },
  },
  {
    slug: "whole-chicken-per-kg", name: "Chicken, whole per kg", group: "Market", unit: "per kg",
    aliases: ["chicken", "manok", "dressed chicken"], base: 200, spread: 0.08,
    tags: { market: ["palengke", "supermarket"] }, mods: { market: { supermarket: 1.1 } },
  },
];
