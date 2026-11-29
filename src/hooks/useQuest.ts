import { useCallback, useEffect, useState } from 'react'
import { FIRST_QUEST_ID, QUESTS, questAfter, questById } from '../content/quests'
import type { Quest, QuestId } from '../content/quests/types'
import { loadProgress, saveProgress } from '../storage/progress'

export interface QuestController {
  quest: Quest
  sealed: readonly QuestId[]
  sealedCount: number
  selectQuest: (id: QuestId) => void
  /** Add this quest's seal and open the next one, if there is one. */
  sealCurrent: () => void
}

function knownIds(ids: unknown): QuestId[] {
  if (!Array.isArray(ids)) return []
  const clean = ids.filter((id): id is QuestId => questById(id) !== undefined)
  return [...new Set(clean)]
}

/**
 * Which quest is open, and which seals have been earned.
 *
 * The order of the quests is a teaching order, not a lock: any quest can be
 * opened from the index at any time. Progress survives a reload when the
 * browser allows storage, and quietly does not when it refuses.
 */
export function useQuest(): QuestController {
  const [stored] = useState(() => loadProgress())
  const [questId, setQuestId] = useState<QuestId>(
    () => questById(stored?.currentQuest)?.id ?? FIRST_QUEST_ID,
  )
  const [sealed, setSealed] = useState<QuestId[]>(() => knownIds(stored?.sealed))

  const quest: Quest = questById(questId) ?? QUESTS[0]

  useEffect(() => {
    saveProgress({ currentQuest: quest.id, sealed })
  }, [quest.id, sealed])

  const selectQuest = useCallback((id: QuestId) => {
    if (questById(id) === undefined) return
    setQuestId(id)
  }, [])

  const sealCurrent = useCallback(() => {
    setSealed((previous) =>
      previous.includes(quest.id) ? previous : [...previous, quest.id],
    )
    const following = questAfter(quest.id)
    if (following) setQuestId(following.id)
  }, [quest.id])

  return { quest, sealed, sealedCount: sealed.length, selectQuest, sealCurrent }
}
