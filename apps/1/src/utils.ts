import type { DBMessage } from '@a/db/schema'
import type { UIMessagePart } from 'ai'

import { formatISO } from 'date-fns'

import type { ErrorCode } from '~/lib/errors'
import type { ChatMessage, ChatTools, CustomUIDataTypes } from '~/types'

import { ChatSDKError } from '~/lib/errors'

interface CauseCode {
  cause: string
  code: ErrorCode
}

export const sleep = async (ms: number) => new Promise(r => setTimeout(r, ms)),
  fetcher = async (url: string) => {
    const response = await fetch(url)
    if (!response.ok) {
      const { cause, code } = (await response.json()) as CauseCode
      throw new ChatSDKError(code, cause)
    }
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return response.json()
  },
  convertToUIMessages = (messages: DBMessage[]): ChatMessage[] =>
    messages.map(m => ({
      id: m.id,
      metadata: { createdAt: formatISO(m.createdAt) },
      // @ts-expect-error - x
      parts: m.parts as UIMessagePart<CustomUIDataTypes, ChatTools>[],
      role: m.role as 'assistant' | 'system' | 'user'
    })),
  fetchWithErrorHandlers = async (input: RequestInfo | URL, init?: RequestInit) => {
    try {
      const response = await fetch(input, init)
      if (!response.ok) {
        const { cause, code } = (await response.json()) as CauseCode
        throw new ChatSDKError(code, cause)
      }
      return response
    } catch (error: unknown) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) throw new ChatSDKError('offline:chat')
      throw error
    }
  },
  randomId = (): string => crypto.randomUUID(),
  getTextFromMessage = (message: ChatMessage): string =>
    message.parts
      .filter(p => p.type === 'text')
      .map(p => p.text)
      .join(''),
  sanitizeText = (text: string) => text.replace('<has_function_call>', '')
