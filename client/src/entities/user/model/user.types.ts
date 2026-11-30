export interface User {
  id: string
  username: string
  hasPassword: boolean
  /** Количество привязанных passkey */
  passkeys: number
}
