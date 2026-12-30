// Parse a YouTube URL (watch, youtu.be, shorts, embed, live) into its 11-char
// video id. Returns null for anything that isn't a recognisable YouTube link,
// so callers can validate input and skip rendering a broken embed. Pure +
// framework-free so it's easy to unit-test.

const ID_RE = /^[A-Za-z0-9_-]{11}$/;

function clean(id: string | null | undefined): string | null {
  return id && ID_RE.test(id) ? id : null;
}

export function youtubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  // Bare id pasted on its own.
  if (ID_RE.test(trimmed)) return trimmed;
  let u: URL;
  try {
    u = new URL(trimmed);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, "").toLowerCase();
  if (host === "youtu.be") return clean(u.pathname.split("/")[1]);
  if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
    if (u.pathname === "/watch") return clean(u.searchParams.get("v"));
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length === 2 && ["embed", "shorts", "live", "v"].includes(parts[0])) {
      return clean(parts[1]);
    }
  }
  return null;
}

// True for an empty/missing value (allowed) or a valid YouTube link.
export function isValidYoutube(url: string | null | undefined): boolean {
  if (!url || !url.trim()) return true;
  return youtubeId(url) !== null;
}
