import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Agency login",
  robots: { index: false, follow: false },
};

export default function PanelLoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
