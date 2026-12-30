import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handle, ok, fail } from "@/lib/api";
import { notify } from "@/lib/notifications";

const photoSchema = z.object({
  url: z.string().url("A valid image URL is required"),
  caption: z.string().max(200).optional().nullable(),
  // At most one target. Omit all three for the caller's build gallery; set one
  // to attach the photo to an event / club gallery / venue gallery.
  eventId: z.string().optional().nullable(),
  clubId: z.string().optional().nullable(),
  venueId: z.string().optional().nullable(),
});

// Add a photo to the caller's build gallery, an event they attended, or a club
// / venue gallery they own.
export const POST = handle(async (req: Request) => {
  const user = await requireUser();
  const data = photoSchema.parse(await req.json());

  // Club gallery — owner (or admin) only.
  if (data.clubId) {
    const club = await prisma.club.findUnique({ where: { id: data.clubId } });
    if (!club) return fail("Club not found", 404);
    if (club.ownerId !== user.id && user.role !== "ADMIN") {
      return fail("Only the club owner can add gallery photos", 403);
    }
    const photo = await prisma.photo.create({
      data: { uploaderId: user.id, clubId: club.id, url: data.url, caption: data.caption || null },
    });
    return ok({ id: photo.id }, 201);
  }

  // Venue gallery — owner (or admin) only.
  if (data.venueId) {
    const venue = await prisma.venue.findUnique({ where: { id: data.venueId } });
    if (!venue) return fail("Venue not found", 404);
    if (venue.ownerId !== user.id && user.role !== "ADMIN") {
      return fail("Only the venue owner can add gallery photos", 403);
    }
    const photo = await prisma.photo.create({
      data: { uploaderId: user.id, venueId: venue.id, url: data.url, caption: data.caption || null },
    });
    return ok({ id: photo.id }, 201);
  }

  if (data.eventId) {
    const event = await prisma.event.findUnique({ where: { id: data.eventId } });
    if (!event) return fail("Event not found", 404);
    const registered = await prisma.registration.findUnique({
      where: { userId_eventId: { userId: user.id, eventId: event.id } },
    });
    if (!registered) {
      return fail("Only attendees can add photos to an event — register first", 403);
    }
    const photo = await prisma.photo.create({
      data: { uploaderId: user.id, eventId: event.id, url: data.url, caption: data.caption || null },
    });
    if (event.organiserId !== user.id) {
      await notify({
        userId: event.organiserId,
        type: "PHOTO",
        message: `${user.name} added a photo to ${event.title}`,
        link: `/events/${event.slug}`,
      });
    }
    return ok({ id: photo.id }, 201);
  }

  const photo = await prisma.photo.create({
    data: { uploaderId: user.id, url: data.url, caption: data.caption || null },
  });
  return ok({ id: photo.id }, 201);
});
