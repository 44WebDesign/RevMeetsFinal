import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { bootstrapProfileForRole, CLUB_PLACEHOLDER_DESCRIPTION, PLACEHOLDER_LOCATION, VENUE_PLACEHOLDER_DESCRIPTION } from "@/lib/profile";

// Database-backed checks for club/venue photo galleries and the profile
// bootstrap. Requires DATABASE_URL pointing at a Postgres with the schema
// pushed. Run: npm run test:integration
const prisma = new PrismaClient();
const tag = `gal${Date.now()}`;

beforeAll(async () => prisma.$connect());
afterAll(async () => prisma.$disconnect());

describe("club / venue galleries", () => {
  it("keeps club, venue and personal build-gallery photos separate", async () => {
    const owner = await prisma.user.create({
      data: { email: `${tag}-o@t.com`, name: "Owner", role: "ORGANISER" },
    });
    const club = await prisma.club.create({
      data: { ownerId: owner.id, name: "C", slug: `${tag}-c`, description: "d", location: "L" },
    });
    const venue = await prisma.venue.create({
      data: { ownerId: owner.id, name: "V", slug: `${tag}-v`, description: "d", address: "a", city: "London", lat: 51.5, lng: -0.1 },
    });

    // One photo in each "bucket", all uploaded by the same owner user.
    await prisma.photo.create({ data: { uploaderId: owner.id, clubId: club.id, url: "https://x/club.jpg" } });
    await prisma.photo.create({ data: { uploaderId: owner.id, venueId: venue.id, url: "https://x/venue.jpg" } });
    await prisma.photo.create({ data: { uploaderId: owner.id, url: "https://x/build.jpg" } });

    // Club gallery = photos with that clubId.
    const clubPhotos = await prisma.photo.findMany({ where: { clubId: club.id } });
    expect(clubPhotos).toHaveLength(1);
    expect(clubPhotos[0].url).toBe("https://x/club.jpg");

    // Venue gallery = photos with that venueId.
    const venuePhotos = await prisma.photo.findMany({ where: { venueId: venue.id } });
    expect(venuePhotos).toHaveLength(1);

    // Personal build gallery = eventId/clubId/venueId all null — must NOT
    // include the club/venue gallery photos.
    const build = await prisma.photo.findMany({
      where: { uploaderId: owner.id, eventId: null, clubId: null, venueId: null },
    });
    expect(build).toHaveLength(1);
    expect(build[0].url).toBe("https://x/build.jpg");
  });

  it("cascades gallery photos when the club is deleted", async () => {
    const owner = await prisma.user.create({ data: { email: `${tag}-o2@t.com`, name: "O2", role: "ORGANISER" } });
    const club = await prisma.club.create({ data: { ownerId: owner.id, name: "C2", slug: `${tag}-c2`, description: "d", location: "L" } });
    const photo = await prisma.photo.create({ data: { uploaderId: owner.id, clubId: club.id, url: "https://x/c2.jpg" } });

    await prisma.club.delete({ where: { id: club.id } });
    expect(await prisma.photo.findUnique({ where: { id: photo.id } })).toBeNull();
    // The uploader user is untouched.
    expect(await prisma.user.findUnique({ where: { id: owner.id } })).not.toBeNull();
  });
});

describe("profile bootstrap", () => {
  it("creates a club with placeholder description + location", async () => {
    const u = await prisma.user.create({ data: { email: `${tag}-club@t.com`, name: "Apex Club", role: "ORGANISER" } });
    await bootstrapProfileForRole(u.id, "ORGANISER", "Apex Club");
    const club = await prisma.club.findUnique({ where: { ownerId: u.id } });
    expect(club).not.toBeNull();
    expect(club!.name).toBe("Apex Club");
    expect(club!.description).toBe(CLUB_PLACEHOLDER_DESCRIPTION);
    expect(club!.location).toBe(PLACEHOLDER_LOCATION);
  });

  it("creates a venue with placeholder description", async () => {
    const u = await prisma.user.create({ data: { email: `${tag}-ven@t.com`, name: "The Paddock", role: "VENUE" } });
    await bootstrapProfileForRole(u.id, "VENUE", "The Paddock");
    const venue = await prisma.venue.findUnique({ where: { ownerId: u.id } });
    expect(venue).not.toBeNull();
    expect(venue!.description).toBe(VENUE_PLACEHOLDER_DESCRIPTION);
  });
});
