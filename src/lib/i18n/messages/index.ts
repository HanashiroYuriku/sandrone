import type { Locale } from "@/lib/i18n/config";
import { en, type Messages } from "@/lib/i18n/messages/en";
import { id } from "@/lib/i18n/messages/id";

export type { Messages } from "@/lib/i18n/messages/en";

/** Every language's dictionary. A language listed in LOCALES must appear here. */
export const messages: Record<Locale, Messages> = { en, id };
