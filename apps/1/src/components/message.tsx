/* eslint-disable max-statements */
'use client'

import type { Vote } from '@a/db/schema'

import { cn } from '@a/ui'
import { Message } from '@a/ui/ai-elements/message'
import { Response } from '@a/ui/ai-elements/response'

import type { ChatMessage } from '~/types'

import { sanitizeText } from '~/utils'

import { useDataStream } from './data-stream-provider'
import { DocumentPreview } from './document-preview'
import { MessageActions } from './message-actions'
import { MessageReasoning } from './message-reasoning'
import { PreviewAttachment } from './preview-attachment'

interface PreviewMessageProps {
  chatId: string
  isLoading: boolean
  isReadonly: boolean
  message: ChatMessage
  vote?: Vote
}

export const PreviewMessage = ({ chatId, isLoading, isReadonly, message, vote }: PreviewMessageProps) => {
  const attachments = message.parts.filter(p => p.type === 'file')
  useDataStream()
  return (
    <>
      {attachments.length ? (
        <div className='flex justify-end gap-2'>
          {attachments.map(a => (
            <PreviewAttachment
              attachment={{ contentType: a.mediaType, name: a.filename ?? 'file', url: a.url }}
              key={a.url}
            />
          ))}
        </div>
      ) : null}
      {message.parts.map((part, index) => {
        const { type } = part,
          key = `message-${message.id}-part-${index}`
        if (type === 'reasoning' && part.text.trim().length > 0)
          return <MessageReasoning isLoading={isLoading} key={key} reasoning={part.text} />
        if (type === 'text')
          return (
            <Message
              className={cn(
                'p-0',
                message.role === 'user' && 'mb-3 ml-auto w-fit max-w-lg rounded-3xl bg-muted px-4 py-2.5 text-balance'
              )}
              from={message.role}
              key={key}>
              <Response>{sanitizeText(part.text)}</Response>
            </Message>
          )
        if (type === 'tool-createDocument') {
          const { toolCallId } = part
          if (part.output && 'error' in part.output)
            return (
              <p
                className='rounded-lg border border-red-200 bg-red-50 p-4 text-red-500 dark:bg-red-950/50'
                key={toolCallId}>
                Error creating document: {String(part.output.error)}
              </p>
            )
          return <DocumentPreview isReadonly={isReadonly} key={toolCallId} result={part.output} />
        }
        if (type === 'tool-updateDocument') {
          const { toolCallId } = part
          if (part.output && 'error' in part.output)
            return (
              <p
                className='rounded-lg border border-red-200 bg-red-50 p-4 text-red-500 dark:bg-red-950/50'
                key={toolCallId}>
                Error updating document: {String(part.output.error)}
              </p>
            )
          return (
            <div className='relative' key={toolCallId}>
              <DocumentPreview args={{ ...part.output, isUpdate: true }} isReadonly={isReadonly} result={part.output} />
            </div>
          )
        }
        return null
      })}
      {!isReadonly && message.role !== 'user' && (
        <MessageActions chatId={chatId} isLoading={isLoading} key={`action-${message.id}`} message={message} vote={vote} />
      )}
    </>
  )
}
