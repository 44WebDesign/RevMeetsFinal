import { prisma } from "./prisma";
import { uniqueSlug } from "./utils";
import type { Role } from "./enums";

// Placeholder values a freshly-bootstrapped club/venue starts with. The
// profile-completion checklist treats these as "not done yet" so the member is
// nudged to replace them with real content.
export const CLUB_PLACEHOLDER_DESCRIPTION =
  "Tell the community about your club and the events you run.";
export const VENUE_PLACEHOLDER_DESCRIPTION =
  "Describe your venue and why it's great for car meets and events.";
export const PLACEHOLDER_LOCATION = "United Kingdom";

// Create the empty Club or Venue profile that hosts/venues start with, so they
// have something to edit immediately after signing up (email or Google).
export async function bootstrapProfileForRole(
  userId: string,
  role: Role,
  name: string,
): Promise<void> {
  if (role === "ORGANISER") {
    const exists = await prisma.club.findUnique({ where: { ownerId: userId } });
    if (exists) return;
    await prisma.club.create({
      data: {
        ownerId: userId,
        // Club accounts sign up with their club name, which is also the account
        // display name — use it directly for the club profile.
        name,
        slug: uniqueSlug(name),
        description: CLUB_PLACEHOLDER_DESCRIPTION,
        location: PLACEHOLDER_LOCATION,
      },
    });
  } else if (role === "VENUE") {
    const exists = await prisma.venue.findUnique({ where: { ownerId: userId } });
    if (exists) return;
    await prisma.venue.create({
      data: {
        ownerId: userId,
        name,
        slug: uniqueSlug(name),
        description: VENUE_PLACEHOLDER_DESCRIPTION,
        address: "",
        city: PLACEHOLDER_LOCATION,
        lat: 52.5,
        lng: -1.9,
      },
    });
  }
}
