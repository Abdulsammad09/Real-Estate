import { StatusScreen } from "@/components/site/status-screen";

export const metadata = {
  title: "Website not found",
  robots: { index: false, follow: false },
};

export default function WebsiteNotFoundPage() {
  return <StatusScreen title="Website not found" message="No agency website is published on this address." />;
}
