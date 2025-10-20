import type { Vote } from '@a/db/schema'
import type { UseChatHelpers } from '@ai-sdk/react'

import { Conversation, ConversationContent, ConversationScrollButton } from '@a/ui/ai-elements/conversation'
import { useEffect } from 'react'

import type { ChatMessage } from '~/types'

import { useMessages } from '~/hooks/use-messages'

import { useDataStream } from './data-stream-provider'
import { PreviewMessage } from './message'

interface MessagesProps {
  chatId: string
  isReadonly: boolean
  messages: ChatMessage[]
  status: UseChatHelpers<ChatMessage>['status']
  votes?: Vote[]
}

export const Messages = ({ chatId, isReadonly, messages, status, votes }: MessagesProps) => {
  const { containerRef: messagesContainerRef } = useMessages({ status })
  useDataStream()
  useEffect(() => {
    if (status === 'submitted')
      requestAnimationFrame(() => {
        const container = messagesContainerRef.current
        if (container) container.scrollTo({ behavior: 'smooth', top: container.scrollHeight })
      })
  }, [status, messagesContainerRef])
  return (
    <Conversation>
      <ConversationContent className='mx-auto mt-8 max-w-4xl px-2 py-5 lg:px-0'>
        {messages.map((m, index) => (
          <PreviewMessage
            chatId={chatId}
            isLoading={status === 'streaming' && messages.length - 1 === index}
            isReadonly={isReadonly}
            key={m.id}
            message={m}
            vote={votes ? votes.find(v => v.messageId === m.id) : undefined}
          />
        ))}
        {status === 'submitted' && 'Thinking ...'}
      </ConversationContent>
      <ConversationScrollButton />
    </Conversation>
  )
}
