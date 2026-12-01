import { LOCALE_INFO, type Locale } from "@/lib/i18n/config";
import { messages, type Messages } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/store";

/** A message that changes with a count: "1 item" / "3 items" (Intl plural categories). */
export interface PluralMessage {
  one?: string;
  other: string;
}

type Leaf = string | PluralMessage;

/** Every dotted path to a message, e.g. "items.title" or "dataTable.selected". */
type Paths<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends Leaf ? `${Prefix}${K}` : Paths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type MessageKey = Paths<Messages>;

export type MessageParams = Record<string, string | number>;

export type Translate = (key: MessageKey, params?: MessageParams) => string;

function lookup(locale: Locale, key: string): Leaf | undefined {
  let node: unknown = messages[locale];
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  if (typeof node === "string") return node;
  if (typeof node === "object" && node !== null && "other" in node) return node as PluralMessage;
  return undefined;
}

/** True for a string that names a message, e.g. a Zod error set to "validation.email". */
export function isMessageKey(value: unknown): value is MessageKey {
  return typeof value === "string" && lookup("en", value) !== undefined;
}

/**
 * A `t` function for one language. `{name}` placeholders are filled from `params`
 * (numbers formatted for the locale); plural messages pick their form from `params.count`.
 * A missing key returns the key itself, so it stands out instead of crashing.
 */
export function createTranslator(locale: Locale): Translate {
  const intl = LOCALE_INFO[locale].intl;
  const plurals = new Intl.PluralRules(intl);
  const numbers = new Intl.NumberFormat(intl);

  return (key, params = {}) => {
    const entry = lookup(locale, key) ?? lookup("en", key);
    if (entry === undefined) return key;

    let template: string;
    if (typeof entry === "string") {
      template = entry;
    } else {
      const count = typeof params.count === "number" ? params.count : 0;
      const category = plurals.select(count);
      template = (category === "one" ? entry.one : undefined) ?? entry.other;
    }

    return template.replace(/\{(\w+)\}/g, (match, name: string) => {
      const value = params[name];
      if (value === undefined) return match;
      return typeof value === "number" ? numbers.format(value) : value;
    });
  };
}

/** Translates `message` when it is a message key; returns any other text unchanged. */
export function translateMessage(t: Translate, message: string | undefined): string | undefined {
  return isMessageKey(message) ? t(message) : message;
}

const translators = new Map<Locale, Translate>();

/** The cached translator for a language. */
export function translatorFor(locale: Locale): Translate {
  let translator = translators.get(locale);
  if (!translator) {
    translator = createTranslator(locale);
    translators.set(locale, translator);
  }
  return translator;
}

/** `t` outside React (API errors, toasts in callbacks): uses the active language. */
export function translate(key: MessageKey, params?: MessageParams): string {
  return translatorFor(getLocale())(key, params);
}
