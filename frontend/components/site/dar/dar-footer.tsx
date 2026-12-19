import { SiteLink } from "@/components/site/site-path";
import type { SiteSettings } from "@/lib/site-api";

export function DarFooter({ settings }: { settings: SiteSettings }) {
  return (
    <footer className="mt-16 border-t border-gold/20 bg-[#08110d] text-[#f3f6f4]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-lg font-semibold">Dar Estates</p>
          <p className="mt-3 text-sm leading-6 text-white/70">
            Buy, sell and rent houses, apartments and plots across Pakistan.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold">Explore</p>
          <div className="mt-3 flex flex-col gap-2 text-sm text-white/70">
            <SiteLink href="/properties?purpose=sale" className="hover:text-[#d4af37]">Buy</SiteLink>
            <SiteLink href="/properties?purpose=rent" className="hover:text-[#d4af37]">Rent</SiteLink>
            <SiteLink href="/plots" className="hover:text-[#d4af37]">Plots</SiteLink>
            <SiteLink href="/#calculator" className="hover:text-[#d4af37]">Marla calculator</SiteLink>
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold">Company</p>
          <div className="mt-3 flex flex-col gap-2 text-sm text-white/70">
            <SiteLink href="/contact" className="hover:text-[#d4af37]">List your property</SiteLink>
            <a href="/panel/login" className="hover:text-[#d4af37]">Log in</a>
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold">Contact</p>
          <p className="mt-3 text-sm leading-6 text-white/70">
            {settings.address || "Dar Estates"}
            <br />
            {settings.phone}
            <br />
            {settings.email}
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">
        © 2026 Dar Estates. Prices shown in PKR.
      </div>
    </footer>
  );
}
