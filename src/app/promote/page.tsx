import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { Breadcrumbs, breadcrumbLd } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const DESC =
  "Feature your event, club or venue on RevMeets. Get in touch about promotion and we'll help you reach more enthusiasts.";

export const metadata: Metadata = {
  title: "Promote with RevMeets",
  description: DESC,
  alternates: { canonical: "/promote" },
  openGraph: { title: "Promote with RevMeets", description: DESC, url: absoluteUrl("/promote") },
};

export default async function PromotePage() {
  const session = await getSession();
  const email = session
    ? (await prisma.user.findUnique({ where: { id: session.sub }, select: { email: true } }))?.email ?? ""
    : "";
  const crumbs = [{ label: "Home", href: "/" }, { label: "Promote" }];

  return (
    <section className="section home-sec" style={{ background: "var(--bg)" }}>
      <JsonLd data={breadcrumbLd(crumbs, absoluteUrl)} />
      <div style={{ maxWidth: 640, margin: "0 auto" }}>
        <Breadcrumbs items={crumbs} />
        <div className="sec-label">Promotion</div>
        <h1 className="sec-title" style={{ fontSize: "clamp(2rem,4vw,3rem)" }}>FEATURE YOUR LISTING</h1>
        <p className="sec-sub" style={{ marginBottom: "1.25rem" }}>
          Want your event, club or venue featured — sorted to the top of listings with a gold badge, so it reaches more
          enthusiasts? Tell us what you&apos;d like to promote and we&apos;ll be in touch with the options.
        </p>
        <ul style={{ color: "var(--mut)", fontSize: ".9rem", lineHeight: 1.8, margin: "0 0 1.75rem 1.1rem" }}>
          <li>Top placement in search, category and map listings</li>
          <li>A gold <strong style={{ color: "#FFD700" }}>Featured</strong> badge</li>
          <li>A spot in the weekly &ldquo;events near you&rdquo; email where relevant</li>
        </ul>
        <ContactForm
          defaultEmail={email}
          defaultMessage="I'd like to promote my event / club / venue on RevMeets. Here are the details:"
        />
      </div>
    </section>
  );
}
