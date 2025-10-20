'use server'

import type { UIMessage } from 'ai'

import { generateText } from 'ai'
import { cookies } from 'next/headers'

import type { VisibilityType } from '~/components/visibility-selector'

import { myProvider } from '~/ai/providers'
import { updateChatVisibilityById } from '~/lib/db'

export const generateTitle = async (message: UIMessage) => {
  const { text } = await generateText({
    model: myProvider.languageModel('gem25lite'),
    prompt: JSON.stringify(message),
    system: 'Generate a short title (< 30 characters) based on the first message of a conversation'
  })
  return text.trim()
}

export const saveChatModelAsCookie = async (model: string) => {
  const cookieStore = await cookies()
  cookieStore.set('chat-model', model)
}

export const updateChatVisibility = async ({ chatId, visibility }: { chatId: string; visibility: VisibilityType }) => {
  await updateChatVisibilityById({ chatId, visibility })
}
