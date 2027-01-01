import type { Metadata } from "next";
import { cache } from "react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { EventCard } from "@/components/EventCard";
import { FollowButton } from "@/components/FollowButton";
import { ProfileFollowing } from "@/components/ProfileFollowing";
import { PhotoGallery } from "@/components/PhotoGallery";
import { YouTubeEmbed } from "@/components/YouTubeEmbed";
import { ShareBar } from "@/components/ShareBar";
import { ReviewSection } from "@/components/ReviewSection";
import { CalendarSubscribe } from "@/components/CalendarSubscribe";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { Breadcrumbs, breadcrumbLd } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { getSavedEventIds, getFollowedProfiles } from "@/lib/queries";
import { formatDate } from "@/lib/utils";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const getClub = cache((slug: string) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return prisma.club.findUnique({
    where: { slug },
    include: {
      _count: { select: { follows: true } },
      photos: { orderBy: { createdAt: "desc" }, take: 60 },
      events: {
        where: { status: "PUBLISHED", startsAt: { gte: startOfToday } },
        orderBy: { startsAt: "asc" },
        include: { _count: { select: { registrations: true } } },
      },
    },
  });
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const club = await getClub(slug);
  if (!club) return { title: "Club not found" };

  const desc =
    club.description.length > 155 ? `${club.description.slice(0, 152)}…` : club.description;

  return {
    title: `${club.name} — Car Club in ${club.location}`,
    description: desc,
    alternates: { canonical: `/clubs/${club.slug}` },
    openGraph: {
      type: "profile",
      title: club.name,
      description: desc,
      url: absoluteUrl(`/clubs/${club.slug}`),
      ...(club.imageUrl ? { images: [{ url: club.imageUrl }] } : {}),
    },
  };
}

