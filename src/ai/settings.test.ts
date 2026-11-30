import { describe, expect, it } from 'vitest'
import {
  EMPTY_MENTOR_SETTINGS,
  chatEndpoint,
  isConfigured,
  modelsEndpoint,
  normaliseBaseUrl,
} from './settings'

describe('normaliseBaseUrl', () => {
  it('keeps an https address and drops the trailing slash', () => {
    expect(normaliseBaseUrl('https://api.openai.com/v1/')).toBe('https://api.openai.com/v1')
  })

  it('gives a bare host https', () => {
    expect(normaliseBaseUrl('api.openai.com/v1')).toBe('https://api.openai.com/v1')
  })

  it('gives a model on this machine http, because that is what it speaks', () => {
    expect(normaliseBaseUrl('localhost:11434/v1')).toBe('http://localhost:11434/v1')
    expect(normaliseBaseUrl('http://127.0.0.1:11434/v1')).toBe('http://127.0.0.1:11434/v1')
  })

  it('refuses plain http to a remote host, which the browser would block anyway', () => {
    expect(normaliseBaseUrl('http://example.com/v1')).toBeNull()
  })

  it('refuses anything that is not http or https', () => {
    expect(normaliseBaseUrl('ftp://example.com')).toBeNull()
  })

  it('refuses an empty address', () => {
    expect(normaliseBaseUrl('')).toBeNull()
    expect(normaliseBaseUrl('   ')).toBeNull()
  })
})

describe('endpoints', () => {
  it('adds the chat path to a base', () => {
    expect(chatEndpoint('https://api.openai.com/v1')).toBe(
      'https://api.openai.com/v1/chat/completions',
    )
  })

  it('does not add it twice', () => {
    const full = 'https://api.openai.com/v1/chat/completions'
    expect(chatEndpoint(full)).toBe(full)
    expect(modelsEndpoint(full)).toBe('https://api.openai.com/v1/models')
  })

  it('asks for the model list beside the chat path', () => {
    expect(modelsEndpoint('https://api.openai.com/v1')).toBe('https://api.openai.com/v1/models')
  })
})

describe('isConfigured', () => {
  it('is false until both an address and a model are given', () => {
    expect(isConfigured(EMPTY_MENTOR_SETTINGS)).toBe(false)
    expect(isConfigured({ ...EMPTY_MENTOR_SETTINGS, baseUrl: 'https://x/v1' })).toBe(false)
    expect(isConfigured({ ...EMPTY_MENTOR_SETTINGS, baseUrl: 'https://x/v1', model: 'm' })).toBe(
      true,
    )
  })
})
