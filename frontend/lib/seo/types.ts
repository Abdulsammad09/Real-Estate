export type SeoSettings = {
  name: string;
  subdomain: string;
  custom_domain: string | null;
  status: string;
  logo_url: string | null;
  share_image_url?: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  about_text: string | null;
  facebook: string | null;
  instagram: string | null;
  google_site_verification?: string | null;
};

export type SeoUrl = {
  path: string;
  loc: string;
  lastmod: string | null;
  changefreq: string;
  priority: number;
};

export type SeoPayload = {
  coming_soon: boolean;
  robots: "index" | "noindex";
  canonical_host: string;
  canonical_base_url: string;
  message?: string;
  data: {
    settings: SeoSettings;
    urls: SeoUrl[];
  };
};

export type PublicPropertySeo = {
  title: string;
  slug: string;
  purpose: string;
  description?: string | null;
  price: number;
  status: string;
  address?: string | null;
  property_type?: { name: string; slug: string } | null;
  city?: { name: string; slug: string } | null;
  area?: { name: string; slug: string } | null;
  cover_image?: { url?: string | null; path?: string | null } | null;
  images?: Array<{ url?: string | null }>;
};
