import { getRequestConfig } from "next-intl/server";
import { cookies } from "next/headers";

export const SUPPORTED_LOCALES = ["id", "en"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "id";

/**
 * Cookie-based i18n (no URL routing): the active locale comes from the `locale`
 * cookie (set by the language switcher), defaulting to Indonesian.
 */
export default getRequestConfig(async () => {
  const store = await cookies();
  const raw = store.get("locale")?.value;
  const locale: Locale = (SUPPORTED_LOCALES as readonly string[]).includes(raw ?? "")
    ? (raw as Locale)
    : DEFAULT_LOCALE;

  const messages =
    locale === "en"
      ? (await import("./messages/en.json")).default
      : (await import("./messages/id.json")).default;

  return { locale, messages };
});
