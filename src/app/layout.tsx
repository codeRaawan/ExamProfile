import type { Metadata } from "next";
import { Fredoka, Nunito, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ExamProfileProvider } from "@/context/ExamProfileContext";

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

export const metadata: Metadata = {
  title: "ExamProfile — Indian Government Recruitment Intelligence",
  description:
    "One profile. Every opportunity. Complete recruitment intelligence for SSC, UPSC, BPSC, Railway, Banking, and State Govt aspirants.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${fredoka.variable} ${nunito.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#EAEEF9] text-[#17243A]">
        <ExamProfileProvider>{children}</ExamProfileProvider>
      </body>
    </html>
  );
}
