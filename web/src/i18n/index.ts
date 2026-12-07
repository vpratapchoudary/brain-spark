import { useEffect, useState } from "react";
import type { Locale } from "../lib/types";
import en from "./locales/en.json";

export type Messages = typeof en;

// English ships in the main bundle; the others load when chosen.
const loaders: Record<Exclude<Locale, "en">, () => Promise<{ default: Messages }>> = {
  fr: () => import("./locales/fr.json"),
  es: () => import("./locales/es.json"),
  hi: () => import("./locales/hi.json"),
  kn: () => import("./locales/kn.json"),
  te: () => import("./locales/te.json"),
};

/** Messages for a language, or null while the very first non-English load is in flight. */
export function useMessages(lang: Locale): Messages | null {
  const [messages, setMessages] = useState<Messages | null>(lang === "en" ? en : null);

  useEffect(() => {
    let current = true;
    document.documentElement.lang = lang;
    const load = lang === "en" ? Promise.resolve({ default: en }) : loaders[lang]();
    load
      .then((m) => current && setMessages(m.default))
      .catch(() => current && setMessages(en));
    return () => {
      current = false;
    };
  }, [lang]);

  return messages;
}

export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));
}
