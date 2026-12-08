"use client";

import { useEffect, useState } from "react";

type Choice = "granted" | "denied";
const KEY = "pinoso:analytics-consent:v1";
type AnalyticsWindow = Window & { dataLayer?: unknown[]; pinosoAnalyticsGranted?: boolean };

export type AnalyticsEvent = "generate_lead" | "view_property" | "view_article" | "compare_property" | "whatsapp_click" | "view_plot_list" | "view_plot" | "search_plots" | "search_properties";

export function trackAnalytics(event: AnalyticsEvent, category?: string, itemId?: string) {
  const w = window as AnalyticsWindow;
  if (!w.pinosoAnalyticsGranted) return;
  w.dataLayer?.push({ event, ...(category ? { content_category: category } : {}), ...(itemId ? { item_id: itemId } : {}) });
}

function apply(choice: Choice) {
  const w = window as AnalyticsWindow;
  w.pinosoAnalyticsGranted = choice === "granted";
  w.dataLayer = w.dataLayer || [];
  function gtag(..._args: unknown[]) { w.dataLayer!.push(arguments); }
  gtag("consent", "update", {
    analytics_storage: choice,
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  if (choice === "granted" && !document.getElementById("pinoso-gtm")) {
    w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    const script = document.createElement("script");
    script.id = "pinoso-gtm";
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtm.js?id=GTM-PZVDJWPR";
    document.head.appendChild(script);
  }
  window.dispatchEvent(new Event("pinoso:analytics-consent"));
}

export function AnalyticsConsent() {
  const [choice, setChoice] = useState<Choice | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(KEY); } catch {}
    if (saved === "granted" || saved === "denied") {
      setChoice(saved);
      apply(saved);
    } else { setOpen(true); }
  }, []);
  function choose(next: Choice) {
    try { localStorage.setItem(KEY, next); } catch {}
    apply(next);
    setChoice(next);
    setOpen(false);
    if (next === "denied" && choice === "granted") {
      for (const cookie of document.cookie.split(";")) {
        const name = cookie.split("=")[0].trim();
        if (name === "_ga" || name.startsWith("_ga_")) {
          for (const domain of ["", "; domain=" + location.hostname, "; domain=pinosoecolife.com"]) {
            document.cookie = name + "=; Max-Age=0; path=/" + domain;
          }
        }
      }
      window.location.reload();
    }
  }
  useEffect(() => {
    if (choice !== "granted") return;
    function click(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement)) return;
      try {
        const url = new URL(link.href);
        if (url.protocol === "https:" && ["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(url.hostname)) trackAnalytics("whatsapp_click");
      } catch {}
    }
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, [choice]);
  return (
    <div style={{position:"fixed",bottom:16,left:16,zIndex:10000,maxWidth:"min(380px, calc(100vw - 32px))",fontSize:14}}>
      {open ? <section aria-label="Innstillinger for statistikk" style={{background:"#fff",color:"#20352b",padding:18,border:"1px solid #cbd5cf",borderRadius:12,boxShadow:"0 4px 24px #0002"}}>
        <strong>Personvern og statistikk</strong>
        <p>Vi ønsker å bruke Google Analytics for å forstå hvordan nettstedet brukes. Statistikk er valgfritt. Vi aktiverer ikke annonseringssamtykke. Du kan endre valget senere.</p>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          <button type="button" onClick={()=>choose("denied")} style={{padding:"9px 12px",background:"#244b3a",color:"#fff",borderRadius:6}}>Avslå statistikk</button>
          <button type="button" onClick={()=>choose("granted")} style={{padding:"9px 12px",background:"#244b3a",color:"#fff",borderRadius:6}}>Godta statistikk</button>
        </div>
      </section> : <button type="button" onClick={()=>setOpen(true)} style={{background:"#fff",color:"#20352b",border:"1px solid #cbd5cf",borderRadius:6,padding:"6px 10px"}}>Personvernvalg</button>}
    </div>
  );
}
