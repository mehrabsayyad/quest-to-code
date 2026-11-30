import { describe, expect, it } from 'vitest'
import { instrumentLoops } from './loopGuard'

describe('instrumentLoops', () => {
  it('leaves code with no loop untouched', () => {
    const source = 'let turns = 0\n'
    const result = instrumentLoops(source)
    expect(result.ok).toBe(true)
    expect(result.loops).toBe(0)
    expect(result.code).toBe(source)
  })

  it('guards the body of a while loop', () => {
    const result = instrumentLoops('while (true) {\n  turns = turns + 1\n}')
    expect(result.ok).toBe(true)
    expect(result.loops).toBe(1)
    expect(result.code).toContain('__qtc.step();')
  })

  it('wraps a body with no braces, so the guard cannot change what repeats', () => {
    const result = instrumentLoops('while (true) turns = turns + 1')
    expect(result.loops).toBe(1)
    expect(result.code).toContain('{__qtc.step();')
  })

  it('finds a for...of loop', () => {
    const result = instrumentLoops('for (const deed of deeds) {\n  console.log(deed)\n}')
    expect(result.loops).toBe(1)
  })

  it('never mistakes a loop inside a string for a loop', () => {
    expect(instrumentLoops('const spell = "while (true) {}"').loops).toBe(0)
  })

  it('keeps the line numbers the browser reports', () => {
    const source = 'let a = 1\nwhile (true) {\n  a = a + 1\n}\n'
    const result = instrumentLoops(source)
    expect(result.code.split('\n')).toHaveLength(source.split('\n').length)
  })

  it('adds the rethrow to a catch, so a player cannot swallow the guard', () => {
    const result = instrumentLoops('try {\n  go()\n} catch (error) {\n  stay()\n}')
    expect(result.tryGuards).toBe(1)
    expect(result.code).toContain('__qtc.rethrowIfHalted(error);')
  })

  it('hands the source back untouched when it cannot be parsed', () => {
    const source = 'const broken = ('
    const result = instrumentLoops(source)
    expect(result.ok).toBe(false)
    expect(result.code).toBe(source)
    expect(result.parseError).toBeDefined()
  })
})
