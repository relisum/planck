import { useEffect, useRef } from "react"
import type * as React from "react"
import gsap from "gsap"
import {useTranslation} from "react-i18next"
import taskEditorStyles from './taskEditor.module.sass'


interface TaskEditorProps {
  value: string
  onChange: (value: string) => void
  /** Enter / потеря фокуса — сохранить сразу */
  onCommit: () => void
}

export function TaskEditor({ value, onChange, onCommit }: TaskEditorProps) {
  const { t } = useTranslation()
  const ref = useRef<HTMLTextAreaElement>(null)
  const prevHeight = useRef<number>(0)

  // Enter сохраняет и снимает фокус, Shift+Enter — перенос строки
  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    e.preventDefault()
    e.currentTarget.blur()
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return

    el.style.height = '3.25rem'
    const targetHeight = el.scrollHeight

    el.style.height = `${prevHeight.current || targetHeight}px`

    gsap.to(el, {
      height: targetHeight,
      duration: 0.2,
      ease: 'power2.out',
      onUpdate: () => {
        el.scrollTop = 0
      },
      onComplete: () => {
        prevHeight.current = targetHeight
      }
    })
  }, [value])

  return (
    <textarea
      ref={ref}
      name={"task-description"}
      autoComplete={'off'}
      className={taskEditorStyles.textarea}
      placeholder={t('board.task.description')}
      value={value}
      rows={4}
      onChange={e => onChange(e.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={onCommit}
    />
  )
}