// Official RevMeets social accounts. Single source of truth for the footer
// links and the Organization JSON-LD (schema.org `sameAs`), so they never drift.
export const SOCIAL_LINKS = [
  { icon: "instagram", label: "RevMeets on Instagram", url: "https://instagram.com/revmeets" },
  { icon: "tiktok", label: "RevMeets on TikTok", url: "https://www.tiktok.com/@revmeetsuk" },
  { icon: "facebook-f", label: "RevMeets on Facebook", url: "https://facebook.com/revmeets" },
  { icon: "x-twitter", label: "RevMeets on X", url: "https://x.com/revmeets" },
] as const;

export const SOCIAL_URLS: string[] = SOCIAL_LINKS.map((s) => s.url);
