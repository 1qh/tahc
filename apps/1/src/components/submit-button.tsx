'use client'

import type { ReactNode } from 'react'

import { Button } from '@a/ui/button'
import { Spinner } from '@a/ui/spinner'
import { useFormStatus } from 'react-dom'

export const SubmitButton = ({ children, isSuccessful }: { children: ReactNode; isSuccessful: boolean }) => {
  const { pending } = useFormStatus()
  return (
    <Button
      aria-disabled={pending || isSuccessful}
      className='w-full'
      disabled={pending || isSuccessful}
      type={pending ? 'button' : 'submit'}>
      {pending || isSuccessful ? <Spinner /> : null}
      {children}
    </Button>
  )
}
