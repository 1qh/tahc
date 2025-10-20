/* eslint-disable max-statements */

import type { ResumableStreamContext } from 'resumable-stream'
import type { ModelCatalog } from 'tokenlens/core'

import {
  convertToModelMessages,
  createUIMessageStream,
  JsonToSseTransformStream,
  smoothStream,
  stepCountIs,
  streamText
} from 'ai'
import { unstable_cache as cache } from 'next/cache'
import { after } from 'next/server'
import { createResumableStreamContext } from 'resumable-stream'
import { fetchModels } from 'tokenlens/fetch'
import { getUsage } from 'tokenlens/helpers'

import type { ChatModel } from '~/ai/models'
import type { VisibilityType } from '~/components/visibility-selector'
import type { AppUsage, ChatMessage } from '~/types'

import { generateTitle } from '~/actions'
import { entitlementsByUserType } from '~/ai/entitlements'
import { systemPrompt } from '~/ai/prompts'
import { myProvider } from '~/ai/providers'
import { createDocument } from '~/ai/tools/create-document'
import { updateDocument } from '~/ai/tools/update-document'
import { getSession } from '~/auth/server'
import {
  createStreamId,
  deleteChatById,
  getChatById,
  getMessageCountByUserId,
  getMessagesByChatId,
  saveChat,
  saveMessages,
  updateChatLastContextById
} from '~/lib/db'
import { ChatSDKError } from '~/lib/errors'
import { convertToUIMessages, randomId } from '~/utils'

import type { PostRequestBody } from './schema'

import { postRequestBodySchema } from './schema'

export const maxDuration = 60

let globalStreamContext: null | ResumableStreamContext = null

const getTokenlensCatalog = cache(
  async (): Promise<ModelCatalog | undefined> => {
    try {
      return await fetchModels()
    } catch (error) {
      console.warn('TokenLens: catalog fetch failed, using default catalog', error)
    }
  },
  ['tokenlens-catalog'],
  { revalidate: 24 * 60 * 60 }
)

export const DELETE = async (request: Request) => {
  const { searchParams } = new URL(request.url),
    id = searchParams.get('id')
  if (!id) return new ChatSDKError('bad_request:api').toResponse()
  const session = await getSession()
  if (!session?.user) return new ChatSDKError('unauthorized:chat').toResponse()
  const chat = await getChatById({ id })
  if (chat?.userId !== session.user.id) return new ChatSDKError('forbidden:chat').toResponse()
  const deletedChat = await deleteChatById({ id })
  return Response.json(deletedChat, { status: 200 })
}

export const getStreamContext = () => {
  globalStreamContext ??= createResumableStreamContext({ waitUntil: after })
  return globalStreamContext
}

export const POST = async (request: Request) => {
  let requestBody: PostRequestBody
  try {
    requestBody = postRequestBodySchema.parse(await request.json())
  } catch {
    return new ChatSDKError('bad_request:api').toResponse()
  }
  try {
    const {
        id,
        message,
        selectedChatModel,
        selectedVisibilityType
      }: {
        id: string
        message: ChatMessage
        selectedChatModel: ChatModel['id']
        selectedVisibilityType: VisibilityType
      } = requestBody,
      s = await getSession()
    if (!s?.user) return new ChatSDKError('unauthorized:chat').toResponse()
    const { session, user } = s
    if (
      (await getMessageCountByUserId({ differenceInHours: 24, id: user.id })) >
      entitlementsByUserType[user.isAnonymous ? 'guest' : 'regular'].maxMessagesPerDay
    )
      return new ChatSDKError('rate_limit:chat').toResponse()

    const chat = await getChatById({ id })
    if (chat) {
      if (chat.userId !== user.id) return new ChatSDKError('forbidden:chat').toResponse()
    } else {
      const [part] = message.parts,
        title = part?.type === 'text' && part.text.trim().length < 30 ? part.text.trim() : await generateTitle(message)
      await saveChat({ id, title, userId: user.id, visibility: selectedVisibilityType })
    }
    const messagesFromDb = await getMessagesByChatId({ id }),
      uiMessages = [...convertToUIMessages(messagesFromDb), message]

    await saveMessages({
      messages: [{ attachments: [], chatId: id, id: message.id, parts: message.parts, role: 'user' }]
    })
    const streamId = randomId()
    await createStreamId({ chatId: id, streamId })
    let finalMergedUsage: AppUsage | undefined
    const stream = createUIMessageStream({
        execute: ({ writer: dataStream }) => {
          const result = streamText({
            experimental_activeTools: ['createDocument', 'updateDocument'],
            experimental_transform: smoothStream({ chunking: 'word' }),
            messages: convertToModelMessages(uiMessages),
            model: myProvider.languageModel(selectedChatModel),
            onFinish: async ({ usage }) => {
              try {
                const providers = await getTokenlensCatalog(),
                  { modelId } = myProvider.languageModel(selectedChatModel)
                if (!modelId) {
                  finalMergedUsage = usage
                  dataStream.write({ data: finalMergedUsage, type: 'data-usage' })
                  return
                }
                if (!providers) {
                  finalMergedUsage = usage
                  dataStream.write({ data: finalMergedUsage, type: 'data-usage' })
                  return
                }
                const summary = getUsage({ modelId, providers, usage })
                finalMergedUsage = { ...usage, ...summary, modelId } as AppUsage
                dataStream.write({ data: finalMergedUsage, type: 'data-usage' })
              } catch (error) {
                console.warn('TokenLens enrichment failed', error)
                finalMergedUsage = usage
                dataStream.write({ data: finalMergedUsage, type: 'data-usage' })
              }
            },
            providerOptions: {
              google: {
                thinkingConfig: {
                  includeThoughts: false,
                  thinkingBudget: 0
                }
              }
            },
            stopWhen: stepCountIs(5),
            system: systemPrompt,
            tools: {
              createDocument: createDocument({ dataStream, session }),
              updateDocument: updateDocument({ dataStream, session })
            }
          })
          result.consumeStream()
          dataStream.merge(result.toUIMessageStream())
        },
        generateId: randomId,
        onError: () => 'Oops, an error occurred!',
        onFinish: async ({ messages }) => {
          await saveMessages({
            messages: messages.map(m => ({
              attachments: [],
              chatId: id,
              id: m.id,
              parts: m.parts,
              role: m.role
            }))
          })
          if (finalMergedUsage)
            try {
              await updateChatLastContextById({ chatId: id, context: finalMergedUsage })
            } catch (error) {
              console.warn('Unable to persist last usage for chat', id, error)
            }
        }
      }),
      streamContext = getStreamContext()
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (streamContext)
      return new Response(
        await streamContext.resumableStream(streamId, () => stream.pipeThrough(new JsonToSseTransformStream()))
      )
    return new Response(stream.pipeThrough(new JsonToSseTransformStream()))
  } catch (error) {
    if (error instanceof ChatSDKError) return error.toResponse()
    console.error('Unhandled error in chat API:', error)
    return new ChatSDKError('offline:chat').toResponse()
  }
}
