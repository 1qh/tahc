import { defineConfig } from 'eslint/config'

import { baseConfig } from '@a/eslint-config/base'

export default defineConfig({ ignores: ['dist/**'] }, baseConfig)
