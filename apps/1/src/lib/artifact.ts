import type { Document, Session } from '@a/db/schema'
import type { UIMessageStreamWriter } from 'ai'

import type { ChatMessage } from '~/types'

import { saveDocument } from './db'

interface CreateDocumentCallbackProps {
  dataStream: UIMessageStreamWriter<ChatMessage>
  id: string
  session: Session
  title: string
}

interface DocumentHandler {
  onCreateDocument: (args: CreateDocumentCallbackProps) => Promise<void>
  onUpdateDocument: (args: UpdateDocumentCallbackProps) => Promise<void>
}

interface UpdateDocumentCallbackProps {
  dataStream: UIMessageStreamWriter<ChatMessage>
  description: string
  document: Document
  session: Session
}

// eslint-disable-next-line preferArrow/prefer-arrow-functions, func-style
export function createDocumentHandler(config: {
  onCreateDocument: (params: CreateDocumentCallbackProps) => Promise<string>
  onUpdateDocument: (params: UpdateDocumentCallbackProps) => Promise<string>
}): DocumentHandler {
  return {
    onCreateDocument: async (args: CreateDocumentCallbackProps) => {
      const draftContent = await config.onCreateDocument({
        dataStream: args.dataStream,
        id: args.id,
        session: args.session,
        title: args.title
      })
      if (args.session.userId)
        await saveDocument({
          content: draftContent,
          id: args.id,
          title: args.title,
          userId: args.session.userId
        })
    },
    onUpdateDocument: async (args: UpdateDocumentCallbackProps) => {
      const draftContent = await config.onUpdateDocument({
        dataStream: args.dataStream,
        description: args.description,
        document: args.document,
        session: args.session
      })
      if (args.session.userId)
        await saveDocument({
          content: draftContent,
          id: args.document.id,
          title: args.document.title,
          userId: args.session.userId
        })
    }
  }
}
