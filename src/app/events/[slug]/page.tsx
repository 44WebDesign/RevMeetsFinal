import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { MapView } from "@/components/MapView";
import { AttendButton } from "@/components/AttendButton";
import { ReviewSection } from "@/components/ReviewSection";
import { PhotoGallery } from "@/components/PhotoGallery";
import { RecordRecentView, RecentEventsStrip } from "@/components/RecentlyViewed";
import { AmenityList } from "@/components/AmenityList";
import { SaveButton } from "@/components/SaveButton";
import { AddToCalendar } from "@/components/AddToCalendar";
import { ShareBar } from "@/components/ShareBar";
import { ReportButton } from "@/components/ReportButton";
import { EventCard } from "@/components/EventCard";
import { Breadcrumbs, breadcrumbLd } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { parseAmenities } from "@/lib/amenities";
import { eventTypeColor, eventTypeLabel, EVENT_TYPE_SLUGS, type EventType } from "@/lib/enums";
import { getSavedEventIds } from "@/lib/queries";
import { formatDateTime } from "@/lib/utils";
import { dateProximity, spacesLeft, isFillingUp } from "@/lib/urgency";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

// Cached so generateMetadata and the page share a single query per request.
const getEvent = cache((slug: string) =>
  prisma.event.findUnique({
    where: { slug },
    include: {
      club: true,
      venue: true,
      organiser: { select: { name: true, avatarColor: true } },
      _count: { select: { registrations: true, savedBy: true } },
    },
  }),
);

