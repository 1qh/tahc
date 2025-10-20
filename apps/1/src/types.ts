import type { InferUITool, LanguageModelUsage, UIMessage } from 'ai'
import type { UsageData } from 'tokenlens/helpers'
import type { z } from 'zod/v4'

import { object, string } from 'zod/v4'

import type { createDocument } from '~/ai/tools/create-document'
import type { updateDocument } from '~/ai/tools/update-document'

type createDocumentTool = InferUITool<ReturnType<typeof createDocument>>
type updateDocumentTool = InferUITool<ReturnType<typeof updateDocument>>

export const messageMetadataSchema = object({ createdAt: string() })
export type AppUsage = LanguageModelUsage & UsageData & { modelId?: string }
export interface Attachment {
  contentType: string
  name: string
  url: string
}
// @ts-expect-error - x
export type ChatMessage = UIMessage<MessageMetadata, CustomUIDataTypes, ChatTools>
export interface ChatTools {
  createDocument: createDocumentTool
  updateDocument: updateDocumentTool
}
export interface CustomUIDataTypes {
  appendMessage: string
  clear: null
  finish: null
  id: string
  textDelta: string
  title: string
  usage: AppUsage
}
export interface DataPart {
  message: string
  type: 'append-message'
}
export type MessageMetadata = z.infer<typeof messageMetadataSchema>
