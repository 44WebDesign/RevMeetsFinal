"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ImageField } from "./ImageField";
import { AddressAutocomplete } from "./AddressAutocomplete";
import { CLUB_CATEGORIES } from "@/lib/enums";

export type ClubFormValues = {
  name: string;
  description: string;
  location: string;
  region: string;
  imageUrl: string;
  website: string;
  categories: string;
  youtubeUrl: string;
};

export function ClubForm({ initial }: { initial: ClubFormValues }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof ClubFormValues>(k: K, val: ClubFormValues[K]) {
    setV((p) => ({ ...p, [k]: val }));
  }

  // Categories are stored as a comma-separated string; edit them as a set of
  // toggle chips so there's no free-typing (avoids typos / inconsistent values).
  const selectedCats = new Set(
    v.categories.split(",").map((s) => s.trim()).filter(Boolean),
  );
  function toggleCat(cat: string) {
    const next = new Set(selectedCats);
    if (next.has(cat)) next.delete(cat);
    else next.add(cat);
    // Keep the canonical order from CLUB_CATEGORIES.
    set("categories", CLUB_CATEGORIES.filter((c) => next.has(c)).join(", "));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/clubs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: v.name,
        description: v.description,
        location: v.location,
        region: v.region || null,
        imageUrl: v.imageUrl || null,
        website: v.website || null,
        categories: v.categories || null,
        youtubeUrl: v.youtubeUrl || null,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      // Go to the public club page with a confirmation flag.
      router.push(`/clubs/${data.slug}?saved=1`);
      router.refresh();
      return;
    } else {
      setError(
        data.details
          ? Object.entries(data.details).map(([k, val]) => `${k}: ${(val as string[]).join(", ")}`).join(" · ")
          : data.error ?? "Could not save",
      );
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="card-surface" style={{ padding: "2rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div>
        <label className="field-label">Club name</label>
        <input className="field-input" value={v.name} onChange={(e) => set("name", e.target.value)} required />
      </div>
      <div>
        <label className="field-label">Description</label>
        <textarea className="field-textarea" rows={5} value={v.description} onChange={(e) => set("description", e.target.value)} required />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
        <div>
          <label className="field-label">Location</label>
          <AddressAutocomplete
            mode="city"
            value={v.location}
            onChange={(t) => set("location", t)}
            onSelect={(r) => {
              set("location", r.label || r.city);
              if (r.region) set("region", r.region);
            }}
            required
            placeholder="Start typing a town…"
          />
        </div>
        <div>
          <label className="field-label">Region (optional)</label>
          <input className="field-input" value={v.region} onChange={(e) => set("region", e.target.value)} placeholder="London" />
        </div>
      </div>
      <div>
        <label className="field-label">Categories</label>
        <p style={{ fontSize: ".72rem", color: "var(--mut)", margin: ".2rem 0 .6rem" }}>
          Pick what your club is about.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: ".5rem" }}>
          {CLUB_CATEGORIES.map((cat) => {
            const on = selectedCats.has(cat);
            return (
              <button
                type="button"
                key={cat}
                onClick={() => toggleCat(cat)}
                aria-pressed={on}
                style={{
                  background: on ? "rgba(255,95,31,.12)" : "var(--bg)",
                  border: `1px solid ${on ? "var(--or)" : "var(--bdr2)"}`,
                  color: on ? "var(--or)" : "var(--mut)",
                  borderRadius: 100,
                  padding: ".35rem .85rem",
                  fontSize: ".8rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all .15s",
                }}
              >
                {on ? "✓ " : ""}{cat}
              </button>
            );
          })}
        </div>
      </div>
      <ImageField label="Logo / cover image (optional)" value={v.imageUrl} onChange={(url) => set("imageUrl", url)} />
      <div>
        <label className="field-label">Website (optional)</label>
        <input className="field-input" value={v.website} onChange={(e) => set("website", e.target.value)} placeholder="https://…" />
      </div>
      <div>
        <label className="field-label">YouTube video (optional)</label>
        <input className="field-input" value={v.youtubeUrl} onChange={(e) => set("youtubeUrl", e.target.value)} placeholder="https://youtube.com/watch?v=…" />
        <p style={{ fontSize: ".72rem", color: "var(--mut)", marginTop: ".35rem" }}>
          Paste a YouTube link to feature a video on your public club page.
        </p>
      </div>

      {error && (
        <div style={{ background: "rgba(244,67,54,.1)", border: "1px solid rgba(244,67,54,.3)", color: "#ff6b5e", padding: ".75rem 1rem", borderRadius: 6, fontSize: ".85rem" }}>
          {error}
        </div>
      )}

      <button type="submit" className="btn-or-lg" disabled={busy} style={{ alignSelf: "flex-start" }}>
        {busy ? "Saving…" : "Save Club Profile"}
      </button>
    </form>
  );
}
