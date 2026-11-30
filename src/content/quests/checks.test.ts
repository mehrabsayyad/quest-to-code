import { describe, expect, it } from 'vitest'
import {
  classStyleValue,
  countWords,
  cssRules,
  selectorClasses,
  styleValue,
  unclosedTags,
} from './checks'

describe('unclosedTags', () => {
  it('passes a page whose tags are closed', () => {
    expect(unclosedTags('<h1>The keep</h1>\n<p>Quiet.</p>')).toEqual([])
  })

  it('names the tag that was left open', () => {
    expect(unclosedTags('<h1>The keep')).toEqual(['h1'])
  })

  it('ignores the tags that never close', () => {
    expect(unclosedTags('<p>one<br>two</p>')).toEqual([])
    expect(unclosedTags('<img src="a.png" />')).toEqual([])
  })
})

describe('cssRules', () => {
  it('reads a rule and its declaration', () => {
    const rules = cssRules('body { color: red }')
    expect(rules).toHaveLength(1)
    expect(rules[0].selector).toBe('body')
    expect(styleValue(rules, 'body', 'color')).toBe('red')
  })

  it('finds a rule written inside a media query', () => {
    const rules = cssRules('@media (min-width: 40rem) {\n  body { color: blue }\n}')
    expect(styleValue(rules, 'body', 'color')).toBe('blue')
  })

  it('takes any selector of a list', () => {
    const rules = cssRules('h1, h2 { color: green }')
    expect(styleValue(rules, 'h2', 'color')).toBe('green')
  })

  it('does not confuse background with background-color', () => {
    const rules = cssRules('body { background-color: #fff }')
    expect(styleValue(rules, 'body', 'background-color')).toBe('#fff')
    expect(styleValue(rules, 'body', 'background')).toBeNull()
  })

  it('finds the rule that paints a class', () => {
    const rules = cssRules('.card { padding: 1rem }')
    expect(classStyleValue(rules, 'card', 'padding')).toBe('1rem')
    expect(selectorClasses(rules)).toEqual(['card'])
  })

  it('ignores a rule that is commented out', () => {
    const rules = cssRules('/* body { color: red } */\np { color: black }')
    expect(styleValue(rules, 'body', 'color')).toBeNull()
    expect(styleValue(rules, 'p', 'color')).toBe('black')
  })
})

describe('countWords', () => {
  it('counts words, not spaces', () => {
    expect(countWords('  the gate of the keep ')).toBe(5)
    expect(countWords('   ')).toBe(0)
    expect(countWords('')).toBe(0)
  })
})
