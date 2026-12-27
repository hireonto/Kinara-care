import type { Metadata } from "next";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kinara Care — Close to home, wherever you are",
  description:
    "Daily Hindi/English voice check-in calls for parents in India and the US, medicine reminders, family WhatsApp reports and emergency escalation. No app for parents to learn.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
