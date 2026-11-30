import {useState} from "react"
import * as React from "react"
import {authApi, userApi, type User} from "@/entities/user"
import {queryClient} from "@/shared/api/apiClient"


const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,32}$/

const ERROR_KEYS: Record<string, string> = {
  'Username already taken': 'profile.errors.taken',
  'Validation error': 'profile.errors.validation',
}

type Notice = { kind: 'success' | 'error', key: string }

/**
 * Профиль: смена имени пользователя (оно же логин для входа)
 */
export function useProfileSettings() {
  const { data: user } = userApi.useMe()
  const [username, setUsername] = useState(user?.username ?? '')
  const [isSaving, setIsSaving] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)

  const value = username.trim()
  const isValid = USERNAME_PATTERN.test(value)
  const isChanged = !!user && value !== user.username

  function handleChange(next: string) {
    setUsername(next)
    setNotice(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!isValid || !isChanged || isSaving) return

    setIsSaving(true)
    setNotice(null)
    try {
      const updated = await authApi.changeUsername(value)
      queryClient.setQueryData<User>(['me'], updated)
      // имя видно в участниках досок
      await queryClient.invalidateQueries(['board'])
      setUsername(updated.username)
      setNotice({ kind: 'success', key: 'profile.saved' })
    } catch (err) {
      const message = err instanceof Error ? err.message : ''
      setNotice({ kind: 'error', key: ERROR_KEYS[message] ?? 'profile.errors.generic' })
    } finally {
      setIsSaving(false)
    }
  }

  return {
    username,
    isValid,
    isChanged,
    isSaving,
    notice,
    handleChange,
    handleSubmit,
  }
}
