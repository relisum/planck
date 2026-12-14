import type {Subtask} from "@/entities/task"
import {useEffect, useRef} from "react"
import type * as React from "react"
import gsap from "gsap"
import {useTranslation} from "react-i18next"
import subtasksStyles from '@/shared/styles/subtasks.module.sass'
import clsx from "clsx"


interface SubtaskItemProps {
  subtask: Subtask
  onToggle: (id: string, done: boolean) => void
  onTextChange: (id: string, text: string, immediate?: boolean) => void
  onDelete: (id: string) => void
}

export function SubtaskItem({ subtask, onToggle, onTextChange, onDelete }: SubtaskItemProps) {
  const { t } = useTranslation()
  const itemRef = useRef<HTMLLIElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)

  function handleToggle() {
    onToggle(subtask.id, !subtask.done)

    if (!subtask.done) {
      gsap.to(textRef.current, {
        textDecoration: 'line-through',
        duration: 0.2,
      })
    } else {
      gsap.to(textRef.current, {
        textDecoration: 'none',
        duration: 0.2,
      })
    }
  }

  function handleDelete() {
    gsap.to(itemRef.current, {
      opacity: 0,
      height: 0,
      marginBottom: 0,
      duration: 0.2,
      ease: 'power2.in',
      onComplete: () => onDelete(subtask.id),
    })
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLSpanElement>) {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    e.currentTarget.blur()
  }

  function handleBlur(e: React.FocusEvent<HTMLSpanElement>) {
    const text = e.currentTarget.textContent?.trim() ?? ''
    // пустую подзадачу не сохраняем — возвращаем прежний текст
    if (!text) {
      e.currentTarget.textContent = subtask.content
      onTextChange(subtask.id, '')
      return
    }
    if (text !== e.currentTarget.textContent) e.currentTarget.textContent = text
    if (text !== subtask.content) onTextChange(subtask.id, text, true)
  }

  useEffect(() => {
    if (textRef.current) {
      textRef.current.textContent = subtask.content
    }
  }, [subtask.id])

  useEffect(() => {
    gsap.fromTo(
      itemRef.current,
      {
        opacity: 0,
        height: 0,
        marginBottom: 0
      },
      {
        opacity: 1,
        height: 'auto',
        marginBottom: '',
        duration: 0.2,
        ease: 'power2.out'
      }
    )
  }, [])

  return (
    <li ref={itemRef} className={subtasksStyles.item}>
      <button
        className={clsx(
          subtasksStyles.checkbox,
          subtask.done ? subtasksStyles.checkboxDone : ''
        )}
        onClick={handleToggle}
        aria-label={subtask.done ? t('board.subtasks.cancel') : t('board.subtasks.complete')}
      >
        {subtask.done && (
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M1.5 5l2.5 2.5 4.5-4.5" />
          </svg>
        )}
      </button>

      <span
        ref={textRef}
        className={subtasksStyles.subtaskContent}
        style={{ textDecoration: subtask.done ? 'line-through' : 'none', opacity: subtask.done ? 0.5 : 1 }}
        contentEditable
        suppressContentEditableWarning
        onInput={e => onTextChange(subtask.id, e.currentTarget.textContent ?? '')}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
      />

      <button className={subtasksStyles.delete} onClick={handleDelete}>
        <svg width="8" height="8" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round">
          <path d="M1 1l12 12M13 1L1 13" />
        </svg>
      </button>
    </li>
  )
}