import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Walk vs. Transit",
  description: "Find out if it's faster to walk — AI-powered walking vs transit comparison",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <nav className="border-b border-gray-200 bg-white">
          <div className="max-w-2xl mx-auto px-4 h-14 flex items-center">
            <span className="font-semibold text-gray-900">Walk vs. Transit</span>
          </div>
        </nav>
        {children}
      </body>
    </html>
  );
}
