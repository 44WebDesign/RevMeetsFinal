import { Suspense } from "react";
import { VenueCard } from "@/components/VenueCard";
import { VenueAmenityFilter } from "@/components/VenueAmenityFilter";
import { EmptyState } from "@/components/EmptyState";
import { getVenues } from "@/lib/queries";
import { parseAmenityParam } from "@/lib/amenities";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Venues",
  description:
    "Discover venues across the UK offering themselves up for car meets, shows and track days.",
  alternates: { canonical: "/venues" },
};

export default async function VenuesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; amenities?: string }>;
}) {
  const { q, amenities } = await searchParams;
  const venues = await getVenues(q, parseAmenityParam(amenities));

  return (
    <section className="section home-sec" style={{ background: "var(--bg)" }}>
      <div className="container">
        <div className="sec-label">Locations</div>
        <div className="sec-title">VENUES</div>
        <p className="sec-sub" style={{ marginBottom: "1.5rem" }}>
          Spaces offering themselves up for car meets, shows and track days. Perfect if you&apos;re an organiser hunting for a location.
        </p>

        <form method="get" style={{ display: "flex", gap: ".5rem", maxWidth: 480, marginBottom: "1.25rem" }}>
          <input name="q" defaultValue={q} className="field-input" placeholder="Search venues by name or city..." aria-label="Search venues" />
          {amenities && <input type="hidden" name="amenities" value={amenities} />}
          <button className="btn-or" style={{ padding: "0 1.25rem" }} aria-label="Search">
            <i className="fas fa-search" />
          </button>
        </form>

        <Suspense fallback={null}>
          <VenueAmenityFilter />
        </Suspense>

        {venues.length === 0 ? (
          q || amenities ? (
            <EmptyState
              icon="fas fa-location-dot"
              title={q ? `No venues found for “${q}”` : "No venues match those filters"}
              message="Nothing matched your search. Try widening it — or know a great spot for a meet? Suggest a venue and help organisers find it."
              primary={{ label: "Suggest a venue", href: "/register?role=VENUE", icon: "fas fa-plus" }}
              secondary={{ label: "Clear filters", href: "/venues" }}
            />
          ) : (
            <EmptyState
              icon="fas fa-location-dot"
              title="No venues listed yet"
              message="Know a great spot for a car meet? Be the first to list a venue on RevMeets and put it on the map for organisers."
              primary={{ label: "Suggest a venue", href: "/register?role=VENUE", icon: "fas fa-plus" }}
            />
          )
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(340px,1fr))", gap: "1.5rem" }}>
            {venues.map((v) => (
              <VenueCard key={v.id} venue={v} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
