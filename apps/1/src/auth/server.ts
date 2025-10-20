import { initAuth } from '@a/auth'
import { headers } from 'next/headers'
import { cache } from 'react'

export const auth = initAuth()

export const getSession = cache(
  async () =>
    (
      await auth.api.getSession({
        headers: await headers(),
        returnHeaders: true
      })
    ).response
)
