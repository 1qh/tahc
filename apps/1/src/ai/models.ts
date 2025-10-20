export interface ChatModel {
  description: string
  id: ModelId
  name: string
}

export type ModelId = (typeof MODELS)[number]

export const MODELS = ['gem25f'] as const,
  DEFAULT_CHAT_MODEL: ModelId = 'gem25f',
  chatModels: ChatModel[] = [
    {
      description: 'from Google',
      id: 'gem25f',
      name: 'Gemini 2.5 Flash'
    }
  ]
