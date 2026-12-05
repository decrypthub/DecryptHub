import { describe, expect, it } from 'vitest'
import { SERVER_NAME_PATTERN, assertTemplateSyntax } from '../src/index.ts'
import { SERVER_NAME_PATTERN as internalNamePattern } from '../src/config.ts'
import { assertTemplateSyntax as internalTemplateSyntax } from '../src/templates.ts'

describe('package entry validation helpers', () => {
  it('exports the shared server-name validation without a source subpath', () => {
    expect(SERVER_NAME_PATTERN).toBe(internalNamePattern)
    expect(SERVER_NAME_PATTERN.test('custom_server-1')).toBe(true)
    expect(SERVER_NAME_PATTERN.test('invalid/server')).toBe(false)
  })

  it('exports the shared credential-template validation and preserves rejection', () => {
    expect(assertTemplateSyntax).toBe(internalTemplateSyntax)
    expect(() => assertTemplateSyntax('Bearer ${credential:custom_token}', 'headers.Authorization')).not.toThrow()
    expect(() => assertTemplateSyntax('${environment:custom_token}', 'headers.Authorization')).toThrow('headers.Authorization')
  })
})
