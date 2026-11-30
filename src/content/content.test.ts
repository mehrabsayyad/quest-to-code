import { describe, expect, it } from 'vitest'
import { QUESTS, TOTAL_QUESTS, questAfter, questById } from './quests'
import { QUEST_IDS } from './quests/types'
import { THRESHOLD, THRESHOLD_DRAFT_ID, THRESHOLD_STARTER } from './threshold'

describe('the ten quests', () => {
  it('are the ids the type promises, in order', () => {
    expect(QUESTS.map((quest) => quest.id)).toEqual([...QUEST_IDS])
    expect(TOTAL_QUESTS).toBe(QUEST_IDS.length)
  })

  it('are numbered from one, with nothing skipped', () => {
    QUESTS.forEach((quest, index) => {
      expect(quest.number).toBe(index + 1)
    })
  })

  it('each carry the writing a player needs', () => {
    for (const quest of QUESTS) {
      expect(quest.title.length).toBeGreaterThan(0)
      expect(quest.story.length).toBeGreaterThan(0)
      expect(quest.lesson.length).toBeGreaterThan(0)
      expect(quest.task.length).toBeGreaterThan(0)
      expect(quest.hints.length).toBeGreaterThan(0)
      expect(quest.checks.length).toBeGreaterThan(0)
      expect(quest.starter.html.length).toBeGreaterThan(0)
    }
  })

  it('do not share a seal, so no two quests claim one reward', () => {
    const seals = QUESTS.map((quest) => quest.seal)
    expect(new Set(seals).size).toBe(seals.length)
  })

  it('stop after the tenth', () => {
    const last = QUESTS[QUESTS.length - 1]
    expect(questAfter(last.id)).toBeNull()
    expect(questAfter(QUESTS[0].id)?.id).toBe(QUESTS[1].id)
  })

  it('are found by id, and by nothing else', () => {
    expect(questById('q03')?.number).toBe(3)
    expect(questById('q99')).toBeUndefined()
    expect(questById(3)).toBeUndefined()
  })
})

describe('the threshold', () => {
  it('is five steps, each with exactly one mark', () => {
    expect(THRESHOLD).toHaveLength(5)
    for (const step of THRESHOLD) {
      expect(step.checks).toHaveLength(1)
      expect(step.title.length).toBeGreaterThan(0)
      expect(step.lesson.length).toBeGreaterThan(0)
      expect(step.task.length).toBeGreaterThan(0)
      expect(step.hint.length).toBeGreaterThan(0)
    }
  })

  it('keeps its steps apart and away from the quests', () => {
    const ids = THRESHOLD.map((step) => step.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).not.toContain('q01')
    expect(THRESHOLD_DRAFT_ID).not.toBe('q01')
  })

  it('starts on a page that runs as it is', () => {
    expect(THRESHOLD_STARTER.html).toContain('<h1>')
    expect(THRESHOLD_STARTER.js.length).toBeGreaterThan(0)
  })
})