export default async function ClubDetail({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { slug } = await params;
  const justSaved = (await searchParams)?.saved === "1";
  const session = await getSession();

  const club = await getClub(slug);

  if (!club) notFound();

  const following = session
    ? !!(await prisma.clubFollow.findUnique({
        where: { userId_clubId: { userId: session.sub, clubId: club.id } },
      }))
    : false;

  const cats = club.categories.split(",").map((c) => c.trim()).filter(Boolean);
  const fallback = "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1200&q=80";

  const savedSet = session
    ? await getSavedEventIds(session.sub, club.events.map((e) => e.id))
    : new Set<string>();

  // Reviews
  const reviewRows = await prisma.review.findMany({
    where: { clubId: club.id },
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
    reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
  const myRating = session
    ? reviewRows.find((r) => r.userId === session.sub)?.rating ?? null
    : null;
  const isOwner = session?.sub === club.ownerId;
  const follows = await getFollowedProfiles(club.ownerId);
  const galleryPhotos = club.photos.map((p) => ({
    id: p.id,
    url: p.url,
    caption: p.caption,
    uploaderId: p.uploaderId,
    uploaderName: club.name,
    avatarColor: "#FF5F1F",
  }));

  const clubLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: club.name,
    description: club.description,
    url: absoluteUrl(`/clubs/${club.slug}`),
    ...(club.imageUrl ? { logo: club.imageUrl, image: club.imageUrl } : {}),
    ...(club.website ? { sameAs: [club.website] } : {}),
    address: {
      "@type": "PostalAddress",
      addressLocality: club.location,
      addressRegion: club.region || undefined,
      addressCountry: "GB",
    },
    knowsAbout: cats,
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

  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Clubs", href: "/clubs" },
    { label: club.name },
  ];

  return (
    <>
      <JsonLd data={clubLd} />
      <JsonLd data={breadcrumbLd(crumbs, absoluteUrl)} />
      {justSaved && (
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
          <i className="fas fa-circle-check" /> Your club profile has been saved.
        </div>
      )}
      <div className="container" style={{ padding: ".9rem 1.5rem 0" }}>
        <Breadcrumbs items={crumbs} />
      </div>
      <div style={{ position: "relative", height: 260, overflow: "hidden" }}>
        <Image src={club.imageUrl || fallback} alt={club.name} fill priority sizes="100vw" style={{ objectFit: "cover", filter: "brightness(.4)" }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(8,8,8,.2), var(--bg))" }} />
      </div>

      <section className="section" style={{ paddingTop: "1.5rem" }}>
        <div className="container">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem", marginTop: "-4rem", position: "relative" }}>
            <div>
              <div style={{ display: "flex", gap: ".35rem", flexWrap: "wrap", marginBottom: ".5rem" }}>
                {cats.map((c) => (
                  <span key={c} className="pill" style={{ background: "rgba(255,95,31,.12)", border: "1px solid rgba(255,95,31,.25)", color: "var(--or)" }}>
                    {c}
                  </span>
                ))}
              </div>
              <h1 className="hd" style={{ fontSize: "clamp(2rem,5vw,3.25rem)", lineHeight: 1, display: "flex", alignItems: "center", gap: ".6rem", flexWrap: "wrap" }}>
                {club.name}
                {club.verified && <VerifiedBadge size="1rem" withLabel />}
              </h1>
              <p style={{ color: "var(--mut)", marginTop: ".5rem" }}>
                <i className="fas fa-location-dot" style={{ color: "var(--or)" }} /> {club.location}
                {club.website && (
                  <>
                    {"  ·  "}
                    <a href={club.website} target="_blank" rel="noopener noreferrer" style={{ color: "var(--or)", textDecoration: "none" }}>
                      <i className="fas fa-globe" /> Website
                    </a>
                  </>
                )}
              </p>
              <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap", marginTop: ".75rem", fontSize: ".9rem", color: "var(--mut)" }}>
                {club.events[0] && (
                  <span style={{ color: "var(--or)", fontWeight: 600 }}>
                    <i className="fas fa-calendar-day" /> Next meet {formatDate(club.events[0].startsAt)}
                  </span>
                )}
                <span>
                  <i className="fas fa-calendar-check" style={{ color: "var(--or)" }} /> {club.events.length} upcoming
                </span>
                <span>
                  <i className="fas fa-users" style={{ color: "var(--or)" }} /> {club._count.follows} follower{club._count.follows === 1 ? "" : "s"}
                </span>
              </div>
              <div style={{ marginTop: ".9rem" }}>
                <ShareBar url={absoluteUrl(`/clubs/${club.slug}`)} title={club.name} />
              </div>
            </div>
            <FollowButton kind="club" id={club.id} initialFollowing={following} initialFollowers={club._count.follows} loggedIn={!!session} />
          </div>

          <p style={{ color: "rgba(245,245,245,.82)", lineHeight: 1.8, marginTop: "1.5rem", maxWidth: 760, whiteSpace: "pre-wrap" }}>
            {club.description}
          </p>

          <YouTubeEmbed url={club.youtubeUrl} />

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: ".75rem", margin: "2.5rem 0 1.25rem" }}>
            <h2 className="hd" style={{ fontSize: "1.75rem" }}>
              Upcoming Events ({club.events.length})
            </h2>
            {club.events.length > 0 && <CalendarSubscribe path={`/api/calendar/club/${club.slug}`} label="Subscribe to calendar" />}
          </div>
          {club.events.length === 0 ? (
            <div className="card-surface" style={{ padding: "2.5rem", textAlign: "center", color: "var(--mut)" }}>
              This club hasn&apos;t published any events yet.
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(270px,1fr))", gap: "1.5rem" }}>
              {club.events.map((e) => (
                <EventCard
                  key={e.id}
                  event={{
                    id: e.id,
                    slug: e.slug,
                    title: e.title,
                    description: e.description,
                    type: e.type,
                    city: e.city,
                    startsAt: e.startsAt.toISOString(),
                    imageUrl: e.imageUrl,
                    attendees: e._count.registrations,
                    clubName: club.name,
                    amenities: e.amenities,
                    featured: e.featured,
                    saved: savedSet.has(e.id),
                  }}
                />
              ))}
            </div>
          )}

          <PhotoGallery
            title="Gallery"
            photos={galleryPhotos}
            clubId={club.id}
            canAdd={isOwner}
            currentUserId={session?.sub ?? null}
            isAdmin={session?.role === "ADMIN"}
            showUploader={false}
            emptyText={isOwner ? "Showcase your club — add photos below." : "No photos yet."}
            addPrompt="Add a photo to your gallery"
          />

          <ProfileFollowing name={club.name} clubs={follows.clubs} venues={follows.venues} isOwner={isOwner} />

          <ReviewSection
            target="club"
            targetId={club.id}
            reviews={reviews}
            average={avgRating}
            canReview={!!session && !isOwner}
            myRating={myRating}
            loggedIn={!!session}
            disabledReason={
              !session
                ? "Log in to leave a review."
                : isOwner
                  ? "You can't review your own club."
                  : null
            }
          />
        </div>
      </section>
    </>
  );
}
