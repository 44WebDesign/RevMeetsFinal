// Shared enum-like constants + labels. SQLite has no native enums, so these
// string unions are the single source of truth used by Zod and the UI.

export const ROLES = ["ENTHUSIAST", "ORGANISER", "VENUE", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const EVENT_TYPES = [
  // Everyday / local meets first, bigger shows and specialist events after.
  "MEET",
  "CARS_AND_COFFEE",
  "BREAKFAST_MEET",
  "CRUISE",
  "NIGHT_CRUISE",
  "SHOW_AND_SHINE",
  "CHARITY_MEET",
  "CAR_SHOW",
  "TRACK_DAY",
  "DRIFT_EVENT",
  "STANCE_MEET",
  "JDM_MEET",
  "EURO_MEET",
  "CLASSIC_CARS",
  "SUPERCAR_MEET",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_STATUSES = ["DRAFT", "PUBLISHED", "CANCELLED"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  MEET: "Car Meet",
  CARS_AND_COFFEE: "Cars & Coffee",
  BREAKFAST_MEET: "Breakfast Meet",
  CRUISE: "Cruise / Convoy",
  NIGHT_CRUISE: "Night Cruise",
  SHOW_AND_SHINE: "Show & Shine",
  CHARITY_MEET: "Charity Meet",
  CAR_SHOW: "Car Show",
  TRACK_DAY: "Track Day",
  DRIFT_EVENT: "Drift Event",
  STANCE_MEET: "Stance Meet",
  JDM_MEET: "JDM Meet",
  EURO_MEET: "Euro Meet",
  CLASSIC_CARS: "Classic Cars",
  SUPERCAR_MEET: "Supercar Meet",
};

// Marker / badge colour per event type (mirrors the original design legend).
export const EVENT_TYPE_COLORS: Record<EventType, string> = {
  MEET: "#4CAF50",
  CARS_AND_COFFEE: "#8D6E63",
  BREAKFAST_MEET: "#FF9800",
  CRUISE: "#26A69A",
  NIGHT_CRUISE: "#00BCD4",
  SHOW_AND_SHINE: "#AB47BC",
  CHARITY_MEET: "#EC407A",
  CAR_SHOW: "#FF5F1F",
  TRACK_DAY: "#E040FB",
  DRIFT_EVENT: "#FFD700",
  STANCE_MEET: "#66BB6A",
  JDM_MEET: "#2196F3",
  EURO_MEET: "#5C6BC0",
  CLASSIC_CARS: "#B0BEC5",
  SUPERCAR_MEET: "#F44336",
};

// URL slugs for category landing pages (/events/type/<slug>).
export const EVENT_TYPE_SLUGS: Record<EventType, string> = {
  MEET: "car-meets",
  CARS_AND_COFFEE: "cars-and-coffee",
  BREAKFAST_MEET: "breakfast-meets",
  CRUISE: "cruises",
  NIGHT_CRUISE: "night-cruises",
  SHOW_AND_SHINE: "show-and-shine",
  CHARITY_MEET: "charity-meets",
  CAR_SHOW: "car-shows",
  TRACK_DAY: "track-days",
  DRIFT_EVENT: "drift-events",
  STANCE_MEET: "stance-meets",
  JDM_MEET: "jdm-meets",
  EURO_MEET: "euro-meets",
  CLASSIC_CARS: "classic-car-events",
  SUPERCAR_MEET: "supercar-meets",
};

export function eventTypeFromSlug(slug: string): EventType | null {
  const entry = Object.entries(EVENT_TYPE_SLUGS).find(([, s]) => s === slug);
  return (entry?.[0] as EventType) ?? null;
}

export function eventTypeLabel(type: string): string {
  return EVENT_TYPE_LABELS[type as EventType] ?? type;
}

export function eventTypeColor(type: string): string {
  return EVENT_TYPE_COLORS[type as EventType] ?? "#FF5F1F";
}

// Selectable club categories (multi-select on the club profile form), stored as
// a comma-separated string on Club.categories.
export const CLUB_CATEGORIES = [
  "Meets",
  "Cars & Coffee",
  "Cruises",
  "Track Days",
  "Shows",
  "JDM",
  "Euro",
  "American",
  "Classic",
  "Supercars",
  "Stance",
  "Drift",
  "Modified",
  "Off-Road",
  "Motorsport",
  "Detailing",
  "Social",
] as const;

export const ROLE_LABELS: Record<Role, string> = {
  ENTHUSIAST: "Car Enthusiast",
  ORGANISER: "Club",
  VENUE: "Venue",
  ADMIN: "Admin",
};

// ---- Moderation ----
export const REPORT_TARGETS = ["EVENT", "REVIEW", "PHOTO"] as const;
export type ReportTarget = (typeof REPORT_TARGETS)[number];

export const REPORT_STATUSES = ["OPEN", "RESOLVED", "DISMISSED"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_REASONS = [
  "Spam or misleading",
  "Offensive or inappropriate",
  "Dangerous or illegal activity",
  "Scam or fraudulent",
  "Duplicate",
  "Other",
] as const;
