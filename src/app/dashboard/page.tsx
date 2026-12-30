import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { EventCard } from "@/components/EventCard";
import { ProfileCompletion } from "@/components/ProfileCompletion";
import { computeProfileCompletion } from "@/lib/profileCompletion";
import { ROLE_LABELS, eventTypeLabel } from "@/lib/enums";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");

  const isHost = user.role === "ORGANISER" || user.role === "ADMIN";
  const isVenue = user.role === "VENUE";

  // Profile-completion checklist, tailored to the account type.
  let completion;
  if (user.club) {
    const hasGalleryPhoto = (await prisma.photo.count({ where: { clubId: user.club.id } })) > 0;
    completion = computeProfileCompletion({
      kind: "club",
      slug: user.club.slug,
      name: user.club.name,
      description: user.club.description,
      location: user.club.location,
      categories: user.club.categories,
      imageUrl: user.club.imageUrl,
      hasGalleryPhoto,
    });
  } else if (user.venue) {
    const hasGalleryPhoto = (await prisma.photo.count({ where: { venueId: user.venue.id } })) > 0;
    completion = computeProfileCompletion({
      kind: "venue",
      slug: user.venue.slug,
      name: user.venue.name,
      description: user.venue.description,
      address: user.venue.address,
      amenities: user.venue.amenities,
      imageUrl: user.venue.imageUrl,
      hasGalleryPhoto,
    });
  } else {
    const hasBuildPhoto =
      (await prisma.photo.count({
        where: { uploaderId: user.id, eventId: null, clubId: null, venueId: null },
      })) > 0;
    completion = computeProfileCompletion({
      kind: "enthusiast",
      id: user.id,
      name: user.name,
      bio: user.bio,
      carMake: user.carMake,
      carModel: user.carModel,
      homeLat: user.homeLat,
      homeLng: user.homeLng,
      hasBuildPhoto,
    });
  }

  return (
    <section className="section home-sec" style={{ background: "var(--bg)" }}>
      <div className="container">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1rem", marginBottom: "2rem" }}>
          <div>
            <div className="sec-label">{ROLE_LABELS[user.role as keyof typeof ROLE_LABELS] ?? user.role}</div>
            <div className="sec-title" style={{ fontSize: "clamp(2rem,4vw,3rem)" }}>
              HI, {user.name.split(" ")[0].toUpperCase()}
            </div>
          </div>
          {(isHost || isVenue) && (
            <Link href="/dashboard/events/new" className="btn-or-lg">
              <i className="fas fa-plus" /> Create Event
            </Link>
          )}
        </div>

        <ProfileCompletion completion={completion} />

        {/* Quick links */}
        <div style={{ display: "flex", gap: ".75rem", flexWrap: "wrap", marginBottom: "2.5rem" }}>
          <Link href="/account" className="btn-ghost">
            <i className="fas fa-gear" /> Account Settings
          </Link>
          {(isHost || isVenue) && (
            <Link href="/dashboard/analytics" className="btn-ghost">
              <i className="fas fa-chart-line" /> Analytics
            </Link>
          )}
          {(isHost || isVenue) && (
            <Link href="/dashboard/promotions" className="btn-ghost">
              <i className="fas fa-star" /> Promotions
            </Link>
          )}
          {user.club && (
            <Link href="/dashboard/club" className="btn-ghost">
              <i className="fas fa-users-gear" /> Edit Club Profile
            </Link>
          )}
          {user.venue && (
            <Link href="/dashboard/venue" className="btn-ghost">
              <i className="fas fa-warehouse" /> Edit Venue Profile
            </Link>
          )}
          {user.club && (
            <Link href={`/clubs/${user.club.slug}`} className="btn-or">
              <i className="fas fa-eye" /> View My Public Page
            </Link>
          )}
          {user.venue && (
            <Link href={`/venues/${user.venue.slug}`} className="btn-or">
              <i className="fas fa-eye" /> View My Public Page
            </Link>
          )}
          {!user.club && !user.venue && (
            <Link href={`/members/${user.id}`} className="btn-or">
              <i className="fas fa-eye" /> View My Public Page
            </Link>
          )}
        </div>

        {isHost || isVenue ? (
          <HostDashboard userId={user.id} />
        ) : (
          <EnthusiastDashboard userId={user.id} />
        )}
      </div>
    </section>
  );
}

