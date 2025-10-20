'use client'

import type { UseChatHelpers } from '@ai-sdk/react'

import { memo } from 'react'

import type { ChatMessage } from '~/types'

import type { VisibilityType } from './visibility-selector'

interface SuggestedActionsProps {
  chatId: string
  selectedVisibilityType: VisibilityType
  sendMessage: UseChatHelpers<ChatMessage>['sendMessage']
}

const PureSuggestedActions = ({ chatId, sendMessage }: SuggestedActionsProps) =>
  [
    'what is the meaning of life?',
    'tell me a joke',
    'give me a recipe for chocolate chip cookies',
    'explain quantum computing in simple terms',
    'write a short song about love'
  ].map(q => (
    <button
      className='block px-2 py-0.5 text-left font-light text-muted-foreground transition-all hover:font-normal hover:text-foreground'
      key={q}
      onClick={() => {
        window.history.replaceState({}, '', `/chat/${chatId}`)
        sendMessage({
          parts: [{ text: q, type: 'text' }],
          role: 'user'
        })
      }}
      type='button'>
      {q}
    </button>
  ))

export const SuggestedActions = memo(PureSuggestedActions, (prevProps, nextProps) => {
  if (prevProps.chatId !== nextProps.chatId) return false
  if (prevProps.selectedVisibilityType !== nextProps.selectedVisibilityType) return false
  return true
})
