'use client'

import type { User } from '@a/db/schema'

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@a/ui/dropdown-menu'
import { Spinner } from '@a/ui/spinner'
import { CircleUserRound } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { unstable_serialize } from 'swr/infinite'

import { authClient } from '~/auth/client'

import { getChatHistoryPaginationKey } from './sidebar-history'

export const SidebarUserNav = ({ user }: { user: User }) => {
  const router = useRouter(),
    { isPending } = authClient.useSession(),
    { resolvedTheme, setTheme } = useTheme(),
    { mutate } = useSWRConfig(),
    handleDeleteAll = () => {
      const deletePromise = fetch('/api/history', { method: 'DELETE' })
      toast.promise(deletePromise, {
        error: 'Failed to delete all chats',
        loading: 'Deleting all chats...',
        success: () => {
          mutate(unstable_serialize(getChatHistoryPaginationKey))
          router.push('/')
          router.refresh()
          return 'All chats deleted successfully'
        }
      })
    }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className='flex items-center gap-1 p-2 text-xs font-light text-muted-foreground transition-all duration-200 hover:bg-muted hover:font-normal hover:text-foreground'>
        {isPending ? (
          <Spinner />
        ) : (
          <>
            <CircleUserRound className='size-4 stroke-1' />
            {user.isAnonymous ? 'Guest' : user.email}
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem className='capitalize' onSelect={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}>
          {resolvedTheme === 'light' ? 'dark' : 'light'} mode
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <button
            className='w-full'
            onClick={() => {
              if (isPending) {
                toast.error('Checking authentication status, please try again!')
                return
              }
              if (user.isAnonymous) router.push('/login')
              else authClient.signOut()
            }}
            type='button'>
            {user.isAnonymous ? 'Log in' : 'Log out'}
          </button>
        </DropdownMenuItem>
        {typeof window !== 'undefined' && window.location.hostname === 'localhost' ? (
          <DropdownMenuItem onSelect={handleDeleteAll}>Delete all (dangerous)</DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
