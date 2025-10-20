'use client'

import type { Vote } from '@a/db/schema'

import { cn } from '@a/ui'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { Source_Serif_4 } from 'next/font/google'
import { useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import useSWR, { useSWRConfig } from 'swr'
import { unstable_serialize } from 'swr/infinite'

import type { AppUsage, Attachment, ChatMessage } from '~/types'

import { ChatHeader } from '~/components/chat-header'
import { useAutoResume } from '~/hooks/use-auto-resume'
import { useChatVisibility } from '~/hooks/use-chat-visibility'
import { ChatSDKError } from '~/lib/errors'
import { fetcher, fetchWithErrorHandlers, randomId } from '~/utils'

import type { VisibilityType } from './visibility-selector'

import { Artifact } from './artifact'
import { useDataStream } from './data-stream-provider'
import { Messages } from './messages'
import { MultimodalInput } from './multimodal-input'
import { getChatHistoryPaginationKey } from './sidebar-history'
import { toast } from './toast'

// eslint-disable-next-line new-cap
const font = Source_Serif_4({ subsets: ['vietnamese'] })

export const Chat = ({
  autoResume,
  id,
  initialChatModel,
  initialLastContext,
  initialMessages,
  initialVisibilityType,
  isReadonly
}: {
  autoResume: boolean
  id: string
  initialChatModel: string
  initialLastContext?: AppUsage
  initialMessages: ChatMessage[]
  initialVisibilityType: VisibilityType
  isReadonly: boolean
}) => {
  const { visibilityType } = useChatVisibility({ chatId: id, initialVisibilityType }),
    { mutate } = useSWRConfig(),
    { setDataStream } = useDataStream(),
    [input, setInput] = useState<string>(''),
    [usage, setUsage] = useState<AppUsage | undefined>(initialLastContext),
    [currentModelId, setCurrentModelId] = useState(initialChatModel),
    currentModelIdRef = useRef(currentModelId)

  useEffect(() => {
    currentModelIdRef.current = currentModelId
  }, [currentModelId])

  const { messages, resumeStream, sendMessage, setMessages, status, stop } = useChat<ChatMessage>({
      experimental_throttle: 100,
      generateId: randomId,
      id,
      messages: initialMessages,
      onData: dataPart => {
        // @ts-expect-error - x
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        setDataStream(ds => (ds ? [...ds, dataPart] : []))
        if (dataPart.type === 'data-usage') setUsage(dataPart.data as AppUsage)
      },
      onError: e => {
        if (e instanceof ChatSDKError)
          toast({
            description: e.message,
            type: 'error'
          })
      },
      onFinish: () => {
        mutate(unstable_serialize(getChatHistoryPaginationKey))
      },
      // eslint-disable-next-line react-hooks/refs
      transport: new DefaultChatTransport({
        api: '/api/chat',
        fetch: fetchWithErrorHandlers as typeof fetch,
        prepareSendMessagesRequest: req => ({
          body: {
            id: req.id,
            message: req.messages.at(-1),
            selectedChatModel: currentModelIdRef.current,
            selectedVisibilityType: visibilityType,
            ...req.body
          }
        })
      })
    }),
    searchParams = useSearchParams(),
    query = searchParams.get('query'),
    [hasAppendedQuery, setHasAppendedQuery] = useState(false)

  useEffect(() => {
    if (query && !hasAppendedQuery) {
      sendMessage({
        parts: [{ text: query, type: 'text' }],
        role: 'user' as const
      })
      setHasAppendedQuery(true)
      window.history.replaceState({}, '', `/chat/${id}`)
    }
  }, [query, sendMessage, hasAppendedQuery, id])

  const { data: votes } = useSWR<Vote[]>(messages.length >= 2 ? `/api/vote?chatId=${id}` : null, fetcher),
    [attachments, setAttachments] = useState<Attachment[]>([])

  useAutoResume({ autoResume, initialMessages, resumeStream, setMessages })
  return (
    <>
      <div className='overscroll-behavior-contain flex h-dvh min-w-0 touch-pan-y flex-col bg-[url(/noise.svg)] dark:bg-none'>
        <ChatHeader chatId={id} isReadonly={isReadonly} selectedVisibilityType={initialVisibilityType} />
        <Messages chatId={id} isReadonly={isReadonly} messages={messages} status={status} votes={votes} />
        <div
          className={cn(
            'sticky mx-auto w-full max-w-4xl gap-2 border-t-0 px-2 pb-0.5',
            messages.length ? 'bottom-0' : 'bottom-1/2 translate-y-1/2'
          )}>
          {messages.length ? null : (
            <p className={cn('mb-6 text-center text-5xl font-light tracking-tighter', font.className)}>
              How can I help you today?
            </p>
          )}
          {!isReadonly && (
            <MultimodalInput
              attachments={attachments}
              chatId={id}
              input={input}
              messages={messages}
              onModelChange={setCurrentModelId}
              selectedModelId={currentModelId}
              selectedVisibilityType={visibilityType}
              sendMessage={sendMessage}
              setAttachments={setAttachments}
              setInput={setInput}
              setMessages={setMessages}
              status={status}
              stop={stop}
              usage={usage}
            />
          )}
          {messages.length ? (
            <p className='mt-0.5 text-center text-xs font-light tracking-tight text-muted-foreground'>
              AI can make mistakes. Check important info.
            </p>
          ) : null}
        </div>
      </div>
      <Artifact
        attachments={attachments}
        chatId={id}
        input={input}
        isReadonly={isReadonly}
        messages={messages}
        selectedModelId={currentModelId}
        selectedVisibilityType={visibilityType}
        sendMessage={sendMessage}
        setAttachments={setAttachments}
        setInput={setInput}
        setMessages={setMessages}
        status={status}
        stop={stop}
        votes={votes}
      />
    </>
  )
}
