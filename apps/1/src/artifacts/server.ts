import { smoothStream, streamText } from 'ai'

import { updateDocPrompt } from '~/ai/prompts'
import { myProvider } from '~/ai/providers'
import { createDocumentHandler } from '~/lib/artifact'

const model = myProvider.languageModel('gem25f')

export const textDocumentHandler = createDocumentHandler({
  onCreateDocument: async ({ dataStream, title }) => {
    let draftContent = ''
    const { fullStream } = streamText({
      experimental_transform: smoothStream({ chunking: 'word' }),
      model,
      prompt: title,
      providerOptions: {
        google: {
          thinkingConfig: {
            includeThoughts: false,
            thinkingBudget: 0
          }
        }
      },
      system: 'Write about the given topic. Markdown is supported. Use headings wherever appropriate.'
    })
    for await (const delta of fullStream) {
      const { type } = delta
      if (type === 'text-delta') {
        const { text } = delta
        draftContent += text
        dataStream.write({ data: text, transient: true, type: 'data-textDelta' })
      }
    }
    return draftContent
  },
  onUpdateDocument: async ({ dataStream, description, document }) => {
    let draftContent = ''
    const { fullStream } = streamText({
      experimental_transform: smoothStream({ chunking: 'word' }),
      model,
      prompt: description,
      providerOptions: {
        google: {
          thinkingConfig: {
            includeThoughts: false,
            thinkingBudget: 0
          }
        },
        openai: { prediction: { content: document.content, type: 'content' } }
      },
      system: updateDocPrompt(document.content)
    })
    for await (const delta of fullStream) {
      const { type } = delta
      if (type === 'text-delta') {
        const { text } = delta
        draftContent += text
        dataStream.write({ data: text, transient: true, type: 'data-textDelta' })
      }
    }
    return draftContent
  }
})
