// @vitest-environment jsdom
/** Catalog extraction preserves both creation paths, menu dismissal, and search callbacks. */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { CatalogSearch, CreationActions } from '../src/client/CatalogActions.tsx'

afterEach(cleanup)
const labels = { create: 'Create fixture', method: 'Choose fixture method', chat: 'Ask fixture agent', manual: 'Edit fixture manually' }

it('opens the manual editor directly when no agent handoff is available', () => {
  const manual = vi.fn()
  render(<CreationActions labels={labels} onAskAgent={undefined} onManual={manual} />)
  fireEvent.click(screen.getByRole('button', { name: labels.create }))
  expect(manual).toHaveBeenCalledExactlyOnceWith(null)
  expect(screen.queryByRole('button', { name: labels.method })).toBeNull()
})

it('keeps primary and menu agent actions separate from manual focus restoration', async () => {
  const manual = vi.fn()
  const agent = vi.fn()
  render(<CreationActions labels={labels} onAskAgent={agent} onManual={manual} />)
  fireEvent.click(screen.getByRole('button', { name: labels.create }))
  expect(agent).toHaveBeenCalledTimes(1)
  const trigger = screen.getByRole('button', { name: labels.method })
  fireEvent.click(trigger)
  fireEvent.click(await screen.findByRole('menuitem', { name: labels.chat }))
  expect(agent).toHaveBeenCalledTimes(2)
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  fireEvent.click(trigger)
  fireEvent.click(await screen.findByRole('menuitem', { name: labels.manual }))
  expect(manual).toHaveBeenCalledExactlyOnceWith(trigger)
  expect(agent).toHaveBeenCalledTimes(2)
})

it('dismisses the method menu without starting either creation path', async () => {
  const manual = vi.fn()
  const agent = vi.fn()
  render(<CreationActions labels={labels} onAskAgent={agent} onManual={manual} />)
  const trigger = screen.getByRole('button', { name: labels.method })
  fireEvent.click(trigger)
  fireEvent.keyDown(await screen.findByRole('menu'), { key: 'Escape' })
  await waitFor(() => { expect(trigger.getAttribute('aria-expanded')).toBe('false') })
  expect(agent).not.toHaveBeenCalled()
  expect(manual).not.toHaveBeenCalled()
})

it('keeps search input and clear callbacks controlled by the owning catalog', () => {
  const change = vi.fn()
  const copy = { label: 'Find fixture', placeholder: 'Search fixture', clear: 'Clear fixture' }
  const view = render(<CatalogSearch value="" labels={copy} onChange={change} />)
  expect(screen.queryByRole('button', { name: copy.clear })).toBeNull()
  fireEvent.change(screen.getByRole('searchbox', { name: copy.label }), { target: { value: 'query' } })
  expect(change).toHaveBeenLastCalledWith('query')
  view.rerender(<CatalogSearch value="query" labels={copy} onChange={change} />)
  fireEvent.click(screen.getByRole('button', { name: copy.clear }))
  expect(change).toHaveBeenLastCalledWith('')
})
