import type { Session } from '@a/db/schema'
import type { UIMessageStreamWriter } from 'ai'

import { tool } from 'ai'
import { object, string } from 'zod/v4'

import type { ChatMessage } from '~/types'

import { textDocumentHandler } from '~/artifacts/server'
import { getDocumentById } from '~/lib/db'

interface UpdateDocumentProps {
  dataStream: UIMessageStreamWriter<ChatMessage>
  session: Session
}

export const updateDocument = ({ dataStream, session }: UpdateDocumentProps) =>
  tool({
    description: 'Update a document with the given description.',
    execute: async ({ description, id }) => {
      const document = await getDocumentById({ id })
      if (!document) return { error: 'Document not found' }
      dataStream.write({ data: null, transient: true, type: 'data-clear' })
      await textDocumentHandler.onUpdateDocument({ dataStream, description, document, session })
      dataStream.write({ data: null, transient: true, type: 'data-finish' })
      return { content: 'The document has been updated successfully.', id, title: document.title }
    },
    inputSchema: object({
      description: string().describe('The description of changes that need to be made'),
      id: string().describe('The ID of the document to update')
    })
  })
