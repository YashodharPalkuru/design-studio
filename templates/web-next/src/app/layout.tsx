import type { Metadata, Viewport } from "next";
// Order matters: fonts, tokens, then component styles.
import "@studio/monodot-react/fonts/fonts.css";
import "@studio/monodot-react/tokens.css";
import "@studio/monodot-react/monodot.css";
import "../components/dashboard.css";
import { themeScript } from "./theme-script";

export const metadata: Metadata = {
  title: "__APP_TITLE__",
  description: "__APP_TITLE__, built with the Monodot design system",
};

export const viewport: Viewport = {
  colorScheme: "dark light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the theme script sets data-theme before React hydrates (same pattern as next-themes).
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="md-root">{children}</body>
    </html>
  );
}
