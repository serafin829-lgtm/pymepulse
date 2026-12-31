import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PymePulse — SMB Website Revenue & Compliance Auditor",
  description:
    "Live multi-signal website auditor for local small businesses: speed, local SEO, mobile lead conversion, EU LSSI/GDPR compliance, revenue leakage simulator, and copy-paste fixes. Built on AWS Amplify.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="font-sans bg-[#09090B] text-[#F4F4F5] min-h-screen selection:bg-emerald-500/20 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
