import { en, type Locale, type StringKey } from './en'

let catalogue: Locale = en

/**
 * Swap the active catalogue. English ships today; another language becomes
 * another object with the same keys.
 */
export function setLocale(next: Locale): void {
  catalogue = next
}

export function currentLocale(): Locale {
  return catalogue
}

type Vars = Record<string, string | number>

/**
 * Look up a string and fill {{placeholders}}. An unknown key returns the key
 * itself so a missing string is visible in development rather than blank.
 */
export function t(key: StringKey, vars?: Vars): string {
  const template: string | undefined = catalogue[key]
  if (template === undefined) return key
  if (!vars) return template
  return template.replace(/\{\{(\w+)\}\}/g, (match, name: string) => {
    const value = vars[name]
    return value === undefined ? match : String(value)
  })
}

export type { StringKey, Locale }
