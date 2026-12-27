import Link from "next/link";

type Item = { name: string; slug: string; imageUrl: string | null };

// Shows the clubs & venues a club/venue profile follows. Rendered on the public
// club/venue pages. When the owner is viewing their own empty profile, a gentle
// hint nudges them to follow others; for everyone else an empty list renders
// nothing.
export function ProfileFollowing({
  name,
  clubs,
  venues,
  isOwner,
}: {
  name: string;
  clubs: Item[];
  venues: Item[];
  isOwner: boolean;
}) {
  const items = [
    ...clubs.map((c) => ({ ...c, kind: "Club" as const, href: `/clubs/${c.slug}`, color: "#FF5F1F" })),
    ...venues.map((v) => ({ ...v, kind: "Venue" as const, href: `/venues/${v.slug}`, color: "#00BCD4" })),
  ];

  if (items.length === 0) {
    if (!isOwner) return null;
    return (
      <section style={{ marginTop: "2.5rem" }}>
        <h2 className="hd" style={{ fontSize: "1.75rem", marginBottom: ".75rem" }}>Following</h2>
        <div className="card-surface" style={{ padding: "1.5rem", color: "var(--mut)", fontSize: ".9rem" }}>
          You&apos;re not following any clubs or venues yet. Open another club or venue and tap{" "}
          <strong style={{ color: "var(--txt)" }}>Follow</strong> — they&apos;ll show up here on your profile.
        </div>
      </section>
    );
  }

  return (
    <section style={{ marginTop: "2.5rem" }}>
      <h2 className="hd" style={{ fontSize: "1.75rem", marginBottom: "1rem" }}>
        Clubs &amp; venues {name} follows ({items.length})
      </h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))", gap: "1rem" }}>
        {items.map((it) => (
          <Link
            key={`${it.kind}-${it.slug}`}
            href={it.href}
            className="card-surface"
            style={{ display: "flex", alignItems: "center", gap: ".75rem", padding: ".75rem", textDecoration: "none", color: "inherit" }}
          >
            <span
              aria-hidden
              style={{
                width: 44,
                height: 44,
                borderRadius: 8,
                flex: "none",
                background: it.imageUrl ? `center/cover url('${it.imageUrl}')` : "var(--bg)",
                border: "1px solid var(--bdr2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: it.color,
              }}
            >
              {!it.imageUrl && <i className={`fas ${it.kind === "Club" ? "fa-flag-checkered" : "fa-warehouse"}`} />}
            </span>
            <span style={{ minWidth: 0 }}>
              <span style={{ display: "block", fontWeight: 700, fontSize: ".9rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {it.name}
              </span>
              <span style={{ fontSize: ".72rem", color: it.color, fontWeight: 700, letterSpacing: ".04em", textTransform: "uppercase" }}>
                {it.kind}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
