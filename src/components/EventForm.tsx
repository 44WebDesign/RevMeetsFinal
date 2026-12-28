"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LocationPicker } from "./LocationPicker";
import { AddressAutocomplete } from "./AddressAutocomplete";
import { ImageField } from "./ImageField";
import { AmenityPicker } from "./AmenityPicker";
import { amenityKeys, serializeAmenities } from "@/lib/amenities";
import { EVENT_TYPES, EVENT_TYPE_LABELS } from "@/lib/enums";

type VenueOption = {
  id: string;
  name: string;
  city: string;
  address?: string;
  amenities?: string;
  lat?: number;
  lng?: number;
};

export type EventFormValues = {
  title: string;
  type: string;
  description: string;
  startsAt: string; // datetime-local string
  endsAt: string;
  city: string;
  region: string;
  address: string;
  priceInfo: string;
  capacity: string;
  imageUrl: string;
  lat: number;
  lng: number;
  status: string;
  venueId: string;
  amenities: string;
};

const EMPTY: EventFormValues = {
  title: "",
  type: "CAR_SHOW",
  description: "",
  startsAt: "",
  endsAt: "",
  city: "",
  region: "",
  address: "",
  priceInfo: "",
  capacity: "",
  imageUrl: "",
  lat: 52.4862,
  lng: -1.8904,
  status: "PUBLISHED",
  venueId: "",
  amenities: "",
};

