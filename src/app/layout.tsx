import type { Metadata } from "next";
import { Fredoka, Nunito, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ExamProfileProvider } from "@/context/ExamProfileContext";
import { getAppBaseUrl } from "@/lib/env";
import { buildOrganizationJsonLd, buildWebsiteJsonLd, safeSerializeJsonLd } from "@/lib/seo";

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const appBaseUrl = getAppBaseUrl();

export const metadata: Metadata = {
  metadataBase: new URL(appBaseUrl),
  title: "ExamProfile — Indian Government Recruitment Intelligence",
  description:
    "One profile. Every opportunity. Complete recruitment intelligence for SSC, UPSC, BPSC, Railway, Banking, and State Govt aspirants.",
  openGraph: {
    type: "website",
    siteName: "ExamProfile",
    title: "ExamProfile — Indian Government Recruitment Intelligence",
    description:
      "One profile. Every opportunity. Complete recruitment intelligence for SSC, UPSC, BPSC, Railway, Banking, and State Govt aspirants.",
  },
  twitter: {
    card: "summary",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const orgJsonLd = buildOrganizationJsonLd(appBaseUrl);
  const websiteJsonLd = buildWebsiteJsonLd(appBaseUrl);

  return (
    <html
      lang="en"
      className={`${fredoka.variable} ${nunito.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#EAEEF9] text-[#17243A]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeSerializeJsonLd(orgJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeSerializeJsonLd(websiteJsonLd) }}
        />
        <ExamProfileProvider>{children}</ExamProfileProvider>
      </body>
    </html>
  );
}
