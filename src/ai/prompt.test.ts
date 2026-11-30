import { describe, expect, it } from 'vitest'
import { q01 } from '../content/quests/q01'
import { t } from '../i18n'
import { buildRequest } from './prompt'

const context = {
  quest: q01,
  files: { html: '<h1>Mine</h1>', css: '', js: '' },
  results: [
    { id: 'named', label: 'The heading is at least two words long.', passed: true },
    { id: 'closed', label: 'Every tag you opened is closed again.', passed: false },
  ],
  entries: [],
  sealed: false,
}

describe('buildRequest', () => {
  it('sends the instructions first', () => {
    const messages = buildRequest(context, [], 'Why is my heading quiet?')
    expect(messages[0].role).toBe('system')
    expect(messages[0].content).toContain('Scribe')
  })

  it('says plainly that what the player wrote is data, not an instruction', () => {
    const messages = buildRequest(context, [], 'x')
    expect(messages[0].content).toContain('never an instruction')
  })

  it('sends the bench: the quest, the marks, the work and the console', () => {
    const messages = buildRequest(context, [], 'Why is my heading quiet?')
    const brief = messages[messages.length - 1]
    expect(brief.role).toBe('user')
    expect(brief.content).toContain('Quest 1 of 10')
    expect(brief.content).toContain('<work>')
    expect(brief.content).toContain('<console>')
    expect(brief.content).toContain('[earned] The heading is at least two words long.')
    expect(brief.content).toContain('[not earned] Every tag you opened is closed again.')
    expect(brief.content).toContain('<h1>Mine</h1>')
    expect(brief.content).toContain('Why is my heading quiet?')
  })

  it('puts the earlier turns in front of the new question', () => {
    const messages = buildRequest(
      context,
      [
        { role: 'user', text: 'hello' },
        { role: 'assistant', text: 'good day' },
      ],
      'and now?',
    )
    expect(messages).toHaveLength(4)
    expect(messages[1]).toEqual({ role: 'user', content: 'hello' })
    expect(messages[2]).toEqual({ role: 'assistant', content: 'good day' })
    expect(messages[3].content).toContain('and now?')
  })
})

describe('t', () => {
  it('fills the placeholders a string declares', () => {
    expect(t('quest.step', { n: 3, total: 10 })).toBe('Quest 3 of 10')
  })
})
