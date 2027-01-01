"use client";

import Link from "next/link";

export type EmptyStateCta = {
  label: string;
  /** Internal link target. Omit when using onClick instead. */
  href?: string;
  /** Font Awesome icon class, e.g. "fas fa-plus". */
  icon?: string;
  /** Client-side action (e.g. clear filters) used in place of href. */
  onClick?: () => void;
};

/**
 * Friendly empty state: an icon, a headline, a short message and up to two
 * call-to-action buttons. Safe to render from server components as long as only
 * serialisable props (href/label/icon) are passed — pass onClick only from
 * client components.
 */
export function EmptyState({
  icon = "fas fa-magnifying-glass",
  title,
  message,
  primary,
  secondary,
}: {
  icon?: string;
  title: string;
  message?: string;
  primary?: EmptyStateCta;
  secondary?: EmptyStateCta;
}) {
  return (
    <div
      className="card-surface"
      style={{
        padding: "3rem 1.5rem",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: ".75rem",
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: "50%",
          background: "rgba(255,95,31,.1)",
          border: "1px solid rgba(255,95,31,.25)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--or)",
          fontSize: "1.35rem",
          marginBottom: ".25rem",
        }}
      >
        <i className={icon} />
      </div>
      <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700 }}>{title}</h3>
      {message && (
        <p style={{ margin: 0, color: "var(--mut)", maxWidth: 420, lineHeight: 1.5 }}>{message}</p>
      )}
      {(primary || secondary) && (
        <div style={{ display: "flex", gap: ".75rem", flexWrap: "wrap", justifyContent: "center", marginTop: ".5rem" }}>
          {primary && <CtaButton cta={primary} variant="primary" />}
          {secondary && <CtaButton cta={secondary} variant="ghost" />}
        </div>
      )}
    </div>
  );
}

function CtaButton({ cta, variant }: { cta: EmptyStateCta; variant: "primary" | "ghost" }) {
  const className = variant === "primary" ? "btn-or" : "btn-ghost";
  const inner = (
    <>
      {cta.icon && <i className={cta.icon} style={{ marginRight: ".4rem" }} />}
      {cta.label}
    </>
  );
  if (cta.href) {
    return (
      <Link href={cta.href} className={className}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" className={className} onClick={cta.onClick}>
      {inner}
    </button>
  );
}
