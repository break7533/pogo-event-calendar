import "@fontsource-variable/fraunces/opsz.css";
import "@fontsource-variable/inter";
import "../theme/tokens.css";
import "../theme/global.css";
import { useEffect, type ReactNode } from "react";
import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration, useMatches, useRouteLoaderData } from "react-router";
import { SiteLayout } from "../components/layout/SiteLayout.tsx";
import { readSeasons } from "../content/load.server.ts";
import { themeSeasons, type ThemeData } from "../content/seasons.ts";
import { NotFoundPage } from "../pages/NotFoundPage.tsx";
import type { Route } from "./+types/root";
import { applySeasonTheme, themeScript } from "./theme-script.ts";

/** Build time: every season's bounds and palette, for the head script (W6). */
export async function loader() {
  return { seasons: themeSeasons(await readSeasons()) };
}

/** The theme data for the current page: a route can pin its season by returning `seasonId`. */
function useThemeData(): ThemeData | null {
  const root = useRouteLoaderData<typeof loader>("root");
  const matches = useMatches();
  if (!root) return null;
  const pinned = matches.find((match) => match.loaderData && typeof match.loaderData === "object" && "seasonId" in match.loaderData);
  const fixed = pinned ? ((pinned.loaderData as { seasonId: string | null }).seasonId ?? null) : undefined;
  return { seasons: root.seasons, dev: import.meta.env.DEV, ...(fixed === undefined ? {} : { fixed }) };
}

/** Re-applies the palette after client-side navigation (the inline script only runs on load). */
function SeasonThemeSync({ data }: { data: ThemeData | null }) {
  const key = data ? JSON.stringify(data) : "";
  useEffect(() => {
    if (data) applySeasonTheme(data);
    // `key` captures every change to `data`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}

export const links: Route.LinksFunction = () => [
  { rel: "icon", type: "image/svg+xml", href: `${import.meta.env.BASE_URL}favicon.svg` },
];

export function Layout({ children }: { children: ReactNode }) {
  const theme = useThemeData();
  return (
    <html lang="en-US">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#faf8f4" />
        {/* Season palette before the first paint: no flash (spec §4, §9). */}
        {theme ? <script dangerouslySetInnerHTML={{ __html: themeScript(theme) }} /> : null}
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <SeasonThemeSync data={theme} />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <SiteLayout>
      <Outlet />
    </SiteLayout>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let title = "Something went wrong";
  let details = "An unexpected error occurred. Try reloading the page.";

  if (isRouteErrorResponse(error)) {
    title = error.status === 404 ? "Page not found" : `Error ${error.status}`;
    details = error.status === 404 ? "This page does not exist." : error.statusText || details;
  }

  return (
    <SiteLayout>
      <title>{`${title} · GO Field Guide`}</title>
      <NotFoundPage title={title} details={details} />
    </SiteLayout>
  );
}
