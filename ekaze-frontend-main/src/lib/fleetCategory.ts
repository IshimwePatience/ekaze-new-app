// Company / driver fleet categories. Every company that existed before this
// feature is a Heavy Truck company; VIP Cars ("Abasare") is the new category.
export type FleetCategory = "heavy_truck" | "vip_cars";

export const HEAVY_TRUCK: FleetCategory = "heavy_truck";
export const VIP_CARS: FleetCategory = "vip_cars";

export const FLEET_CATEGORY_OPTIONS: Array<{ value: FleetCategory; label: string; description: string }> = [
  {
    value: "heavy_truck",
    label: "Heavy Truck",
    description: "Commercial trucks and heavy vehicles",
  },
  {
    value: "vip_cars",
    label: "VIP Cars (Abasare)",
    description: "VIP / chauffeur cars. Every driver must have a valid driver's licence",
  },
];

export const normalizeFleetCategory = (raw: unknown): FleetCategory =>
  String(raw || "").toLowerCase() === "vip_cars" ? "vip_cars" : "heavy_truck";

export const fleetCategoryLabel = (raw: unknown): string =>
  normalizeFleetCategory(raw) === "vip_cars" ? "VIP Cars (Abasare)" : "Heavy Truck";

export const isVipCategory = (raw: unknown): boolean => normalizeFleetCategory(raw) === "vip_cars";
