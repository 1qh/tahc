import type { ReactNode } from 'react'

import { Input } from '@a/ui/input'
import Form from 'next/form'

export const AuthForm = ({
  action,
  children,
  defaultEmail = '',
  showNameField = false
}: {
  action: NonNullable<((formData: FormData) => Promise<void> | void) | string | undefined>
  children: ReactNode
  defaultEmail?: string
  showNameField?: boolean
}) => (
  <Form action={action} className='flex h-screen w-full'>
    <div className='m-auto w-64 space-y-3'>
      {showNameField ? <Input autoFocus name='name' placeholder='Your name' required type='text' /> : null}
      <Input
        autoComplete='email'
        autoFocus={!showNameField}
        defaultValue={defaultEmail}
        name='email'
        placeholder='your@email.com'
        required
        type='email'
      />
      <Input name='password' placeholder='password' required type='password' />
      {children}
    </div>
  </Form>
)
