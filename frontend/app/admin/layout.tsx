import { AdminThemeProvider } from "@/components/admin/admin-theme";

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <AdminThemeProvider>{children}</AdminThemeProvider>;
}