const FALLBACK_EVENT_IMG =
  "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) return { title: "Event not found" };

  const when = formatDateTime(event.startsAt);
  const desc =
    event.description.length > 155
      ? `${event.description.slice(0, 152)}…`
      : event.description;
  const url = absoluteUrl(`/events/${event.slug}`);
  // Use the event's own cover photo for the share preview when it has one;
  // otherwise omit images here so Next falls back to the generated branded
  // card (opengraph-image.tsx) instead of a generic stock photo.
  const image = event.imageUrl || null;

  return {
    title: `${event.title} — ${event.city}, ${when}`,
    description: desc,
    alternates: { canonical: `/events/${event.slug}` },
    openGraph: {
      type: "article",
      title: event.title,
      description: desc,
      url,
      ...(image ? { images: [{ url: image }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: event.title,
      description: desc,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function EventDetail({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ created?: string; updated?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const session = await getSession();

  const event = await getEvent(slug);

  if (!event) notFound();

  // Owner (or admin) sees an Edit button; just-created/updated shows a banner.
  const isOwner = !!session && (session.sub === event.organiserId || session.role === "ADMIN");
  const justCreated = sp?.created === "1";
  const justUpdated = sp?.updated === "1";

  const registered = session
    ? !!(await prisma.registration.findUnique({
        where: { userId_eventId: { userId: session.sub, eventId: event.id } },
      }))
    : false;

  // Reviews (list + the caller's own, for the form's initial state)
  const reviewRows = await prisma.review.findMany({
    where: { eventId: event.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: { select: { name: true, avatarColor: true } } },
  });
  const reviews = reviewRows.map((r) => ({
    id: r.id,
    rating: r.rating,
    body: r.body,
    author: r.user.name,
    avatarColor: r.user.avatarColor,
    createdAt: r.createdAt.toISOString(),
  }));
  const avgRating =
    reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : null;
  const myRating = session
    ? reviewRows.find((r) => r.userId === session.sub)?.rating ?? null
    : null;
  const eventStarted = event.startsAt <= new Date();

  // Attendee photo wall
  const photoRows = await prisma.photo.findMany({
    where: { eventId: event.id },
    orderBy: { createdAt: "desc" },
    take: 60,
    include: { uploader: { select: { id: true, name: true, avatarColor: true } } },
  });
  const photos = photoRows.map((p) => ({
    id: p.id,
    url: p.url,
    caption: p.caption,
    uploaderId: p.uploaderId,
    uploaderName: p.uploader.name,
    avatarColor: p.uploader.avatarColor,
  }));

  const saved = session
    ? !!(await prisma.savedEvent.findUnique({
        where: { userId_eventId: { userId: session.sub, eventId: event.id } },
      }))
    : false;
  const eventUrl = absoluteUrl(`/events/${event.slug}`);
  const locationText = [event.address, event.city, event.region].filter(Boolean).join(", ");

  const color = eventTypeColor(event.type);
  const full = !!event.capacity && event._count.registrations >= event.capacity;
  const fallbackImg = FALLBACK_EVENT_IMG;
  const finished = (event.endsAt ?? event.startsAt) < new Date();

  // Related upcoming events of the same type (onward discovery).
  const relatedRows = await prisma.event.findMany({
    where: { status: "PUBLISHED", startsAt: { gte: new Date() }, id: { not: event.id }, type: event.type },
    orderBy: { startsAt: "asc" },
    take: 3,
    include: { _count: { select: { registrations: true } }, club: { select: { name: true } } },
  });
  const relatedSaved = session
    ? await getSavedEventIds(session.sub, relatedRows.map((e) => e.id))
    : new Set<string>();
  const related = relatedRows.map((e) => ({
    id: e.id,
    slug: e.slug,
    title: e.title,
    description: e.description,
    type: e.type,
    city: e.city,
    startsAt: e.startsAt.toISOString(),
    imageUrl: e.imageUrl,
    attendees: e._count.registrations,
    clubName: e.club?.name ?? null,
    amenities: e.amenities,
    featured: e.featured,
    saved: relatedSaved.has(e.id),
  }));

  const typeSlug = EVENT_TYPE_SLUGS[event.type as EventType];
  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Events", href: "/events" },
    ...(typeSlug ? [{ label: eventTypeLabel(event.type), href: `/events/type/${typeSlug}` }] : []),
    { label: event.title },
  ];

  // Event's own amenity selection; events created before this feature fall
  // back to their venue's amenities.
  const amenitiesStr = event.amenities || event.venue?.amenities || "";
  const amenityItems = parseAmenities(amenitiesStr);

  // Schema.org Event — powers Google's event rich results.
  const priceMatch = event.priceInfo?.match(/([\d]+(?:\.\d{1,2})?)/);
  const isFree = /free/i.test(event.priceInfo ?? "");
  const offers =
    isFree || priceMatch
      ? {
          "@type": "Offer",
          price: isFree ? 0 : Number(priceMatch![1]),
          priceCurrency: "GBP",
          availability: full
            ? "https://schema.org/SoldOut"
            : "https://schema.org/InStock",
          url: absoluteUrl(`/events/${event.slug}`),
        }
      : undefined;

  const eventLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description,
    startDate: event.startsAt.toISOString(),
    ...(event.endsAt ? { endDate: event.endsAt.toISOString() } : {}),
    eventStatus:
      event.status === "CANCELLED"
        ? "https://schema.org/EventCancelled"
        : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    image: [event.imageUrl || fallbackImg],
    url: absoluteUrl(`/events/${event.slug}`),
    location: {
      "@type": "Place",
      name: event.venue?.name || `${event.city}${event.region ? `, ${event.region}` : ""}`,
      address: {
        "@type": "PostalAddress",
        streetAddress: event.address || undefined,
        addressLocality: event.city,
        addressRegion: event.region || undefined,
        addressCountry: "GB",
      },
      geo: {
        "@type": "GeoCoordinates",
        latitude: event.lat,
        longitude: event.lng,
      },
      ...(amenityItems.length
        ? {
            amenityFeature: amenityItems.map((a) => ({
              "@type": "LocationFeatureSpecification",
              name: a.label,
              value: true,
            })),
          }
        : {}),
    },
    organizer: {
      "@type": "Organization",
      name: event.club?.name || event.organiser.name,
      ...(event.club ? { url: absoluteUrl(`/clubs/${event.club.slug}`) } : {}),
    },
    ...(offers ? { offers } : {}),
    ...(avgRating !== null
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(avgRating.toFixed(1)),
            reviewCount: reviews.length,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  return (
    <>
      <JsonLd data={eventLd} />
      <JsonLd data={breadcrumbLd(crumbs, absoluteUrl)} />
      <RecordRecentView
        event={{
          slug: event.slug,
          title: event.title,
          city: event.city,
          type: event.type,
          startsAt: event.startsAt.toISOString(),
          imageUrl: event.imageUrl,
        }}
      />
      {(justCreated || justUpdated) && (
        <div
          style={{
            background: "rgba(76,175,80,.12)",
            borderBottom: "1px solid rgba(76,175,80,.35)",
            color: "#8fe58f",
            padding: ".85rem 1.5rem",
            textAlign: "center",
            fontSize: ".92rem",
            fontWeight: 600,
          }}
        >
          <i className="fas fa-circle-check" />{" "}
          {justCreated ? "🏁 Your event has been created." : "Your changes have been saved."}
        </div>
      )}
      <div className="container" style={{ padding: ".9rem 1.5rem 0" }}>
        <Breadcrumbs items={crumbs} />
      </div>
      {/* Hero image */}
      <div style={{ position: "relative", height: 360, overflow: "hidden" }}>
        {isOwner && (
          <Link
            href={`/dashboard/events/${event.id}/edit`}
            className="btn-ghost"
            style={{
              position: "absolute",
              top: "1rem",
              right: "1.5rem",
              zIndex: 2,
              background: "rgba(8,8,8,.65)",
              backdropFilter: "blur(4px)",
              color: "#fff",
            }}
          >
            <i className="fas fa-pen" /> Edit event
          </Link>
        )}
        <Image
          src={event.imageUrl || fallbackImg}
          alt={event.title}
          fill
          priority
          sizes="100vw"
          style={{ objectFit: "cover", filter: "brightness(.45)" }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(to bottom, rgba(8,8,8,.2), var(--bg))",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            maxWidth: 1200,
            margin: "0 auto",
            padding: "2rem 1.5rem",
          }}
        >
          <span style={{ display: "inline-flex", gap: ".4rem", flexWrap: "wrap" }}>
            <span className="pill" style={{ background: color, color: "#fff" }}>
              {eventTypeLabel(event.type)}
            </span>
            {finished && (
              <span className="pill" style={{ background: "rgba(8,8,8,.7)", color: "#bbb", border: "1px solid var(--bdr2)" }}>
                <i className="fas fa-flag-checkered" /> Finished
              </span>
            )}
          </span>
          <h1 className="hd" style={{ fontSize: "clamp(2.25rem,5vw,3.75rem)", marginTop: ".5rem", lineHeight: 1 }}>
            {event.title}
          </h1>
          <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap", marginTop: ".75rem", color: "rgba(245,245,245,.85)", fontSize: ".9rem" }}>
            <span><i className="fas fa-calendar-alt" style={{ color }} /> {formatDateTime(event.startsAt)}</span>
            <span><i className="fas fa-location-dot" style={{ color }} /> {event.city}{event.region ? `, ${event.region}` : ""}</span>
          </div>
          <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap", marginTop: ".85rem" }}>
            <span
              style={{
                display: "inline-flex", alignItems: "center", gap: ".4rem",
                fontSize: ".95rem", fontWeight: 700, color: "#fff",
                background: color, borderRadius: 999, padding: ".35rem .85rem",
              }}
            >
              <i className="fas fa-users" /> {event._count.registrations}
              <span style={{ fontWeight: 500 }}>going</span>
            </span>
            {event._count.savedBy > 0 && (
              <span
                style={{
                  display: "inline-flex", alignItems: "center", gap: ".4rem",
                  fontSize: ".95rem", fontWeight: 700, color: "#fff",
                  background: "rgba(255,255,255,.12)", border: "1px solid rgba(255,255,255,.25)",
                  borderRadius: 999, padding: ".35rem .85rem",
                }}
              >
                <i className="fas fa-heart" /> {event._count.savedBy}
                <span style={{ fontWeight: 500 }}>interested</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <section className="section home-sec" style={{ paddingTop: "2.5rem" }}>
        <div className="container">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "2.5rem" }} className="detail-grid">
            {/* Main */}
            <div>
              <h2 className="hd" style={{ fontSize: "1.75rem", marginBottom: "1rem" }}>About This Event</h2>
              <p style={{ color: "rgba(245,245,245,.82)", lineHeight: 1.8, whiteSpace: "pre-wrap" }}>
                {event.description}
              </p>

              {amenityItems.length > 0 && (
                <>
                  <h2 className="hd" style={{ fontSize: "1.75rem", margin: "2.5rem 0 1rem" }}>
                    What&apos;s There
                  </h2>
                  <AmenityList amenities={amenitiesStr} accent={color} />
                </>
              )}

              {event.address && (
                <>
                  <h2 className="hd" style={{ fontSize: "1.75rem", margin: "2.5rem 0 1rem" }}>Location</h2>
                  <p style={{ color: "var(--mut)", marginBottom: "1rem" }}>
                    <i className="fas fa-location-dot" style={{ color }} /> {event.address}
                  </p>
                </>
              )}
              <div style={{ marginTop: event.address ? 0 : "2rem" }}>
                <MapView
                  points={[
                    {
                      id: event.id,
                      slug: event.slug,
                      lat: event.lat,
                      lng: event.lng,
                      title: event.title,
                      type: event.type,
                      color,
                      subtitle: event.city,
                      href: `/events/${event.slug}`,
                      kind: "event",
                    },
                  ]}
                  center={[event.lat, event.lng]}
                  zoom={12}
                  height={320}
                />
              </div>

              <ReviewSection
                target="event"
                targetId={event.id}
                reviews={reviews}
                average={avgRating}
                canReview={eventStarted && registered}
                myRating={myRating}
                loggedIn={!!session}
                disabledReason={
                  !eventStarted
                    ? "Reviews open once the event starts."
                    : !registered
                      ? "Only attendees can review this event."
                      : null
                }
              />

              <PhotoGallery
                title="Photos"
                photos={photos}
                eventId={event.id}
                canAdd={registered}
                currentUserId={session?.sub ?? null}
                isAdmin={session?.role === "ADMIN"}
                emptyText={
                  registered
                    ? "No photos yet — share the first shot from the day."
                    : "No photos yet. Register and attend to add yours."
                }
                addPrompt="Share a photo from this event"
              />
            </div>

            {/* Sidebar */}
            <aside>
              <div className="card-surface" style={{ padding: "1.5rem", position: "sticky", top: 88 }}>
                <div style={{ marginBottom: "1rem" }}>
                  <div style={{ fontSize: ".7rem", textTransform: "uppercase", letterSpacing: ".1em", color: "var(--mut)" }}>
                    Price
                  </div>
                  <div className="hd" style={{ fontSize: "1.75rem", color: "var(--or)" }}>
                    {event.priceInfo || "Free Entry"}
                  </div>
                </div>

                {event.capacity && (
                  <div style={{ marginBottom: ".5rem", fontSize: ".85rem", color: "var(--mut)" }}>
                    <i className="fas fa-user-group" /> {event._count.registrations} / {event.capacity} spaces filled
                  </div>
                )}

                {finished ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: ".6rem",
                      padding: ".85rem 1rem",
                      borderRadius: 8,
                      background: "var(--card2)",
                      border: "1px solid var(--bdr2)",
                      color: "var(--mut)",
                      fontSize: ".88rem",
                    }}
                  >
                    <i className="fas fa-flag-checkered" style={{ color: "var(--or)" }} />
                    This event has finished. Browse{" "}
                    <Link href="/events" style={{ color: "var(--or)", textDecoration: "none" }}>upcoming events</Link>.
                  </div>
                ) : (
                  <>
                    {/* Honest urgency cues */}
                    {(() => {
                      const left = spacesLeft(event.capacity, event._count.registrations);
                      const filling = isFillingUp(event.capacity, event._count.registrations);
                      const prox = dateProximity(event.startsAt);
                      if (!filling && !prox) return null;
                      return (
                        <div style={{ display: "flex", gap: ".4rem", flexWrap: "wrap", marginBottom: "1rem" }}>
                          {filling && left !== null && (
                            <span className="pill" style={{ background: "rgba(255,191,71,.14)", color: "#ffbf47", border: "1px solid rgba(255,191,71,.45)" }}>
                              <i className="fas fa-fire" /> Only {left} left
                            </span>
                          )}
                          {prox && (
                            <span className="pill" style={{ background: prox.urgent ? color : "rgba(255,255,255,.06)", color: prox.urgent ? "#fff" : "var(--txt)", border: prox.urgent ? "none" : "1px solid var(--bdr2)" }}>
                              <i className="fas fa-clock" /> {prox.label}
                            </span>
                          )}
                        </div>
                      );
                    })()}

                    <AttendButton
                      eventId={event.id}
                      initialRegistered={registered}
                      initialAttendees={event._count.registrations}
                      loggedIn={!!session}
                      full={full}
                    />

                    <div style={{ display: "grid", gap: ".5rem", marginTop: ".75rem" }}>
                      <SaveButton eventId={event.id} initialSaved={saved} loggedIn={!!session} />
                      <AddToCalendar
                        title={event.title}
                        description={event.description}
                        location={locationText}
                        start={event.startsAt.toISOString()}
                        end={event.endsAt ? event.endsAt.toISOString() : null}
                        url={eventUrl}
                      />
                    </div>
                  </>
                )}

                <div style={{ borderTop: "1px solid var(--bdr)", margin: "1.25rem 0 1rem", paddingTop: "1.25rem" }}>
                  <div style={{ fontSize: ".7rem", textTransform: "uppercase", letterSpacing: ".1em", color: "var(--mut)", marginBottom: ".6rem" }}>
                    Share
                  </div>
                  <ShareBar url={eventUrl} title={event.title} />
                </div>

                <div style={{ borderTop: "1px solid var(--bdr)", margin: "0 0 1.25rem", paddingTop: "1.25rem" }}>
                  <div style={{ fontSize: ".7rem", textTransform: "uppercase", letterSpacing: ".1em", color: "var(--mut)", marginBottom: ".5rem" }}>
                    Organised by
                  </div>
                  {event.club ? (
                    <Link href={`/clubs/${event.club.slug}`} style={{ display: "flex", alignItems: "center", gap: ".6rem", textDecoration: "none", color: "inherit" }}>
                      <span style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--or)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: ".8rem", color: "#fff" }}>
                        <i className="fas fa-users-gear" />
                      </span>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: ".9rem" }}>{event.club.name}</div>
                        <div style={{ fontSize: ".78rem", color: "var(--mut)" }}>View club →</div>
                      </div>
                    </Link>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: ".6rem" }}>
                      <span style={{ width: 36, height: 36, borderRadius: "50%", background: event.organiser.avatarColor, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: ".8rem", color: "#fff" }}>
                        {event.organiser.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div style={{ fontWeight: 700, fontSize: ".9rem" }}>{event.organiser.name}</div>
                    </div>
                  )}
                </div>

                {event.venue && (
                  <div style={{ borderTop: "1px solid var(--bdr)", paddingTop: "1.25rem" }}>
                    <div style={{ fontSize: ".7rem", textTransform: "uppercase", letterSpacing: ".1em", color: "var(--mut)", marginBottom: ".5rem" }}>
                      Venue
                    </div>
                    <Link href={`/venues/${event.venue.slug}`} style={{ color: "#00BCD4", textDecoration: "none", fontSize: ".9rem", fontWeight: 600 }}>
                      <i className="fas fa-warehouse" /> {event.venue.name} →
                    </Link>
                  </div>
                )}

                <div style={{ borderTop: "1px solid var(--bdr)", marginTop: "1.25rem", paddingTop: "1rem" }}>
                  <ReportButton targetType="EVENT" targetId={event.id} loggedIn={!!session} />
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section home-sec" style={{ background: "var(--bg2)" }}>
          <div className="container">
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
              <h2 className="hd" style={{ fontSize: "1.6rem" }}>
                More {eventTypeLabel(event.type).toLowerCase()} events
              </h2>
              {typeSlug && (
                <Link href={`/events/type/${typeSlug}`} className="btn-ghost">
                  View all <i className="fas fa-arrow-right" />
                </Link>
              )}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(270px,1fr))", gap: "1.5rem" }}>
              {related.map((e) => (
                <EventCard key={e.id} event={e} />
              ))}
            </div>
          </div>
        </section>
      )}

      <RecentEventsStrip excludeSlug={event.slug} heading="Recently viewed" />

      <style>{`@media (max-width: 860px){.detail-grid{grid-template-columns:1fr !important}}`}</style>
    </>
  );
}
