import { cookies } from "next/headers";
import { siteCopy, type SiteLocale } from "@/lib/site-copy";

export async function getSiteLocale(): Promise<SiteLocale> {
  const value = (await cookies()).get("agency-locale")?.value;
  return value === "ur" ? "ur" : "en";
}

export async function getSiteCopy() {
  return siteCopy(await getSiteLocale());
}
