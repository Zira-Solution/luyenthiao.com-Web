import { cookies } from 'next/headers'
import { getRequestConfig } from 'next-intl/server'

import { CLIENT_MESSAGES, LOCALE_COOKIE_NAME, parseSiteLocale } from '@/lib/i18n-messages'

export default getRequestConfig(async () => {
  const cookieStore = await cookies()
  const locale = parseSiteLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value)
  return {
    locale,
    messages: CLIENT_MESSAGES[locale],
    timeZone: 'Asia/Ho_Chi_Minh',
  }
})
