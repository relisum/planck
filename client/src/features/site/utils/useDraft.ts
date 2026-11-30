import {useEffect, useRef, useState} from "react"


/**
 * Черновик поля: сохраняется на blur, а пока поле в фокусе — не перетирается
 * обновлениями от других участников
 */
export function useDraft(value: string, onCommit: (value: string) => void, normalize?: (value: string) => string) {
  const [draft, setDraft] = useState(value)
  const isFocused = useRef(false)

  useEffect(() => {
    if (!isFocused.current) setDraft(value)
  }, [value])

  function commit() {
    const next = normalize ? normalize(draft) : draft.trim()
    if (next !== draft) setDraft(next)
    if (next !== value) onCommit(next)
  }

  return {
    draft,
    setDraft,
    onFocus: () => { isFocused.current = true },
    onBlur: () => { isFocused.current = false; commit() },
    commit,
    reset: () => setDraft(value),
  }
}
