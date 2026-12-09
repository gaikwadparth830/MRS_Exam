import { useCallback, useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react'

export type FormEntryShortcutHandlers = {
  enabled?: boolean
  canNew?: boolean
  canSave?: boolean
  canEdit?: boolean
  canUndo?: boolean
  canDelete?: boolean
  canNavigate?: boolean
  onNew: () => void
  onSave: () => void
  onEdit: () => void
  onUndo: () => void
  onDelete: () => void
  onFirst: () => void
  onPrev: () => void
  onNext: () => void
  onLast: () => void
  onSearch: () => void
  /** Form fields container — used for Enter-to-next-field. */
  containerRef?: RefObject<HTMLElement | null>
}

const isTypingTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.isContentEditable) return true
  if (target.closest('[contenteditable="true"]')) return true
  if (target.getAttribute('role') === 'combobox') return true
  return Boolean(target.closest('.MuiInputBase-root'))
}

/** Only treat visible/open dialogs or modals as blocking. */
const overlayBlocksShortcuts = (): boolean => {
  const modals = document.querySelectorAll<HTMLElement>('.MuiModal-root')
  for (const modal of modals) {
    if (modal.getAttribute('aria-hidden') === 'true') continue
    const style = window.getComputedStyle(modal)
    if (style.display === 'none' || style.visibility === 'hidden') continue
    return true
  }

  const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"]')
  for (const dialog of dialogs) {
    if (dialog.getAttribute('aria-hidden') === 'true') continue
    if (dialog.closest('.MuiModal-root[aria-hidden="true"]')) continue
    const style = window.getComputedStyle(dialog)
    if (style.display === 'none' || style.visibility === 'hidden') continue
    const rect = dialog.getBoundingClientRect()
    if (rect.width < 2 || rect.height < 2) continue
    return true
  }

  return false
}

const autocompleteOpen = (target: HTMLElement): boolean =>
  Boolean(
    target.closest('.MuiAutocomplete-root')
    && document.querySelector('.MuiAutocomplete-popper'),
  )

const stop = (event: { preventDefault(): void; stopPropagation(): void }) => {
  event.preventDefault()
  event.stopPropagation()
}

/** Focus next `[data-form-entry-field]` control inside container. Returns false if already last. */
export const focusNextFormEntryField = (
  current: HTMLElement,
  container: HTMLElement,
): boolean => {
  const nodes = Array.from(
    container.querySelectorAll<HTMLElement>('[data-form-entry-field]'),
  ).filter((el) => {
    if (el.getAttribute('disabled') != null) return false
    if (el.getAttribute('aria-disabled') === 'true') return false
    const style = window.getComputedStyle(el)
    if (style.visibility === 'hidden' || style.display === 'none') return false
    return true
  })

  const index = nodes.findIndex((el) => el === current || el.contains(current))
  if (index < 0) return false
  if (index >= nodes.length - 1) return false

  const next = nodes[index + 1]
  const focusable =
    next.matches('input, textarea, select, button, [tabindex]')
      ? next
      : next.querySelector<HTMLElement>('input, textarea, select, [tabindex]:not([tabindex="-1"])')
  ;(focusable ?? next).focus()
  return true
}

/** Focus the Marathi name field (after New / Save). Retries until the field is enabled. */
export const focusFormEntryName = (container: HTMLElement | null | undefined) => {
  if (!container) return

  const tryFocus = (): boolean => {
    const el =
      container.querySelector<HTMLElement>('input[data-form-entry-focus="name"], textarea[data-form-entry-focus="name"]')
      ?? container.querySelector<HTMLElement>('[data-form-entry-focus="name"]')
      ?? container.querySelector<HTMLElement>('[data-form-entry-field="name"] input, [data-form-entry-field="name"] textarea')
      ?? container.querySelector<HTMLElement>('[data-form-entry-field="name"]')
    if (!el) return false

    const focusable =
      (el.matches('input, textarea') ? el : el.querySelector<HTMLElement>('input, textarea')) ?? el
    if (
      (focusable instanceof HTMLInputElement || focusable instanceof HTMLTextAreaElement)
      && focusable.disabled
    ) {
      return false
    }

    focusable.focus()
    if (focusable instanceof HTMLInputElement || focusable instanceof HTMLTextAreaElement) {
      const len = focusable.value.length
      try {
        focusable.setSelectionRange(len, len)
      } catch {
        /* ignore unsupported selection */
      }
    }
    return document.activeElement === focusable || focusable.contains(document.activeElement)
  }

  if (tryFocus()) return
  requestAnimationFrame(() => {
    if (tryFocus()) return
    window.setTimeout(() => {
      tryFocus()
    }, 50)
  })
}

