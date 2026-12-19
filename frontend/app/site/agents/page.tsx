import type { Metadata } from "next";
import { SiteLink } from "@/components/site/site-path";
import { laravelUrl } from "@/lib/session";
import { getRequestHost } from "@/lib/site-api";
import { tenantMetadata } from "@/lib/seo/metadata";
import { getSiteCopy } from "@/lib/site-locale-server";

type Agent = {
  id: number;
  name: string;
  phone: string | null;
  city: string | null;
  bio: string | null;
  role: string;
};

export function generateMetadata(): Promise<Metadata> {
  return tenantMetadata({
    title: "Agents",
    description: "Meet the agency team.",
    path: "/agents",
  });
}

export default async function AgentsPage() {
  const host = await getRequestHost();
  const response = await fetch(laravelUrl("/api/v1/site/agents"), {
    headers: { Accept: "application/json", "X-Tenant-Host": host },
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => ({}))) as { data?: Agent[] };
  const agents = Array.isArray(payload.data) ? payload.data : [];
  const t = await getSiteCopy();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900">{t.ourAgents}</h1>
        <p className="mt-2 text-sm text-slate-600">{t.agentsCopy}</p>
      </div>
      {agents.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-8 text-sm text-slate-600">{t.noAgents}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {agents.map((agent) => (
            <SiteLink key={agent.id} href={`/agents/${agent.id}`} className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-slate-400">
              <h2 className="text-lg font-semibold text-slate-900">{agent.name}</h2>
              <p className="mt-1 text-sm capitalize text-slate-500">{agent.role.replace("_", " ")}</p>
              {agent.city ? <p className="mt-2 text-sm text-slate-600">{agent.city}</p> : null}
              {agent.bio ? <p className="mt-2 line-clamp-3 text-sm text-slate-600">{agent.bio}</p> : null}
            </SiteLink>
          ))}
        </div>
      )}
    </div>
  );
}
