/*
 * The shape of a quest.
 *
 * A quest's prose — its story, its task, its hints, its check labels — lives
 * with the quest that owns it (see q01.ts and its siblings), not in i18n: this
 * is content, and a content file is where a writer looks for it. Only the
 * chrome around the quests is keyed in i18n.
 */

export type TabId = 'html' | 'css' | 'js'

export interface DraftFiles {
  html: string
  css: string
  js: string
}

/**
 * Every quest id, oldest first. The union below is derived from this list, so
 * an id and the declaration of it can never disagree.
 *
 * It is also a value on purpose: this module would otherwise be nothing but
 * types, and a module that compiles to no code at all is not worth a file.
 */
export const QUEST_IDS = [
  'q01',
  'q02',
  'q03',
  'q04',
  'q05',
  'q06',
  'q07',
  'q08',
  'q09',
  'q10',
] as const

export type QuestId = (typeof QUEST_IDS)[number]

/** One CSS rule, flattened out of whichever @media block it lived in. */
export interface CssRule {
  selector: string
  declarations: string
}

/** An acorn node, as much of one as the checks ever touch. */
export interface AstNode {
  type: string
  start: number
  end: number
  [key: string]: unknown
}

/**
 * The three ledgers, parsed once, so ten checks do not parse them ten times.
 *
 * The HTML is parsed with DOMParser, which never runs a script or loads an
 * image: it is read, never rendered.
 */
export interface CheckContext {
  files: DraftFiles
  html: Document
  css: CssRule[]
  js: AstNode[]
  /** False when the JavaScript tab will not parse; the js checks then fail. */
  jsOk: boolean
}

export interface QuestCheck {
  id: string
  /** The promise being checked, written for the player. */
  label: string
  test: (context: CheckContext) => boolean
}

export interface Quest {
  id: QuestId
  number: number
  title: string
  /** The seal awarded for finishing. */
  seal: string
  /** The idea, in a handful of words. */
  concept: string
  story: string
  /** The idea behind the quest, in words for someone who has never met it. */
  lesson: string
  task: string
  /** The scribe's ladder, revealed one rung at a time. */
  hints: readonly string[]
  /** Must run without errors the moment it is loaded. */
  starter: DraftFiles
  checks: readonly QuestCheck[]
}

export interface CheckResult {
  id: string
  label: string
  passed: boolean
}