async function HostDashboard({ userId }: { userId: string }) {
  const events = await prisma.event.findMany({
    where: { organiserId: userId },
    orderBy: { startsAt: "asc" },
    include: { _count: { select: { registrations: true } }, club: { select: { name: true } } },
  });

  const totalAttendees = events.reduce((s, e) => s + e._count.registrations, 0);

  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: "1rem", marginBottom: "2.5rem" }}>
        <StatCard label="Events" value={events.length} icon="fa-calendar" />
        <StatCard label="Total registrations" value={totalAttendees} icon="fa-users" />
        <StatCard label="Published" value={events.filter((e) => e.status === "PUBLISHED").length} icon="fa-bullhorn" />
        <StatCard label="Drafts" value={events.filter((e) => e.status === "DRAFT").length} icon="fa-pen" />
      </div>

      <h2 className="hd" style={{ fontSize: "1.75rem", marginBottom: "1.25rem" }}>Your Events</h2>
      {events.length === 0 ? (
        <div className="card-surface" style={{ padding: "3rem", textAlign: "center", color: "var(--mut)" }}>
          <p style={{ marginBottom: "1rem" }}>You haven&apos;t created any events yet.</p>
          <Link href="/dashboard/events/new" className="btn-or-lg">Create your first event</Link>
        </div>
      ) : (
        <div className="card-surface" style={{ overflow: "hidden" }}>
          {events.map((e, i) => (
            <div
              key={e.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                padding: "1rem 1.25rem",
                borderTop: i === 0 ? "none" : "1px solid var(--bdr)",
                flexWrap: "wrap",
              }}
            >
              <div>
                <div style={{ fontWeight: 700 }}>
                  {e.title}
                  {e.status !== "PUBLISHED" && (
                    <span className="pill" style={{ marginLeft: ".5rem", background: e.status === "DRAFT" ? "var(--bdr2)" : "rgba(244,67,54,.2)", color: e.status === "DRAFT" ? "var(--mut)" : "#ff6b5e" }}>
                      {e.status}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: ".8rem", color: "var(--mut)", marginTop: ".25rem" }}>
                  {eventTypeLabel(e.type)} · {formatDate(e.startsAt)} · {e.city} · {e._count.registrations} going
                </div>
              </div>
              <div style={{ display: "flex", gap: ".5rem" }}>
                <Link href={`/events/${e.slug}`} className="btn-ghost">View</Link>
                <Link href={`/dashboard/events/${e.id}/edit`} className="btn-or">Manage</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

async function EnthusiastDashboard({ userId }: { userId: string }) {
  const [registrations, clubFollows, venueFollows, saved] = await Promise.all([
    prisma.registration.findMany({
      where: { userId },
      include: {
        event: { include: { _count: { select: { registrations: true } }, club: { select: { name: true } } } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.clubFollow.findMany({ where: { userId }, include: { club: true } }),
    prisma.venueFollow.findMany({ where: { userId }, include: { venue: true } }),
    prisma.savedEvent.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        event: { include: { _count: { select: { registrations: true } }, club: { select: { name: true } } } },
      },
    }),
  ]);
  const savedEvents = saved.map((s) => s.event);

  const upcoming = registrations
    .filter((r) => r.event.startsAt >= new Date(Date.now() - 86400000))
    .map((r) => r.event);
  const savedIds = new Set(saved.map((s) => s.eventId));

  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: "1rem", marginBottom: "2.5rem" }}>
        <StatCard label="Registered events" value={registrations.length} icon="fa-ticket" />
        <StatCard label="Saved events" value={savedEvents.length} icon="fa-bookmark" />
        <StatCard label="Clubs followed" value={clubFollows.length} icon="fa-users-gear" />
        <StatCard label="Venues followed" value={venueFollows.length} icon="fa-warehouse" />
      </div>

      <h2 className="hd" style={{ fontSize: "1.75rem", marginBottom: "1.25rem" }}>Events You&apos;re Attending</h2>
      {upcoming.length === 0 ? (
        <div className="card-surface" style={{ padding: "3rem", textAlign: "center", color: "var(--mut)" }}>
          <p style={{ marginBottom: "1rem" }}>You haven&apos;t registered for any events yet.</p>
          <Link href="/events" className="btn-or-lg">Browse events</Link>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(270px,1fr))", gap: "1.5rem" }}>
          {upcoming.map((e) => (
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
                clubName: e.club?.name ?? null,
                amenities: e.amenities,
                featured: e.featured,
                saved: savedIds.has(e.id),
              }}
            />
          ))}
        </div>
      )}

      {savedEvents.length > 0 && (
        <>
          <h2 className="hd" style={{ fontSize: "1.75rem", margin: "2.5rem 0 1.25rem" }}>
            <i className="fas fa-bookmark" style={{ color: "var(--or)", marginRight: 8 }} />Saved for Later
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(270px,1fr))", gap: "1.5rem" }}>
            {savedEvents.map((e) => (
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
                  clubName: e.club?.name ?? null,
                  amenities: e.amenities,
                  featured: e.featured,
                  saved: true,
                }}
              />
            ))}
          </div>
        </>
      )}

      {(clubFollows.length > 0 || venueFollows.length > 0) && (
        <>
          <h2 className="hd" style={{ fontSize: "1.75rem", margin: "2.5rem 0 1.25rem" }}>Following</h2>
          <div style={{ display: "flex", gap: ".75rem", flexWrap: "wrap" }}>
            {clubFollows.map((f) => (
              <Link key={f.id} href={`/clubs/${f.club.slug}`} className="tag">
                <i className="fas fa-users-gear" style={{ color: "var(--or)", marginRight: 5 }} /> {f.club.name}
              </Link>
            ))}
            {venueFollows.map((f) => (
              <Link key={f.id} href={`/venues/${f.venue.slug}`} className="tag">
                <i className="fas fa-warehouse" style={{ color: "#00BCD4", marginRight: 5 }} /> {f.venue.name}
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number; icon: string }) {
  return (
    <div className="card-surface" style={{ padding: "1.25rem" }}>
      <div style={{ color: "var(--or)", fontSize: "1.1rem", marginBottom: ".4rem" }}>
        <i className={`fas ${icon}`} />
      </div>
      <div className="hd" style={{ fontSize: "2rem", lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: ".78rem", color: "var(--mut)" }}>{label}</div>
    </div>
  );
}
