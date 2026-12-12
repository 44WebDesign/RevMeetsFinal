// Injects a Schema.org JSON-LD block. Server-rendered into the page <head>/body
// so search engines (Google in particular) can read structured data for rich
// results — event listings, organisations and places.
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // The objects carry user-supplied text (event titles/descriptions, club and
  // venue names). Escape the characters that could break out of the <script>
  // block or the JSON so a stray "</script>" can't corrupt the markup or inject
  // anything. Escaped unicode is still valid JSON-LD.
  const escapes: Record<string, string> = {
    "<": "\\u003c",
    ">": "\\u003e",
    "&": "\\u0026",
    " ": "\\u2028",
    " ": "\\u2029",
  };
  const json = JSON.stringify(data).replace(new RegExp("[<>&\\u2028\\u2029]", "g"), (ch) => escapes[ch]);
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
