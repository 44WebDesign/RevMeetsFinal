import { ClubCard } from "@/components/ClubCard";
import { EmptyState } from "@/components/EmptyState";
import { SearchIcon } from "@/components/Icons";
import { getClubs } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Car Clubs",
  description:
    "Find and follow active UK car clubs organising meets, shows and track days near you.",
  alternates: { canonical: "/clubs" },
};

export default async function ClubsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const clubs = await getClubs(q);

  return (
    <section className="section home-sec" style={{ background: "var(--bg)" }}>
      <div className="container">
        <div className="sec-label">Community</div>
        <div className="sec-title">CAR CLUBS</div>
        <p className="sec-sub" style={{ marginBottom: "1.5rem" }}>
          Find and follow active car clubs organising meets, shows and track days near you.
        </p>

        <form method="get" style={{ display: "flex", gap: ".5rem", maxWidth: 480, marginBottom: "2rem" }}>
          <input name="q" defaultValue={q} className="field-input" placeholder="Search clubs by name or area..." aria-label="Search clubs" />
          <button className="btn-or" style={{ padding: "0 1.25rem" }} aria-label="Search">
            <SearchIcon />
          </button>
        </form>

        {clubs.length === 0 ? (
          q ? (
            <EmptyState
              icon="fas fa-users"
              title={`No clubs found for “${q}”`}
              message="We couldn’t find a club matching your search. Try a different name or area — or start your own and bring your community together."
              primary={{ label: "List your club", href: "/register?role=ORGANISER", icon: "fas fa-plus" }}
              secondary={{ label: "Clear search", href: "/clubs" }}
            />
          ) : (
            <EmptyState
              icon="fas fa-users"
              title="No clubs listed yet"
              message="Be the first to list your car club on RevMeets and start organising meets, shows and track days."
              primary={{ label: "List your club", href: "/register?role=ORGANISER", icon: "fas fa-plus" }}
            />
          )
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(340px,1fr))", gap: "1.5rem" }}>
            {clubs.map((c) => (
              <ClubCard key={c.id} club={c} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
