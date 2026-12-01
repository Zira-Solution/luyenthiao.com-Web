import '@testing-library/jest-dom/vitest'
import React, { createContext, useContext } from 'react'
import { vi } from 'vitest'

import viMessages from './messages/vi.json'

interface FallbackIntlState {
  locale: string
  messages: Record<string, unknown>
}

const FallbackIntlContext = createContext<FallbackIntlState>({
  locale: 'vi',
  messages: viMessages,
})

vi.mock('next-intl', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-intl')>()
  return {
    ...actual,
    NextIntlClientProvider: ({
      locale = 'vi',
      messages = viMessages,
      children,
      ...rest
    }: React.ComponentProps<typeof actual.NextIntlClientProvider>) =>
      React.createElement(
        FallbackIntlContext.Provider,
        {
          value: {
            locale,
            messages: (messages ?? viMessages) as Record<string, unknown>,
          },
        },
        React.createElement(
          actual.NextIntlClientProvider,
          { locale, messages, ...rest } as never,
          children,
        ),
      ),
    useLocale: () => useContext(FallbackIntlContext).locale,
    useTranslations: ((namespace?: string) => {
      const ctx = useContext(FallbackIntlContext)
      return actual.createTranslator({
        locale: ctx.locale,
        messages: ctx.messages as typeof viMessages,
        namespace: namespace as never,
      })
    }) as typeof actual.useTranslations,
  }
})
