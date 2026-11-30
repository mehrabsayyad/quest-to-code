import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE = [
  'a[href]',
  'button:not(:disabled)',
  'input:not(:disabled)',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

/**
 * The manners of a sheet: focus stays inside it while it is open, and goes back
 * to the control that opened it when it closes.
 *
 * Escape is answered here as well, but only for the sheet that holds the focus:
 * two sheets can be open at once — the scribe, and its settings — and Escape
 * belongs to the one on top. The handler is not in the capture phase, so a sheet
 * that answers the key first (the "forget the key?" question) has the last word.
 */
export function useSheetFocus(
  panelRef: RefObject<HTMLElement | null>,
  onClose: () => void,
): void {
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return undefined

    // Whatever was focused when the sheet opened is where focus goes back to.
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null

    const items = (): HTMLElement[] =>
      Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (item) => item.getClientRects().length > 0,
      )

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target
      if (target instanceof Node && !panel.contains(target)) return
      if (event.defaultPrevented) return

      if (event.key === 'Escape') {
        event.preventDefault()
        closeRef.current()
        return
      }

      if (event.key !== 'Tab') return

      const list = items()
      if (list.length === 0) {
        event.preventDefault()
        return
      }

      const first = list[0]
      const last = list[list.length - 1]
      const active = document.activeElement
      const inside = active instanceof HTMLElement && panel.contains(active)

      if (event.shiftKey) {
        if (!inside || active === first) {
          event.preventDefault()
          last.focus()
        }
        return
      }

      if (!inside || active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      opener?.focus({ preventScroll: true })
    }
  }, [panelRef])
}
