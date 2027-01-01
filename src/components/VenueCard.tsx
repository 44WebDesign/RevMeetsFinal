import Link from "next/link";
import Image from "next/image";
import { AmenityIcons } from "./AmenityIcons";
import { formatDistance } from "./EventCard";
import { FallbackCover } from "./FallbackCover";
import { VerifiedBadge } from "./VerifiedBadge";

export type VenueCardData = {
  id: string;
  slug: string;
  name: string;
  description: string;
  city: string;
  address: string;
  imageUrl?: string | null;
  categories: string;
  followers: number;
  capacity?: number | null;
  amenities?: string;
  lat?: number;
  lng?: number;
  featured?: boolean;
  verified?: boolean;
  rating?: number | null;
  reviewCount?: number;
  /** Kilometres from the user's location, when a "near me" search is active. */
  distance?: number;
};

export function VenueCard({ venue }: { venue: VenueCardData }) {
  const cats = venue.categories
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 3);

  return (
    <Link
      href={`/venues/${venue.slug}`}
      className="card-surface"
      style={{
        overflow: "hidden",
        display: "flex",
        transition: "all .3s",
        textDecoration: "none",
        color: "inherit",
      }}
    >
      <div style={{ width: 130, flexShrink: 0, overflow: "hidden", position: "relative" }}>
        {venue.imageUrl ? (
          <Image
            src={venue.imageUrl}
            alt={venue.name}
            fill
            sizes="130px"
            style={{ objectFit: "cover", filter: "brightness(.8)" }}
          />
        ) : (
          <FallbackCover accent="#00BCD4" icon="fa-warehouse" />
        )}
        {venue.featured && (
          <span className="pill" style={{ position: "absolute", top: ".5rem", left: ".5rem", background: "rgba(8,8,8,.75)", color: "#FFD700", border: "1px solid rgba(255,215,0,.4)" }}>
            <i className="fas fa-star" /> Featured
          </span>
        )}
      </div>
      <div style={{ padding: "1.25rem", flex: 1 }}>
        <div style={{ display: "flex", gap: ".35rem", flexWrap: "wrap", marginBottom: ".5rem" }}>
          {cats.map((c) => (
            <span
              key={c}
              className="pill"
              style={{
                background: "rgba(0,188,212,.08)",
                border: "1px solid rgba(0,188,212,.2)",
                color: "#00BCD4",
              }}
            >
              {c}
            </span>
          ))}
        </div>
        <h3 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: ".3rem", lineHeight: 1.25, display: "flex", alignItems: "center", gap: ".4rem" }}>
          {venue.name}
          {venue.verified && <VerifiedBadge />}
        </h3>
        <div
          style={{
            fontSize: ".78rem",
            color: "var(--mut)",
            marginBottom: ".5rem",
            display: "flex",
            alignItems: "center",
            gap: ".6rem",
            flexWrap: "wrap",
          }}
        >
          <span><i className="fas fa-location-dot" /> {venue.city}</span>
          {venue.distance != null && (
            <span style={{ color: "#00BCD4", fontWeight: 600 }}>
              <i className="fas fa-location-crosshairs" /> {formatDistance(venue.distance)}
            </span>
          )}
          {venue.rating != null && (
            <span style={{ color: "#00BCD4", fontWeight: 600 }}>
              <i className="fas fa-star" /> {venue.rating.toFixed(1)}
              <span style={{ color: "var(--mut)", fontWeight: 400 }}> ({venue.reviewCount})</span>
            </span>
          )}
        </div>
        <p
          style={{
            fontSize: ".8rem",
            color: "var(--mut)",
            lineHeight: 1.6,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {venue.description}
        </p>
        <AmenityIcons amenities={venue.amenities} max={6} />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: ".75rem",
            fontSize: ".82rem",
          }}
        >
          <span>
            {venue.capacity ? (
              <>
                <span style={{ color: "#00BCD4" }}>
                  <i className="fas fa-users" />
                </span>{" "}
                up to {venue.capacity}
              </>
            ) : (
              <span style={{ color: "var(--mut)" }}>Flexible capacity</span>
            )}
          </span>
          <span style={{ color: "var(--mut)" }}>
            <i className="fas fa-heart" /> {venue.followers}
          </span>
        </div>
      </div>
    </Link>
  );
}
