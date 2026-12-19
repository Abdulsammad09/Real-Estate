import { SiteLink } from "@/components/site/site-path";
import { ContactForm } from "@/components/site/contact-form";
import { getCmsMenu, getCmsPage, getCmsSettings, telHref, whatsappHref } from "@/lib/cms";
import { getSiteCopy } from "@/lib/site-locale-server";

export async function CmsArticle({ slug }: { slug: string }) {
  const [settings, result, menu, t] = await Promise.all([getCmsSettings(), getCmsPage(slug), getCmsMenu(), getSiteCopy()]);

  if (settings.status === 404) {
    return <p className="px-4 py-16 text-center">Website not found.</p>;
  }
  if (settings.status === 503 || result.status === 503) {
    return <p className="px-4 py-16 text-center">This website is currently unavailable.</p>;
  }
  if (settings.comingSoon || result.message === "Coming soon") {
    return <p className="px-4 py-16 text-center">Coming soon.</p>;
  }
  if (!result.page) {
    return <p className="px-4 py-16 text-center">Page not found.</p>;
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <h1 className="text-3xl font-semibold">{result.page.title}</h1>
      <article
        className="max-w-none text-stone-700 [&_a]:underline [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5"
        dangerouslySetInnerHTML={{ __html: result.page.content ?? "" }}
      />
      <nav className="flex flex-wrap gap-3 text-sm">
        {menu.map((page) => (
          <SiteLink key={page.slug} href={`/${page.slug}`} className="underline">
            {page.title}
          </SiteLink>
        ))}
        <SiteLink href="/contact" className="underline">
          {t.contact}
        </SiteLink>
      </nav>
    </main>
  );
}

export async function ContactPageBody() {
  const [payload, menu] = await Promise.all([getCmsSettings(), getCmsMenu()]);

  if (payload.status === 404) {
    return <p className="px-4 py-16 text-center">Website not found.</p>;
  }
  if (payload.status === 503) {
    return <p className="px-4 py-16 text-center">This website is currently unavailable.</p>;
  }
  if (payload.comingSoon) {
    return <p className="px-4 py-16 text-center">Coming soon.</p>;
  }

  const settings = payload.settings;
  const t = await getSiteCopy();
  const call = telHref(settings?.phone);
  const whatsapp = whatsappHref(settings?.whatsapp);
  const mapQuery = settings?.address ? encodeURIComponent(settings.address) : "";

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.9fr)]">
      <section className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold">{t.contact} {settings?.name ?? ""}</h1>
        <p className="text-stone-600">{t.contactCopy}</p>
        <div className="border border-slate-200 bg-white p-5">
          {settings?.address ? <p className="text-sm text-stone-700">{settings.address}</p> : null}
          {call ? (
            <p className="mt-2 text-sm">
              {t.phone}:{" "}
              <a href={call} className="underline">
                {settings?.phone}
              </a>
            </p>
          ) : null}
          {whatsapp ? (
            <p className="mt-2 text-sm">
              {t.whatsapp}:{" "}
              <a href={whatsapp} target="_blank" rel="noreferrer" className="underline">
                {settings?.whatsapp}
              </a>
            </p>
          ) : null}
          {settings?.email ? <p className="mt-2 text-sm">{t.email}: {settings.email}</p> : null}
          {mapQuery ? (
            <p className="mt-4">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium underline"
              >
                {t.openMap}
              </a>
            </p>
          ) : null}
        </div>
        {menu.length > 0 ? (
          <nav className="flex flex-wrap gap-3 text-sm">
            {menu.map((page) => (
              <SiteLink key={page.slug} href={`/${page.slug}`} className="underline">
                {page.title}
              </SiteLink>
            ))}
          </nav>
        ) : null}
      </section>
      <ContactForm />
    </main>
  );
}