type AnyKeyEvent = KeyboardEvent | ReactKeyboardEvent

const runShortcut = (event: AnyKeyEvent, h: FormEntryShortcutHandlers): boolean => {
  if (h.enabled === false) return false
  if (overlayBlocksShortcuts()) return false

  const native = 'nativeEvent' in event ? event.nativeEvent : event
  const target = (native.target ?? event.target) as HTMLElement | null
  const mod = event.ctrlKey || event.metaKey
  const alt = event.altKey
  const code = event.code
  const key = event.key

  // Save: Ctrl+S | Alt+S | Ctrl+Enter
  if ((mod && (code === 'KeyS' || key.toLowerCase() === 's'))
    || (alt && !mod && (code === 'KeyS' || key.toLowerCase() === 's'))
    || (mod && key === 'Enter')) {
    stop(event)
    if (h.canSave !== false) h.onSave()
    else if (h.canEdit !== false) h.onEdit()
    return true
  }

  // New: F2 | Alt+N | Ctrl+N
  if (key === 'F2'
    || (alt && !mod && (code === 'KeyN' || key.toLowerCase() === 'n'))
    || (mod && (code === 'KeyN' || key.toLowerCase() === 'n'))) {
    stop(event)
    if (h.canNew !== false) h.onNew()
    return true
  }

  // Update/Edit: Ctrl+E | Alt+E | F4
  if (key === 'F4'
    || (mod && (code === 'KeyE' || key.toLowerCase() === 'e'))
    || (alt && !mod && (code === 'KeyE' || key.toLowerCase() === 'e'))) {
    stop(event)
    if (h.canEdit !== false) h.onEdit()
    return true
  }

  // Delete: Ctrl+Delete only
  if (mod && key === 'Delete') {
    stop(event)
    if (h.canDelete !== false) h.onDelete()
    return true
  }

  // Search: F3 | Alt+F
  if (key === 'F3' || (alt && !mod && (code === 'KeyF' || key.toLowerCase() === 'f'))) {
    stop(event)
    h.onSearch()
    return true
  }

  if (key === 'Escape') {
    if (h.canUndo === false) return false
    stop(event)
    h.onUndo()
    return true
  }

  if (alt && (key === 'ArrowLeft' || key === 'ArrowRight')) {
    stop(event)
    if (h.canNavigate === false) return true
    if (key === 'ArrowLeft') h.onPrev()
    else h.onNext()
    return true
  }

  if (alt && (key === 'Home' || key === 'End')) {
    stop(event)
    if (h.canNavigate === false) return true
    if (key === 'Home') h.onFirst()
    else h.onLast()
    return true
  }

  if (!mod && !alt && (key === 'PageUp' || key === 'PageDown') && !isTypingTarget(target)) {
    stop(event)
    if (h.canNavigate === false) return true
    if (key === 'PageUp') h.onPrev()
    else h.onNext()
    return true
  }

  if (!mod && !alt && key === 'Enter' && target) {
    if (event.defaultPrevented) return false
    if (target.tagName === 'TEXTAREA' || target.tagName === 'BUTTON') return false
    if (target.closest('button, [role="button"]')) return false
    if (target.closest('[data-skip-enter-advance]')) return false
    if (autocompleteOpen(target)) return false
    if (!isTypingTarget(target) && target.getAttribute('type') !== 'radio') return false

    const container = h.containerRef?.current
    if (!container || !container.contains(target)) return false

    stop(event)
    const moved = focusNextFormEntryField(target, container)
    if (!moved) {
      if (h.canSave !== false) h.onSave()
      else if (h.canEdit !== false) h.onEdit()
    }
    return true
  }

  return false
}

/**
 * Keyboard shortcuts for high-volume Form Entry (all exams).
 * Returns onKeyDownCapture to bind on the form Card (reliable), and also
 * listens on window in capture phase for keys when focus is elsewhere on the page.
 */
export const useFormEntryShortcuts = (handlers: FormEntryShortcutHandlers) => {
  const ref = useRef(handlers)
  ref.current = handlers

  const onKeyDownCapture = useCallback((event: ReactKeyboardEvent) => {
    runShortcut(event, ref.current)
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      runShortcut(event, ref.current)
    }
    window.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('keydown', onKeyDown, true)
    ;(window as unknown as { __mrsFormEntryShortcuts?: boolean }).__mrsFormEntryShortcuts = true
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('keydown', onKeyDown, true)
      ;(window as unknown as { __mrsFormEntryShortcuts?: boolean }).__mrsFormEntryShortcuts = false
    }
  }, [])

  return { onKeyDownCapture }
}
