import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import "./landing.css";
import "./app.css";
import { ToastProvider } from "@/components/Toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RouteProgress from "@/components/RouteProgress";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-grotesk",
  display: "swap",
});

export const metadata = {
  title: {
    default: "IDEA PLOT — AI Project Idea Discovery for Engineering Students",
    template: "%s · IDEA PLOT",
  },
  description:
    "Discover, generate and shortlist final-year project ideas with AI. IDEA PLOT helps engineering students find the right project for their course, domain and skill level — and keeps everything synced across devices.",
  keywords: [
    "final year project",
    "engineering projects",
    "project ideas",
    "AI project generator",
    "B.Tech project",
    "student projects",
  ],
};

export const viewport = {
  themeColor: "#070b14",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body>
        <ToastProvider>
          <RouteProgress />
          <Navbar />
          <main>{children}</main>
          <Footer />
        </ToastProvider>
      </body>
    </html>
  );
}
