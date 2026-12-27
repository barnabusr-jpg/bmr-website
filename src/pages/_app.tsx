import { TooltipProvider } from "@/components/ui/tooltip";
import "@/styles/globals.css";
import { ThemeProvider } from "next-themes";
import type { AppProps } from "next/app";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import Head from "next/head";
import Script from "next/script";
import { useRouter } from "next/router";

const queryClient = new QueryClient();

// Visitor counts (Vercel Web Analytics: no cookies, no personal identifiers) on the public pages only.
// Pages whose address carries a record id or a code (results, certificate, capstone report, admin) are left out on purpose.
const TRACKED_PAGES = new Set([
  "/",
  "/methodology",
  "/briefings",
  "/briefings/case-study/[slug]",
  "/contact",
  "/pulse-check",
  "/verify",
  "/privacy",
  "/terms",
]);

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  const tracked = TRACKED_PAGES.has(router.pathname);
  return (
    <>
      <Head>
        {/* 📱 THIS IS THE MISSION-CRITICAL MOBILE FIX */}
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0" />
      </Head>
      {tracked && (
        <>
          {/* Strips the query string and hash from the certificate check page address before it is counted. */}
          <Script id="va-init" strategy="afterInteractive">
            {`window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};window.va('beforeSend',function(e){try{var u=new URL(e.url);if(u.pathname==='/verify'){u.search='';u.hash='';e.url=u.toString();}}catch(x){}return e;});`}
          </Script>
          <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />
        </>
      )}

      <QueryClientProvider client={queryClient}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          <TooltipProvider>
            <main>
              <Component {...pageProps} />
            </main>
            <Toaster />
          </TooltipProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </>
  );
}
