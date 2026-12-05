'use client'

import { useEffect, useRef } from 'react'

/**
 * Guards an editor screen against accidental tab close/reload when dirty (`beforeunload`)
 * and binds Ctrl+S / Cmd+S to trigger save cleanly without opening the browser Save dialog.
 */
export function useAdminEditorGuards(options: {
  dirty: boolean
  onSave: () => void
  canSave?: boolean
}): void {
  const { dirty, onSave, canSave = true } = options
  const onSaveRef = useRef(onSave)

  useEffect(() => {
    onSaveRef.current = onSave
  }, [onSave])

  useEffect(() => {
    if (!dirty) return
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [dirty])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        if (canSave) {
          onSaveRef.current()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [canSave])
}
