import type {Metadata} from 'next';
import { Inter, JetBrains_Mono } from "next/font/google";
import './globals.css'; // Global styles

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "AuraPlan — Premium Productivity Workspace",
  description: "A gorgeous, comprehensive productivity master dashboard with unified alarms, sound mixology, to-do task tracking, and dynamic calendar blocking.",
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
