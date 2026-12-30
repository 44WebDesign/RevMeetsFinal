// Profile-completion calculator (endowed-progress nudge). Pure + framework-free
// so it's easy to unit-test; the dashboard feeds it the signals it has already
// loaded. The steps are tailored to the account type — an enthusiast completes a
// garage + build gallery, a club completes its club page, a venue its venue
// page — so everyone sees a checklist that actually matches what they manage.
// A seeded "account created" step gives members progress they've "already made"
// and makes them more likely to finish the rest.

import {
  CLUB_PLACEHOLDER_DESCRIPTION,
  VENUE_PLACEHOLDER_DESCRIPTION,
  PLACEHOLDER_LOCATION,
} from "./profile";

export type ProfileStep = {
  key: string;
  label: string;
  done: boolean;
  href: string | null;
};

export type ProfileCompletion = {
  percent: number; // 0–100
  done: number;
  total: number;
  steps: ProfileStep[];
  nextStep: ProfileStep | null; // first incomplete actionable step
};

export type EnthusiastSignals = {
  kind: "enthusiast";
  id: string;
  name: string | null;
  bio: string | null;
  carMake: string | null;
  carModel: string | null;
  homeLat: number | null;
  homeLng: number | null;
  hasBuildPhoto: boolean;
};

export type ClubSignals = {
  kind: "club";
  slug: string;
  name: string | null;
  description: string | null;
  location: string | null;
  categories: string | null;
  imageUrl: string | null;
  hasGalleryPhoto: boolean;
};

export type VenueSignals = {
  kind: "venue";
  slug: string;
  name: string | null;
  description: string | null;
  address: string | null;
  amenities: string | null;
  imageUrl: string | null;
  hasGalleryPhoto: boolean;
};

export type ProfileSignals = EnthusiastSignals | ClubSignals | VenueSignals;

const filled = (s: string | null | undefined) => !!s && s.trim().length > 0;

export function computeProfileCompletion(s: ProfileSignals): ProfileCompletion {
  let steps: ProfileStep[];

  if (s.kind === "club") {
    steps = [
      { key: "account", label: "Create your account", done: true, href: null },
      { key: "name", label: "Name your club", done: filled(s.name), href: "/dashboard/club" },
      {
        key: "description",
        label: "Describe your club",
        done: filled(s.description) && s.description!.trim() !== CLUB_PLACEHOLDER_DESCRIPTION,
        href: "/dashboard/club",
      },
      {
        key: "location",
        label: "Set your location",
        done: filled(s.location) && s.location!.trim() !== PLACEHOLDER_LOCATION,
        href: "/dashboard/club",
      },
      { key: "categories", label: "Pick your categories", done: filled(s.categories), href: "/dashboard/club" },
      { key: "image", label: "Add a logo / cover image", done: filled(s.imageUrl), href: "/dashboard/club" },
      { key: "gallery", label: "Add a photo to your gallery", done: s.hasGalleryPhoto, href: `/clubs/${s.slug}` },
    ];
  } else if (s.kind === "venue") {
    steps = [
      { key: "account", label: "Create your account", done: true, href: null },
      { key: "name", label: "Name your venue", done: filled(s.name), href: "/dashboard/venue" },
      {
        key: "description",
        label: "Describe your venue",
        done: filled(s.description) && s.description!.trim() !== VENUE_PLACEHOLDER_DESCRIPTION,
        href: "/dashboard/venue",
      },
      { key: "address", label: "Add your address & map pin", done: filled(s.address), href: "/dashboard/venue" },
      { key: "amenities", label: "List your amenities", done: filled(s.amenities), href: "/dashboard/venue" },
      { key: "image", label: "Add a photo of your venue", done: filled(s.imageUrl), href: "/dashboard/venue" },
      { key: "gallery", label: "Add a photo to your gallery", done: s.hasGalleryPhoto, href: `/venues/${s.slug}` },
    ];
  } else {
    const memberHref = `/members/${s.id}`;
    steps = [
      { key: "account", label: "Create your account", done: true, href: null },
      { key: "name", label: "Add your display name", done: filled(s.name), href: "/account" },
      { key: "bio", label: "Write a short bio", done: filled(s.bio), href: "/account" },
      { key: "car", label: "Add your car to your garage", done: !!(s.carMake && s.carModel), href: "/account" },
      { key: "location", label: "Set your location for nearby events", done: s.homeLat !== null && s.homeLng !== null, href: "/account" },
      { key: "photo", label: "Upload a photo of your build", done: s.hasBuildPhoto, href: memberHref },
    ];
  }

  const done = steps.filter((x) => x.done).length;
  const total = steps.length;
  const percent = Math.round((done / total) * 100);
  const nextStep = steps.find((x) => !x.done && x.href) ?? null;

  return { percent, done, total, steps, nextStep };
}
