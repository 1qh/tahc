import { defineConfig } from 'eslint/config'

import { baseConfig, restrictEnvAccess } from '@a/eslint-config/base'
import { nextjsConfig } from '@a/eslint-config/nextjs'
import { reactConfig } from '@a/eslint-config/react'

export default defineConfig({ ignores: ['.next/**'] }, baseConfig, reactConfig, nextjsConfig, restrictEnvAccess)
