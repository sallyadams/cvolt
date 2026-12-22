"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const KEY = "cvolt-audience-consent";
const CHOICE_VALID_MS = 180 * 24 * 60 * 60 * 1000;
type Choice = "accepted" | "declined";

function isPublicPath(path: string) {
  return /^\/(en|fr)(\/(signup|pricing|confidentialite))?\/?$/.test(path) || path === "/";
}

function readChoice(): Choice | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved && (saved.choice === "accepted" || saved.choice === "declined") &&
        typeof saved.at === "number" && Date.now() >= saved.at &&
        Date.now() - saved.at < CHOICE_VALID_MS) return saved.choice;
  } catch { /* No persistent storage: do not enable measurement. */ }
  return null;
}

function filterEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  if (readChoice() !== "accepted" || event.type !== "pageview") return null;
  try {
    const url = new URL(event.url, window.location.origin);
    if (url.origin !== window.location.origin ||
        !isPublicPath(url.pathname) ||
        !isPublicPath(window.location.pathname)) return null;
    // Do not record a private same-origin referrer, or a referrer with a query.
    if (document.referrer) {
      const ref = new URL(document.referrer);
      if (ref.search || ref.hash ||
          (ref.origin === url.origin && !isPublicPath(ref.pathname))) return null;
    }
    // Never transmit query strings, tokens, fragments, CVs or custom event payloads.
    return { type: "pageview", url: url.origin + url.pathname };
  } catch {
    return null;
  }
}

export default function AudienceAnalytics() {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const sync = () => { setChoice(readChoice()); setReady(true); };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  if (!ready || !pathname || !isPublicPath(pathname)) return null;
  const fr = !pathname.startsWith("/en");
  const save = (next: Choice) => {
    try { localStorage.setItem(KEY, JSON.stringify({ choice: next, at: Date.now() })); }
    catch { /* Unavailable storage: analytics remains off. */ }
    setChoice(readChoice() ?? "declined");
    setEditing(false);
  };
  return (
    <>
      {choice === "accepted" && <Analytics beforeSend={filterEvent} />}
      {choice === null || editing ? (
        <aside aria-label={fr ? "Choix de confidentialité" : "Privacy choices"}
          className="fixed bottom-3 left-3 right-3 z-[110] mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-800 shadow-xl sm:p-5">
          <p className="mb-1 font-semibold">{fr ? "Mesure d’audience facultative" : "Optional audience measurement"}</p>
          <p className="mb-3 leading-relaxed">
            {fr ? "Acceptez-vous la mesure de fréquentation des pages publiques avec Vercel Analytics ? Sans cookies publicitaires, sans CV ni données de compte. Vous pouvez refuser sans conséquence."
                : "May we measure visits to public pages using Vercel Analytics? No advertising cookies, CVs or account details. You can decline without affecting access."}{" "}
            <a className="underline" href={fr ? "/fr/confidentialite" : "/en/confidentialite"}>
              {fr ? "Confidentialité" : "Privacy details"}
            </a>
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="rounded-lg border border-slate-500 px-3 py-2 font-semibold" onClick={() => save("declined")}>
              {fr ? "Refuser" : "Decline"}
            </button>
            <button type="button" className="rounded-lg border border-slate-500 px-3 py-2 font-semibold" onClick={() => save("accepted")}>
              {fr ? "Accepter" : "Accept"}
            </button>
          </div>
        </aside>
      ) : (
        <button type="button"
          className="fixed bottom-2 left-2 z-[105] rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 shadow-sm"
          onClick={() => setEditing(true)}>
          {fr ? "Préférences d’audience" : "Audience preferences"}
        </button>
      )}
    </>
  );
}
