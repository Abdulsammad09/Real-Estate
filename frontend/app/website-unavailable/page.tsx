import { StatusScreen } from "@/components/site/status-screen";

export const metadata = {
  title: "This website is currently unavailable",
  robots: { index: false, follow: false },
};

export default function WebsiteUnavailablePage() {
  return (
    <StatusScreen
      title="This website is currently unavailable"
      message="This agency website is not available right now. Please try again later."
    />
  );
}
