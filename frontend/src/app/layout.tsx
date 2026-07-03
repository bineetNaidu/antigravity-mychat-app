import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PulseChat | Premium iOS Glass Experience",
  description: "A premium real-time chat application featuring iOS 26 glass aesthetics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="h-full bg-[#090b11] text-slate-100 flex flex-col relative overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute top-[-10%] left-[-10%] w-[55%] h-[55%] bg-blue-500/10 rounded-full blur-[130px] pointer-events-none animate-blob-1" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[65%] h-[65%] bg-rose-500/10 rounded-full blur-[150px] pointer-events-none animate-blob-2" />
        <div className="absolute top-[30%] right-[20%] w-[35%] h-[35%] bg-indigo-500/5 rounded-full blur-[110px] pointer-events-none animate-blob-3" />
        
        {/* Active main content */}
        <main className="flex-1 flex flex-col relative z-10 h-full">{children}</main>
      </body>
    </html>
  );
}
