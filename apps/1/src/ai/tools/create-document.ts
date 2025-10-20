import type { Session } from '@a/db/schema'
import type { UIMessageStreamWriter } from 'ai'

import { tool } from 'ai'
import { object, string } from 'zod/v4'

import type { ChatMessage } from '~/types'

import { textDocumentHandler } from '~/artifacts/server'
import { randomId } from '~/utils'

interface CreateDocumentProps {
  dataStream: UIMessageStreamWriter<ChatMessage>
  session: Session
}

export const createDocument = ({ dataStream, session }: CreateDocumentProps) =>
  tool({
    description:
      'Create a document for a writing or content creation activities. This tool will generate the contents of the document based on the title',
    execute: async ({ title }) => {
      const id = randomId()
      dataStream.write({ data: id, transient: true, type: 'data-id' })
      dataStream.write({ data: title, transient: true, type: 'data-title' })
      dataStream.write({ data: null, transient: true, type: 'data-clear' })
      await textDocumentHandler.onCreateDocument({ dataStream, id, session, title })
      dataStream.write({ data: null, transient: true, type: 'data-finish' })
      return { content: 'A document was created and is now visible to the user.', id, title }
    },
    inputSchema: object({ title: string().describe('Title must be less than 6 words') })
  })
