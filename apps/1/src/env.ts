import { createEnv } from '@t3-oss/env-nextjs'
import { vercel } from '@t3-oss/env-nextjs/presets-zod'

import { authEnv } from '@a/auth/env'
import { string, enum as zenum, url } from 'zod/v4'

export const env = createEnv({
  client: {},
  experimental__runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV
  },
  extends: [authEnv(), vercel()],
  server: {
    AUTH_SECRET: string(),
    DB_URL: url(),
    S3_BUCKET: string(),
    S3_ENDPOINT: url()
  },
  shared: {
    NODE_ENV: zenum(['development', 'production', 'test']).default('development')
  },
  skipValidation: Boolean(process.env.CI) || process.env.npm_lifecycle_event === 'lint'
})
