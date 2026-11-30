import {useTranslation} from "react-i18next"
import {useProfileSettings} from "../../utils/useProfileSettings.ts"
import securitySettingsStyles from '../SecuritySettings/securitySettings.module.sass'


/**
 * Содержимое настроек профиля: имя пользователя (показывается в модальном окне)
 */
export function ProfileSettings() {
  const { t } = useTranslation()
  const { username, isValid, isChanged, isSaving, notice, handleChange, handleSubmit } = useProfileSettings()

  return (
    <div className={securitySettingsStyles.container}>
      <form className={securitySettingsStyles.section} onSubmit={handleSubmit}>
        <span className={securitySettingsStyles.title}>{t('profile.username')}</span>
        <p className={securitySettingsStyles.hint}>{t('profile.username-hint')}</p>
        <input
          className={securitySettingsStyles.input}
          value={username}
          onChange={e => handleChange(e.target.value)}
          aria-label={t('profile.username')}
          aria-invalid={!isValid}
          autoComplete="username"
          spellCheck={false}
        />
        <button
          className={securitySettingsStyles.button}
          type="submit"
          disabled={!isValid || !isChanged || isSaving}
        >
          {t('profile.save')}
        </button>
      </form>

      {notice && (
        <p
          className={notice.kind === 'error' ? securitySettingsStyles.error : securitySettingsStyles.success}
          role={notice.kind === 'error' ? 'alert' : 'status'}
        >
          {t(notice.key)}
        </p>
      )}
    </div>
  )
}
