import type { Metadata, Viewport } from "next";
// Order matters: fonts, tokens, then component styles.
import "@studio/monodot-react/fonts/fonts.css";
import "@studio/monodot-react/tokens.css";
import "@studio/monodot-react/monodot.css";
import "../components/dashboard.css";
// The /theme entry has no React, so a Server Component can import it.
import { createThemeScript } from "@studio/monodot-react/theme";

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
        {/* Applies the saved theme before first paint (no dark/light flash). */}
        <script dangerouslySetInnerHTML={{ __html: createThemeScript() }} />
      </head>
      <body className="md-root">{children}</body>
    </html>
  );
}
