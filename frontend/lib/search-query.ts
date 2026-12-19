export type MetaItem = {
  id: number;
  name: string;
  slug: string;
  category?: string;
  city_id?: number;
};

export type SearchFilters = {
  purpose?: string;
  q?: string;
  city?: string;
  area?: string;
  property_type?: string;
  category?: string;
  corner?: string;
  min_price?: string;
  max_price?: string;
  bedrooms?: string;
  bathrooms?: string;
  furnished?: string;
  min_area?: string;
  max_area?: string;
  area_unit?: string;
  sort?: string;
  view?: string;
  page?: string;
};

const FILTER_KEYS: (keyof SearchFilters)[] = [
  "purpose",
  "q",
  "city",
  "area",
  "property_type",
  "category",
  "corner",
  "min_price",
  "max_price",
  "bedrooms",
  "bathrooms",
  "furnished",
  "min_area",
  "max_area",
  "area_unit",
  "sort",
  "view",
  "page",
];

export const API_FILTER_KEYS: (keyof SearchFilters)[] = FILTER_KEYS.filter((key) => key !== "view");

export function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return value ?? "";
}

export function filtersFromSearchParams(
  params: Record<string, string | string[] | undefined>,
): SearchFilters {
  const filters: SearchFilters = {};
  for (const key of FILTER_KEYS) {
    const value = firstParam(params[key]).trim();
    if (value !== "") {
      filters[key] = value;
    }
  }
  return filters;
}

export function searchQuery(filters: SearchFilters, keys: (keyof SearchFilters)[] = API_FILTER_KEYS): string {
  const params = new URLSearchParams();
  for (const key of keys) {
    const value = filters[key];
    if (value) {
      params.set(key, value);
    }
  }
  return params.toString();
}

function searchBase(filters: SearchFilters): string {
  return filters.category === "plot" ? "/plots" : "/properties";
}

export function pageHref(filters: SearchFilters, page: number): string {
  const query = searchQuery({ ...filters, page: String(page) }, FILTER_KEYS);
  const base = searchBase(filters);
  return query ? `${base}?${query}` : base;
}

export function filtersHref(filters: SearchFilters): string {
  const query = searchQuery({ ...filters, page: undefined }, FILTER_KEYS);
  const base = searchBase(filters);
  return query ? `${base}?${query}` : base;
}