export function EventForm({
  mode,
  eventId,
  initial,
  promote,
}: {
  mode: "create" | "edit";
  eventId?: string;
  initial?: Partial<EventFormValues>;
  promote?: { enabled: boolean; priceLabel: string; days: number };
}) {
  const router = useRouter();
  const [v, setV] = useState<EventFormValues>({ ...EMPTY, ...initial });
  const [venues, setVenues] = useState<VenueOption[]>([]);
  const [recurrence, setRecurrence] = useState("NONE");
  const [occurrences, setOccurrences] = useState(4);
  const [featureNow, setFeatureNow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/venues")
      .then((r) => r.json())
      .then((d) => setVenues(d.venues ?? []))
      .catch(() => {});
  }, []);

  function set<K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) {
    setV((prev) => ({ ...prev, [key]: value }));
  }

  // Selecting a venue populates the event's address/city/location + amenities
  // from the venue (all still editable below). Clearing it just unlinks the
  // venue and leaves the fields for the organiser to edit.
  function selectVenue(venue: VenueOption | null) {
    if (!venue) {
      set("venueId", "");
      return;
    }
    setV((prev) => ({
      ...prev,
      venueId: venue.id,
      amenities: venue.amenities ?? prev.amenities,
      ...(venue.address ? { address: venue.address } : {}),
      ...(venue.city ? { city: venue.city } : {}),
      ...(venue.lat != null && venue.lng != null ? { lat: venue.lat, lng: venue.lng } : {}),
    }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const payload = {
      title: v.title,
      type: v.type,
      description: v.description,
      startsAt: v.startsAt ? new Date(v.startsAt).toISOString() : "",
      endsAt: v.endsAt ? new Date(v.endsAt).toISOString() : null,
      city: v.city,
      region: v.region || null,
      address: v.address || null,
      priceInfo: v.priceInfo || null,
      capacity: v.capacity ? Number(v.capacity) : null,
      imageUrl: v.imageUrl || null,
      lat: v.lat,
      lng: v.lng,
      status: v.status,
      venueId: v.venueId || null,
      amenities: v.amenities || "",
      ...(mode === "create" && recurrence !== "NONE"
        ? { recurrence, occurrences }
        : {}),
    };

    const res = await fetch(mode === "create" ? "/api/events" : `/api/events/${eventId}`, {
      method: mode === "create" ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      // If they chose to feature the event now, send them straight to checkout.
      if (mode === "create" && featureNow && promote?.enabled && data.id) {
        try {
          const pr = await fetch(`/api/events/${data.id}/promote`, { method: "POST" });
          const pd = await pr.json().catch(() => ({}));
          if (pr.ok && pd.url) {
            window.location.href = pd.url;
            return;
          }
        } catch {
          /* fall through — the event was still created */
        }
      }
      // Flag the redirect so the event page shows a confirmation banner.
      router.push(`/events/${data.slug}?${mode === "create" ? "created" : "updated"}=1`);
      router.refresh();
    } else {
      setError(
        data.details
          ? Object.entries(data.details).map(([k, val]) => `${k}: ${(val as string[]).join(", ")}`).join(" · ")
          : data.error ?? "Could not save event",
      );
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Delete this event? This cannot be undone.")) return;
    setBusy(true);
    const res = await fetch(`/api/events/${eventId}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/dashboard");
      router.refresh();
    } else {
      setError("Could not delete event");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card-surface" style={{ padding: "2rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <SectionHeading icon="fa-circle-info" title="Basics" first />
      <Row>
        <Field label="Event title" full>
          <input className="field-input" value={v.title} onChange={(e) => set("title", e.target.value)} required placeholder="e.g. Midlands Tuner Festival" />
        </Field>
      </Row>

      <Row>
        <Field label="Event type">
          <select className="field-select" value={v.type} onChange={(e) => set("type", e.target.value)}>
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>{EVENT_TYPE_LABELS[t]}</option>
            ))}
          </select>
        </Field>
        <Field label="Status">
          <select className="field-select" value={v.status} onChange={(e) => set("status", e.target.value)}>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft (hidden)</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </Field>
      </Row>

      <Field label="Description" full>
        <textarea className="field-textarea" rows={5} value={v.description} onChange={(e) => set("description", e.target.value)} required placeholder="Tell attendees what to expect…" />
      </Field>

      <SectionHeading icon="fa-location-dot" title="When & where" />
      <Row>
        <Field label="Starts at">
          <input type="datetime-local" className="field-input" value={v.startsAt} onChange={(e) => set("startsAt", e.target.value)} required />
        </Field>
        <Field label="Ends at (optional)">
          <input type="datetime-local" className="field-input" value={v.endsAt} onChange={(e) => set("endsAt", e.target.value)} />
        </Field>
      </Row>

      <Row>
        <Field label="City / town">
          <AddressAutocomplete
            mode="city"
            value={v.city}
            onChange={(t) => set("city", t)}
            onSelect={(r) => {
              set("city", r.city);
              if (r.region) set("region", r.region);
              if (r.lat != null && r.lng != null) {
                set("lat", r.lat);
                set("lng", r.lng);
              }
            }}
            required
            placeholder="Birmingham"
          />
        </Field>
        <Field label="Region (optional)">
          <input className="field-input" value={v.region} onChange={(e) => set("region", e.target.value)} placeholder="West Midlands" />
        </Field>
      </Row>

      <Field label="Address / meeting point (optional)" full>
        <AddressAutocomplete
          mode="address"
          value={v.address}
          onChange={(t) => set("address", t)}
          onSelect={(r) => {
            set("address", r.label);
            // A specific address refines the pin (and fills city/region if blank).
            if (r.city && !v.city) set("city", r.city);
            if (r.region && !v.region) set("region", r.region);
            if (r.lat != null && r.lng != null) {
              set("lat", r.lat);
              set("lng", r.lng);
            }
          }}
          placeholder="Full address or landmark"
        />
      </Field>

      <div>
        <label className="field-label">Venue (optional)</label>
        <VenueCombobox venues={venues} value={v.venueId} onSelect={selectVenue} />
        <p style={{ fontSize: ".72rem", color: "var(--mut)", marginTop: ".35rem" }}>
          Picking a venue links it on the event page and fills in its address, location and amenities — adjust any of them below. Leave blank for a custom location.
        </p>
      </div>

      <SectionHeading icon="fa-list-check" title="Amenities" />
      <div>
        <label className="field-label">Amenities at this event</label>
        <AmenityPicker
          value={amenityKeys(v.amenities)}
          onChange={(keys) => set("amenities", serializeAmenities(keys))}
        />
      </div>

      <SectionHeading icon="fa-ticket" title="Tickets & media" />
      <Row>
        <Field label="Entry / price info (optional)">
          <input className="field-input" value={v.priceInfo} onChange={(e) => set("priceInfo", e.target.value)} placeholder="Free / £10 on the gate" />
        </Field>
        <Field label="Capacity (optional)">
          <input type="number" min={1} className="field-input" value={v.capacity} onChange={(e) => set("capacity", e.target.value)} placeholder="Unlimited" />
        </Field>
      </Row>

      <ImageField label="Cover image (optional)" value={v.imageUrl} onChange={(url) => set("imageUrl", url)} />

      <SectionHeading icon="fa-map-location-dot" title="Pin the exact location" />
      <div>
        <label className="field-label">Drag the pin to set where it is</label>
        <LocationPicker lat={v.lat} lng={v.lng} onChange={(lat, lng) => setV((p) => ({ ...p, lat, lng }))} />
        <div style={{ display: "flex", gap: ".75rem", marginTop: ".5rem" }}>
          <Field label="Latitude">
            <input type="number" step="any" className="field-input" value={v.lat} onChange={(e) => set("lat", Number(e.target.value))} />
          </Field>
          <Field label="Longitude">
            <input type="number" step="any" className="field-input" value={v.lng} onChange={(e) => set("lng", Number(e.target.value))} />
          </Field>
        </div>
      </div>

      {/* Recurring (create only) */}
      {mode === "create" && (
        <div className="card-surface" style={{ padding: "1rem 1.25rem", background: "var(--bg)" }}>
          <label className="field-label" style={{ marginBottom: ".5rem" }}>
            <i className="fas fa-repeat" /> Repeat this event
          </label>
          <div style={{ display: "flex", gap: ".75rem", alignItems: "flex-end", flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 180px" }}>
              <select className="field-select" value={recurrence} onChange={(e) => setRecurrence(e.target.value)}>
                <option value="NONE">One-off (doesn&apos;t repeat)</option>
                <option value="WEEKLY">Weekly</option>
                <option value="FORTNIGHTLY">Every 2 weeks</option>
                <option value="MONTHLY">Monthly</option>
              </select>
            </div>
            {recurrence !== "NONE" && (
              <div style={{ flex: "1 1 120px" }}>
                <label className="field-label">Number of dates</label>
                <input type="number" min={2} max={26} className="field-input" value={occurrences} onChange={(e) => setOccurrences(Number(e.target.value))} />
              </div>
            )}
          </div>
          {recurrence !== "NONE" && (
            <p style={{ fontSize: ".72rem", color: "var(--mut)", marginTop: ".5rem" }}>
              Creates {occurrences} separate events, each with its own page and registrations, starting from the date above.
            </p>
          )}
        </div>
      )}

      {/* Feature now (paid) — create only */}
      {mode === "create" && promote?.enabled && (
        <label
          className="card-surface"
          style={{ padding: "1rem 1.25rem", background: "var(--bg)", display: "flex", alignItems: "flex-start", gap: ".6rem", cursor: "pointer" }}
        >
          <input type="checkbox" checked={featureNow} onChange={(e) => setFeatureNow(e.target.checked)} style={{ marginTop: ".2rem", width: 18, height: 18, accentColor: "var(--or)" }} />
          <span>
            <span style={{ fontWeight: 600, fontSize: ".9rem" }}>
              <i className="fas fa-star" style={{ color: "#FFD700" }} /> Feature this event — {promote.priceLabel} / {promote.days} days
            </span>
            <span style={{ display: "block", fontSize: ".75rem", color: "var(--mut)" }}>
              Promote it to the top of listings with a Featured badge. You&apos;ll be taken to
              secure payment right after the event is created.
              {recurrence !== "NONE" && " (Applies to the first date in the series.)"}
            </span>
          </span>
        </label>
      )}

      {error && (
        <div style={{ background: "rgba(244,67,54,.1)", border: "1px solid rgba(244,67,54,.3)", color: "#ff6b5e", padding: ".75rem 1rem", borderRadius: 6, fontSize: ".85rem" }}>
          {error}
        </div>
      )}

      <div style={{ display: "flex", gap: ".75rem", justifyContent: "space-between", flexWrap: "wrap" }}>
        <button type="submit" className="btn-or-lg" disabled={busy}>
          {busy
            ? "Saving…"
            : mode === "create"
              ? featureNow && promote?.enabled
                ? "Publish & Continue to Payment"
                : "Publish Event"
              : "Save Changes"}
        </button>
        {mode === "edit" && (
          <button type="button" onClick={remove} className="btn-ghost-lg" disabled={busy} style={{ borderColor: "rgba(244,67,54,.4)", color: "#ff6b5e" }}>
            <i className="fas fa-trash" /> Delete
          </button>
        )}
      </div>
    </form>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }} className="form-row">
      {children}
      <style jsx>{`
        @media (max-width: 560px) {
          .form-row {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}

function SectionHeading({ icon, title, first }: { icon: string; title: string; first?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: ".55rem",
        marginTop: first ? 0 : ".75rem",
        paddingTop: first ? 0 : "1.25rem",
        borderTop: first ? "none" : "1px solid var(--bdr2)",
      }}
    >
      <i className={`fas ${icon}`} style={{ color: "var(--or)", fontSize: ".95rem" }} />
      <span style={{ fontFamily: "var(--font-bebas)", letterSpacing: ".04em", fontSize: "1.15rem", textTransform: "uppercase" }}>
        {title}
      </span>
    </div>
  );
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div style={full ? { gridColumn: "1 / -1", flex: 1 } : { flex: 1 }}>
      <label className="field-label">{label}</label>
      {children}
    </div>
  );
}

// Searchable venue picker — type to filter instead of scrolling a long list.
// Shows the chosen venue as a chip with a "Change" action.
function VenueCombobox({
  venues,
  value,
  onSelect,
}: {
  venues: VenueOption[];
  value: string;
  onSelect: (v: VenueOption | null) => void;
}) {
  const selected = venues.find((x) => x.id === value) || null;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  if (selected) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: ".6rem",
          padding: ".55rem .8rem",
          border: "1px solid var(--bdr2)",
          borderRadius: 6,
          background: "var(--bg)",
        }}
      >
        <span style={{ fontSize: ".9rem", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          <i className="fas fa-warehouse" style={{ color: "#00BCD4", marginRight: ".5rem" }} />
          <strong>{selected.name}</strong> <span style={{ color: "var(--mut)" }}>· {selected.city}</span>
        </span>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            onSelect(null);
            setQuery("");
          }}
          style={{ fontSize: ".72rem", padding: ".3rem .7rem", flex: "none" }}
        >
          Change
        </button>
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const filtered = (q ? venues.filter((vn) => `${vn.name} ${vn.city}`.toLowerCase().includes(q)) : venues).slice(0, 12);

  return (
    <div style={{ position: "relative" }}>
      <input
        className="field-input"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={venues.length ? "Search your venues…" : "No venues yet — add one from your dashboard"}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
      />
      {open && venues.length > 0 && (
        <ul
          role="listbox"
          style={{
            position: "absolute",
            top: "calc(100% + 2px)",
            left: 0,
            right: 0,
            zIndex: 2000,
            margin: 0,
            padding: 0,
            listStyle: "none",
            background: "#161616",
            border: "1px solid var(--bdr2)",
            borderRadius: 8,
            boxShadow: "0 12px 30px rgba(0,0,0,.55)",
            maxHeight: 280,
            overflowY: "auto",
          }}
        >
          {filtered.length === 0 ? (
            <li style={{ padding: ".55rem .7rem", color: "var(--mut)", fontSize: ".85rem" }}>No venues match &ldquo;{query}&rdquo;</li>
          ) : (
            filtered.map((vn, i) => (
              <li
                key={vn.id}
                role="option"
                aria-selected={false}
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelect(vn);
                  setQuery("");
                  setOpen(false);
                }}
                style={{
                  padding: ".5rem .7rem",
                  cursor: "pointer",
                  borderTop: i ? "1px solid var(--bdr)" : "none",
                  fontSize: ".88rem",
                }}
              >
                <strong>{vn.name}</strong> <span style={{ color: "var(--mut)" }}>· {vn.city}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
