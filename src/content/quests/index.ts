import { buildContext } from './checks'
import { q01 } from './q01'
import { q02 } from './q02'
import { q03 } from './q03'
import { q04 } from './q04'
import { q05 } from './q05'
import { q06 } from './q06'
import { q07 } from './q07'
import { q08 } from './q08'
import { q09 } from './q09'
import { q10 } from './q10'
import type { CheckResult, DraftFiles, Quest, QuestCheck, QuestId } from './types'

/**
 * The ten quests, in the order they are meant to be taken.
 *
 * Order matters for the story — each quest uses only what came before it — but
 * not for access: a quest can be opened from the index at any time. Gating them
 * would only teach a player who already knows the first four to wait.
 */
export const QUESTS: readonly Quest[] = [q01, q02, q03, q04, q05, q06, q07, q08, q09, q10]

export const TOTAL_QUESTS: number = QUESTS.length

export const FIRST_QUEST_ID: QuestId = QUESTS[0].id

const BY_ID = new Map<string, Quest>(QUESTS.map((quest) => [quest.id, quest] as const))

export function questById(id: unknown): Quest | undefined {
  return typeof id === 'string' ? BY_ID.get(id) : undefined
}

export function questAfter(id: QuestId): Quest | null {
  const index = QUESTS.findIndex((quest) => quest.id === id)
  return index >= 0 && index + 1 < QUESTS.length ? QUESTS[index + 1] : null
}

/**
 * Run a lesson's checks against the three ledgers.
 *
 * A lesson is anything with checks: a quest, or one step of the threshold,
 * which has exactly one mark of its own.
 */
export function evaluateChecks(
  lesson: { checks: readonly QuestCheck[] },
  files: DraftFiles,
): CheckResult[] {
  const context = buildContext(files)
  return lesson.checks.map((check) => {
    let passed = false
    try {
      passed = check.test(context)
    } catch {
      // A check must never break the bench. A check that cannot run is a check
      // that has not been earned.
      passed = false
    }
    return { id: check.id, label: check.label, passed }
  })
}
