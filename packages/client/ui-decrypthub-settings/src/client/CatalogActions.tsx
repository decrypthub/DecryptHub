/** Shared product-catalog actions and search preserve each caller's copy and focus target. */
import { useRef, useState } from 'react'
import clsx from 'clsx'
import {
  Button, Input, Menu, MenuItemButton, ReferenceIconRegular,
  IconChevronDownOutlineRegular, IconCloseOutlineRegular, IconEditOutlineRegular,
  IconPlusOutlineRegular, IconSearchOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import css from './Page.module.css'

interface CreationProps {
  labels: { create: string; method: string; chat: string; manual: string }
  onAskAgent: (() => void) | undefined
  onManual: (trigger: HTMLButtonElement | null) => void
}

/**
 * Render the shared creation menu without changing the manual editor's return-focus target.
 * @param props - localized labels and the two supported creation paths.
 * @returns the primary action and optional method menu.
 */
export function CreationActions({ labels, onAskAgent, onManual }: CreationProps) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const primary = (): void => {
    if (onAskAgent === undefined) onManual(null)
    else onAskAgent()
  }
  return <span role="group" aria-label={labels.create} className={css.createGroup}>
    <Button onClick={primary} icon={<IconPlusOutlineRegular size={13} />}
      className={clsx(css.headerAction, onAskAgent !== undefined && css.createPrimary)}
      variant="primary" size="sm">{labels.create}</Button>
    {onAskAgent !== undefined && <Menu open={open} onClose={() => { setOpen(false) }}
      align="end" portal autoFocus listClassName={css.createMenu}
      anchor={<Button ref={trigger} className={css.createMore} size="sm" variant="primary"
        aria-label={labels.method} aria-haspopup="menu" aria-expanded={open}
        onClick={() => { setOpen(value => !value) }}><IconChevronDownOutlineRegular size={12} /></Button>}>
      <MenuItemButton icon={<ReferenceIconRegular kind="session" size={14} />}
        onSelect={() => { setOpen(false); onAskAgent() }}>{labels.chat}</MenuItemButton>
      <MenuItemButton icon={<IconEditOutlineRegular size={14} />}
        onSelect={() => { setOpen(false); onManual(trigger.current) }}>{labels.manual}</MenuItemButton>
    </Menu>}
  </span>
}

/**
 * Render the catalog's existing search field and conditional clear action.
 * @param props - current query, localized copy and query replacement.
 * @returns the unchanged search wrapper and input.
 */
export function CatalogSearch({ value, labels, onChange }: {
  value: string
  labels: { label: string; placeholder: string; clear: string }
  onChange: (value: string) => void
}) {
  return <div className={css.searchTools}><div className={css.searchField}>
    <Input value={value} onChange={(event) => { onChange(event.target.value) }} type="search"
      aria-label={labels.label} placeholder={labels.placeholder} icon={<IconSearchOutlineRegular />} />
    {value !== '' && <Button onClick={() => { onChange('') }} aria-label={labels.clear}
      size="sm" className={css.searchClear}><IconCloseOutlineRegular /></Button>}
  </div></div>
}
