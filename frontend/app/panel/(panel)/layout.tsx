import type { Metadata } from "next";
import { PanelShell } from "@/components/panel/panel-shell";

export const metadata: Metadata = {
  title: "Agency panel",
  robots: { index: false, follow: false },
};

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return <PanelShell>{children}</PanelShell>;
}
