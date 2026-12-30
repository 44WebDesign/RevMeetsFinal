import { describe, it, expect } from "vitest";
import {
  computeProfileCompletion,
  type EnthusiastSignals,
  type ClubSignals,
  type VenueSignals,
} from "./profileCompletion";
import {
  CLUB_PLACEHOLDER_DESCRIPTION,
  VENUE_PLACEHOLDER_DESCRIPTION,
  PLACEHOLDER_LOCATION,
} from "./profile";

const base: EnthusiastSignals = {
  kind: "enthusiast",
  id: "u1",
  name: "Ben",
  bio: null,
  carMake: null,
  carModel: null,
  homeLat: null,
  homeLng: null,
  hasBuildPhoto: false,
};

describe("computeProfileCompletion — enthusiast", () => {
  it("seeds progress from the always-done steps (endowed progress)", () => {
    const c = computeProfileCompletion(base);
    // account + name done out of 6
    expect(c.done).toBe(2);
    expect(c.total).toBe(6);
    expect(c.percent).toBe(33);
  });

  it("counts each completed signal", () => {
    const c = computeProfileCompletion({
      ...base,
      bio: "Love my Skyline",
      carMake: "Nissan",
      carModel: "Skyline",
      homeLat: 51.5,
      homeLng: -0.1,
      hasBuildPhoto: true,
    });
    expect(c.percent).toBe(100);
    expect(c.nextStep).toBeNull();
  });

  it("requires both make and model for the garage step", () => {
    const c = computeProfileCompletion({ ...base, carMake: "Nissan" });
    expect(c.steps.find((s) => s.key === "car")!.done).toBe(false);
  });

  it("treats whitespace-only bio/name as not done", () => {
    const c = computeProfileCompletion({ ...base, name: "   ", bio: "  " });
    expect(c.steps.find((s) => s.key === "name")!.done).toBe(false);
    expect(c.steps.find((s) => s.key === "bio")!.done).toBe(false);
  });

  it("points nextStep at the first incomplete actionable step", () => {
    const c = computeProfileCompletion(base);
    expect(c.nextStep?.key).toBe("bio");
    expect(c.nextStep?.href).toBe("/account");
  });

  it("links the build-photo step to the member profile", () => {
    const c = computeProfileCompletion(base);
    expect(c.steps.find((s) => s.key === "photo")!.href).toBe("/members/u1");
  });
});

const clubBase: ClubSignals = {
  kind: "club",
  slug: "apex",
  name: "Apex Drivers",
  description: CLUB_PLACEHOLDER_DESCRIPTION,
  location: PLACEHOLDER_LOCATION,
  categories: null,
  imageUrl: null,
  hasGalleryPhoto: false,
};

describe("computeProfileCompletion — club", () => {
  it("uses club-specific steps linked to the club dashboard", () => {
    const c = computeProfileCompletion(clubBase);
    expect(c.total).toBe(7);
    expect(c.steps.map((s) => s.key)).toEqual([
      "account",
      "name",
      "description",
      "location",
      "categories",
      "image",
      "gallery",
    ]);
    expect(c.nextStep?.href).toBe("/dashboard/club");
  });

  it("treats the bootstrap placeholder description/location as not done", () => {
    const c = computeProfileCompletion(clubBase);
    expect(c.steps.find((s) => s.key === "description")!.done).toBe(false);
    expect(c.steps.find((s) => s.key === "location")!.done).toBe(false);
  });

  it("counts real content and links the gallery step to the public page", () => {
    const c = computeProfileCompletion({
      ...clubBase,
      description: "We run weekly JDM meets across the Midlands.",
      location: "Birmingham",
      categories: "JDM, Meets",
      imageUrl: "https://example.com/logo.png",
      hasGalleryPhoto: true,
    });
    expect(c.percent).toBe(100);
    expect(c.steps.find((s) => s.key === "gallery")!.href).toBe("/clubs/apex");
  });
});

const venueBase: VenueSignals = {
  kind: "venue",
  slug: "paddock",
  name: "The Paddock",
  description: VENUE_PLACEHOLDER_DESCRIPTION,
  address: "",
  amenities: null,
  imageUrl: null,
  hasGalleryPhoto: false,
};

describe("computeProfileCompletion — venue", () => {
  it("uses venue-specific steps linked to the venue dashboard", () => {
    const c = computeProfileCompletion(venueBase);
    expect(c.total).toBe(7);
    expect(c.steps.map((s) => s.key)).toEqual([
      "account",
      "name",
      "description",
      "address",
      "amenities",
      "image",
      "gallery",
    ]);
    expect(c.nextStep?.href).toBe("/dashboard/venue");
  });

  it("reaches 100% once every venue field is filled", () => {
    const c = computeProfileCompletion({
      ...venueBase,
      description: "A 500-capacity showground ten minutes from the M1.",
      address: "1 Showground Way, Towcester",
      amenities: "parking,toilets",
      imageUrl: "https://example.com/venue.png",
      hasGalleryPhoto: true,
    });
    expect(c.percent).toBe(100);
    expect(c.steps.find((s) => s.key === "gallery")!.href).toBe("/venues/paddock");
  });
});
