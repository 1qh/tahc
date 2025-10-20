import type { User } from '@a/db/schema'
import type { ReactNode } from 'react'

import { cn } from '@a/ui'
import { buttonVariants } from '@a/ui/button'
import { SidebarInset, SidebarProvider } from '@a/ui/sidebar'
import { cookies } from 'next/headers'
import Link from 'next/link'
import Script from 'next/script'

import { getSession } from '~/auth/server'
import { AppSidebar } from '~/components/app-sidebar'
import { DataStreamProvider } from '~/components/data-stream-provider'

export default async function Layout({ children }: { children: ReactNode }) {
  const session = await getSession(),
    sb = (await cookies()).get('sidebar_state')
  return (
    <>
      <Script src='https://cdn.jsdelivr.net/pyodide/v0.28.3/full/pyodide.js' strategy='beforeInteractive' />
      <DataStreamProvider>
        <SidebarProvider defaultOpen={sb ? sb.value === 'true' : true}>
          <AppSidebar user={session?.user as User} />
          <SidebarInset>
            {!session || session.user.isAnonymous ? (
              <Link
                className={cn(buttonVariants(), 'fixed top-2 right-2 z-[2] cursor-pointer rounded-full')}
                href='/login'>
                Log in
              </Link>
            ) : null}
            {children}
          </SidebarInset>
        </SidebarProvider>
      </DataStreamProvider>
    </>
  )
}
