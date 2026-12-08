"use client";

import { useEffect, useRef } from "react";
import { trackAnalytics, type AnalyticsEvent } from "./AnalyticsConsent";

export function AnalyticsPageEvent({ event, category, itemId }: { event: AnalyticsEvent; category?: string; itemId?: string }) {
  const sent = useRef<string | null>(null);
  useEffect(() => {
    const key = JSON.stringify([event, category, itemId, window.location.pathname, window.location.search]);
    function emit() {
      const w = window as Window & { pinosoAnalyticsGranted?: boolean };
      if (!w.pinosoAnalyticsGranted || sent.current === key) return;
      sent.current = key;
      trackAnalytics(event, category, itemId);
    }
    emit();
    window.addEventListener("pinoso:analytics-consent", emit);
    return () => window.removeEventListener("pinoso:analytics-consent", emit);
  }, [event, category, itemId]);
  return null;
}
