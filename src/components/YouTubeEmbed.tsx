import { youtubeId } from "@/lib/youtube";

// Responsive, privacy-friendly (youtube-nocookie) video embed shown on member,
// club and venue profile pages. Renders nothing for a missing/invalid URL.
export function YouTubeEmbed({
  url,
  heading = "Video",
}: {
  url: string | null | undefined;
  heading?: string;
}) {
  const id = youtubeId(url);
  if (!id) return null;

  return (
    <div style={{ marginTop: "2.5rem" }}>
      <h2 className="hd" style={{ fontSize: "1.75rem", marginBottom: "1rem" }}>
        <i className="fas fa-circle-play" style={{ color: "var(--or)", marginRight: 8 }} />
        {heading}
      </h2>
      <div
        style={{
          width: "100%",
          maxWidth: 760,
          aspectRatio: "16 / 9",
          borderRadius: 10,
          overflow: "hidden",
          border: "1px solid var(--bdr)",
          background: "#000",
        }}
      >
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}`}
          title={heading}
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          style={{ width: "100%", height: "100%", border: 0, display: "block" }}
        />
      </div>
    </div>
  );
}
