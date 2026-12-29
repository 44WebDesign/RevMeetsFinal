// Minimal email sender. Uses the Resend HTTP API when RESEND_API_KEY is set;
// otherwise logs to the server console and reports {sent:false} so every
// email feature degrades gracefully with zero configuration.
//
// To enable real sending: create a free account at https://resend.com, add
// RESEND_API_KEY (and optionally EMAIL_FROM once you've verified a domain).

import { absoluteUrl, SITE_NAME } from "./site";

const DEFAULT_FROM = "RevMeets <onboarding@resend.dev>";

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

// Build the From header. If EMAIL_FROM is a bare address (e.g.
// "noreply@revmeets.co.uk"), mail clients show "noreply" as the sender name —
// so we prepend the "RevMeets" display name unless one is already present.
function fromAddress(): string {
  const raw = process.env.EMAIL_FROM?.trim();
  if (!raw) return DEFAULT_FROM;
  return raw.includes("<") ? raw : `RevMeets <${raw}>`;
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean }> {
  if (!emailConfigured()) {
    console.log(`[email:skipped] to=${opts.to} subject="${opts.subject}"`);
    return { sent: false };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress(),
        to: [opts.to],
        subject: opts.subject,
        html: opts.html,
      }),
    });
    if (!res.ok) {
      console.error(`[email:failed] ${res.status} ${await res.text()}`);
      return { sent: false };
    }
    return { sent: true };
  } catch (err) {
    console.error("[email:error]", err);
    return { sent: false };
  }
}

// Modern system-font stack — renders as the platform's native UI font (San
// Francisco / Segoe UI / Roboto …) rather than a dated web-safe face.
const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Oxygen,Ubuntu,Cantarell,'Helvetica Neue',Arial,sans-serif";

// Branded wrapper shared by all emails. Table-based (the one layout approach
// that renders consistently across Gmail, Apple Mail and Outlook), full HTML
// document, dark theme matching the brand, with a <style> block so the font and
// mobile padding apply even where inline inheritance is unreliable.
export function emailShell(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="dark light" />
<meta name="supported-color-schemes" content="dark light" />
<title>${title}</title>
<style>
  body, table, td, div, p, a, h1, h2, h3, li { font-family: ${FONT}; }
  a { color: #FF5F1F; }
  @media only screen and (max-width: 600px) {
    .rm-pad { padding-left: 20px !important; padding-right: 20px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:#0a0a0a;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#0a0a0a;font-size:1px;line-height:1px;">${title}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0a0a0a;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;" class="rm-pad">
          <tr>
            <td style="padding:0 0 18px 0;border-bottom:3px solid #FF5F1F;">
              <a href="${absoluteUrl("/")}" style="text-decoration:none;display:inline-block;">
                <img src="${absoluteUrl("/logos/logo.png")}" alt="${SITE_NAME}" width="160" style="display:block;border:0;outline:none;text-decoration:none;width:160px;height:auto;" />
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:34px 2px 10px 2px;">
              <h1 style="margin:0 0 20px 0;font-size:23px;line-height:1.3;font-weight:700;color:#ffffff;letter-spacing:-0.2px;">${title}</h1>
              <div style="font-size:16px;line-height:1.65;color:#d6d6d6;">
                ${bodyHtml}
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 2px 0 2px;border-top:1px solid #242424;">
              <p style="margin:0 0 4px 0;font-size:13px;line-height:1.6;color:#9a9a9a;">
                <strong style="color:#c9c9c9;">${SITE_NAME}</strong> — the UK's platform for car events.
              </p>
              <p style="margin:0;font-size:13px;line-height:1.6;color:#9a9a9a;">
                <a href="${absoluteUrl("/events")}" style="color:#FF5F1F;text-decoration:none;font-weight:600;">Browse events</a>
                &nbsp;·&nbsp;
                <a href="${absoluteUrl("/")}" style="color:#9a9a9a;text-decoration:none;">revmeets.co.uk</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// Bulletproof CTA button — a bgcolor table cell so the solid fill + padding
// render even in Outlook (which ignores padding/border-radius on a bare link).
export function eventButton(href: string, label = "View Event"): string {
  return `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 8px 0;">
  <tr>
    <td align="center" bgcolor="#FF5F1F" style="border-radius:8px;">
      <a href="${href}" style="display:inline-block;padding:14px 30px;font-size:15px;font-weight:700;line-height:1;color:#ffffff;text-decoration:none;border-radius:8px;">${label} &rarr;</a>
    </td>
  </tr>
</table>`;
}
