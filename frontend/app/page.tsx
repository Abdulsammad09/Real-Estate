import { Fraunces, Outfit } from "next/font/google";
import { LandingPage } from "@/components/marketing/landing-page";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
});

const sans = Outfit({
  subsets: ["latin"],
  variable: "--font-landing",
});

export default function Home() {
  return (
    <div className={`${display.variable} ${sans.variable} scroll-smooth`}>
      <LandingPage />
    </div>
  );
}
