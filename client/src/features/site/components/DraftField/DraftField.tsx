import type * as React from "react"
import {useDraft} from "../../utils/useDraft.ts"


interface DraftFieldProps {
  value: string
  onCommit: (value: string) => void
  normalize?: (value: string) => string
  /** пустое значение не сохраняется (например, название) */
  required?: boolean
  multiline?: boolean
  className?: string
  placeholder?: string
  'aria-label'?: string
  type?: string
}

/**
 * Поле панели сайта: сохраняет на blur и Enter (в многострочном Shift+Enter — перенос), Escape — отмена
 */
export function DraftField({ value, onCommit, normalize, required, multiline, className, placeholder, type, ...rest }: DraftFieldProps) {
  const { draft, setDraft, onFocus, onBlur, reset } = useDraft(
    value,
    next => { if (!required || next) onCommit(next) },
    normalize,
  )

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      reset()
      requestAnimationFrame(() => (e.target as HTMLElement).blur())
    }
    if (e.key === 'Enter' && !(multiline && e.shiftKey) && !e.nativeEvent.isComposing) {
      e.preventDefault()
      e.currentTarget.blur()
    }
  }

  function handleBlur() {
    onBlur()
    if (required && !draft.trim()) reset()
  }

  const props = {
    className,
    placeholder,
    value: draft,
    onFocus,
    onBlur: handleBlur,
    onKeyDown: handleKeyDown,
    'aria-label': rest['aria-label'],
  }

  return multiline
    ? <textarea {...props} onChange={e => setDraft(e.target.value)} rows={3} />
    : <input {...props} type={type ?? 'text'} onChange={e => setDraft(e.target.value)} autoComplete="off" />
}
