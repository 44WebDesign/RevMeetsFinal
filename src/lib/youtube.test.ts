import { describe, it, expect } from "vitest";
import { youtubeId, isValidYoutube } from "./youtube";

describe("youtubeId", () => {
  it("parses standard watch URLs", () => {
    expect(youtubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://youtube.com/watch?v=dQw4w9WgXcQ&t=30s")).toBe("dQw4w9WgXcQ");
  });

  it("parses short, embed, shorts and live URLs", () => {
    expect(youtubeId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://www.youtube.com/embed/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://www.youtube.com/live/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });

  it("accepts a bare 11-char id", () => {
    expect(youtubeId("dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });

  it("returns null for non-YouTube or malformed input", () => {
    expect(youtubeId("https://vimeo.com/12345")).toBeNull();
    expect(youtubeId("https://www.youtube.com/watch?v=short")).toBeNull();
    expect(youtubeId("not a url")).toBeNull();
    expect(youtubeId("")).toBeNull();
    expect(youtubeId(null)).toBeNull();
  });

  it("treats empty/missing as valid (optional field) but rejects junk", () => {
    expect(isValidYoutube("")).toBe(true);
    expect(isValidYoutube(null)).toBe(true);
    expect(isValidYoutube("https://youtu.be/dQw4w9WgXcQ")).toBe(true);
    expect(isValidYoutube("https://example.com")).toBe(false);
  });
});
