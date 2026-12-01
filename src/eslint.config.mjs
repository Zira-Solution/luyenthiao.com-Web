import tsPlugin from '@typescript-eslint/eslint-plugin'
import nextConfig from 'eslint-config-next'
import * as importX from 'eslint-plugin-import-x'

const eslintConfig = [
  ...nextConfig,
  // prebuilt planet bundles (minified, generated outside this app)
  { ignores: ['public/planets/**'] },
  {
    plugins: { 'import-x': importX, '@typescript-eslint': tsPlugin },
    rules: {
      'import-x/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
      'import-x/no-duplicates': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
]

export default eslintConfig
