import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PropertyCard } from "@/components/site/property-card";
import { laravelUrl } from "@/lib/session";
import { getRequestHost, type SiteListing } from "@/lib/site-api";
import { tenantMetadata } from "@/lib/seo/metadata";
import { getSiteCopy } from "@/lib/site-locale-server";

type AgentDetail = {
  agent: {
    id: number;
    name: string;
    phone: string | null;
    whatsapp: string | null;
    email: string | null;
    city: string | null;
    bio: string | null;
    years_experience: number | null;
  };
  properties: SiteListing[];
};

type PageProps = { params: Promise<{ id: string }> };

async function loadAgent(id: string): Promise<AgentDetail | null> {
  const host = await getRequestHost();
  const response = await fetch(laravelUrl(`/api/v1/site/agents/${encodeURIComponent(id)}`), {
    headers: { Accept: "application/json", "X-Tenant-Host": host },
    cache: "no-store",
  });
  if (!response.ok) {
    return null;
  }
  const payload = (await response.json().catch(() => ({}))) as { data?: AgentDetail };
  return payload.data ?? null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const detail = await loadAgent(id);
  return tenantMetadata({
    title: detail?.agent.name ?? "Agent",
    description: detail?.agent.bio ?? "Agency agent profile.",
    path: `/agents/${id}`,
  });
}

export default async function AgentProfilePage({ params }: PageProps) {
  const { id } = await params;
  const detail = await loadAgent(id);
  if (!detail) {
    notFound();
  }
  const t = await getSiteCopy();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900">{detail.agent.name}</h1>
        {detail.agent.city ? <p className="mt-2 text-sm text-slate-600">{detail.agent.city}</p> : null}
        {detail.agent.bio ? <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-700">{detail.agent.bio}</p> : null}
        <p className="mt-3 text-sm text-slate-600">
          {[detail.agent.phone, detail.agent.email].filter(Boolean).join(" · ") || t.contactAgent}
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {detail.properties.map((listing) => (
          <PropertyCard key={listing.id} listing={listing} />
        ))}
      </div>
      {detail.properties.length === 0 ? <p className="text-sm text-slate-600">{t.noAgentListings}</p> : null}
    </div>
  );
}
