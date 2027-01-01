"use client";

import { useMemo, useState } from "react";
import { VenueCard, type VenueCardData } from "./VenueCard";
import { EmptyState } from "./EmptyState";
import { distanceKm } from "@/lib/utils";

const RADII = [0, 5, 10, 25, 50, 100];

/**
 * Renders the venue grid with a prominent "Near me" control. Venues carry
 * lat/lng, so once the visitor shares their location we can sort by distance,
 * filter to a radius, and show each venue's distance on its card.
 */
export function VenueResults({ venues }: { venues: VenueCardData[] }) {
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [radius, setRadius] = useState(25);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function locate() {
    if (!("geolocation" in navigator)) {
      setError("Location isn't available in this browser.");
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      (err) => {
        setError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied. Allow it to search near you."
            : "Couldn't get your location. Try again.",
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  const list = useMemo(() => {
    if (!userLocation) return venues.map((v) => ({ ...v, distance: undefined }));
    let out = venues.map((v) => ({
      ...v,
      distance:
        v.lat != null && v.lng != null
          ? distanceKm(userLocation.lat, userLocation.lng, v.lat, v.lng)
          : undefined,
    }));
    if (radius > 0) out = out.filter((v) => v.distance != null && v.distance <= radius);
    out.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
    return out;
  }, [venues, userLocation, radius]);

  return (
    <>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: ".6rem",
          flexWrap: "wrap",
          padding: ".85rem 1rem",
          marginBottom: "1.5rem",
          borderRadius: 10,
          background: "rgba(0,188,212,.07)",
          border: "1px solid rgba(0,188,212,.22)",
        }}
      >
        <span style={{ fontWeight: 700, display: "inline-flex", alignItems: "center", gap: ".4rem" }}>
          <i className="fas fa-location-crosshairs" style={{ color: "#00BCD4" }} /> Find venues near you
        </span>
        <button
          type="button"
          onClick={userLocation ? () => setUserLocation(null) : locate}
          disabled={locating}
          className={userLocation ? "btn-ghost" : "btn-or"}
          style={{ display: "inline-flex", alignItems: "center", gap: ".45rem", whiteSpace: "nowrap" }}
        >
          <i className={`fas ${locating ? "fa-spinner fa-spin" : userLocation ? "fa-xmark" : "fa-location-crosshairs"}`} />
          {locating ? "Locating…" : userLocation ? "Clear location" : "Use my location"}
        </button>
        <label style={{ display: "inline-flex", alignItems: "center", gap: ".4rem", fontSize: ".85rem", color: "var(--mut)" }}>
          Distance
          <select
            className="field-select"
            style={{ width: "auto" }}
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            aria-label="Distance radius"
          >
            {RADII.map((r) => (
              <option key={r} value={r}>{r === 0 ? "Any distance" : `within ${r} km`}</option>
            ))}
          </select>
        </label>
        {error && <span style={{ fontSize: ".78rem", color: "#ff6b5e" }}>{error}</span>}
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon="fas fa-location-crosshairs"
          title={`No venues within ${radius} km`}
          message="Try a larger distance, or clear your location to see all venues."
          primary={{ label: "Widen to any distance", onClick: () => setRadius(0), icon: "fas fa-expand" }}
          secondary={{ label: "Clear location", onClick: () => setUserLocation(null) }}
        />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(340px,1fr))", gap: "1.5rem" }}>
          {list.map((v) => (
            <VenueCard key={v.id} venue={v} />
          ))}
        </div>
      )}
    </>
  );
}
