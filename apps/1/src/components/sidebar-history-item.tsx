import type { Chat } from '@a/db/schema'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@a/ui/dropdown-menu'
import { SidebarMenuAction, SidebarMenuButton, SidebarMenuItem } from '@a/ui/sidebar'
import { Check, Ellipsis, Globe, Lock, Share2, Trash } from 'lucide-react'
import Link from 'next/link'

import { useChatVisibility } from '~/hooks/use-chat-visibility'

interface ChatItemProps {
  chat: Chat
  isActive: boolean
  onDelete: (chatId: string) => void
  setOpenMobile: (open: boolean) => void
}

export const ChatItem = ({ chat, isActive, onDelete, setOpenMobile }: ChatItemProps) => {
  const { setVisibilityType, visibilityType } = useChatVisibility({
    chatId: chat.id,
    initialVisibilityType: chat.visibility
  })
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild className='rounded-none' isActive={isActive}>
        <Link href={`/chat/${chat.id}`} onClick={() => setOpenMobile(false)}>
          {chat.title}
        </Link>
      </SidebarMenuButton>
      <DropdownMenu modal>
        <DropdownMenuTrigger asChild>
          <SidebarMenuAction showOnHover={!isActive}>
            <Ellipsis />
          </SidebarMenuAction>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='center' side='right'>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Share2 />
              Share
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent className='mx-1.5 -mt-[5px]'>
                {(['private', 'public'] as const).map(v => (
                  <DropdownMenuItem className='capitalize' key={v} onClick={() => setVisibilityType(v)}>
                    {v === 'private' ? <Lock /> : <Globe />}
                    {v}
                    {visibilityType === v ? <Check className='ml-auto' /> : null}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>
          <DropdownMenuItem onSelect={() => onDelete(chat.id)}>
            <Trash />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}
