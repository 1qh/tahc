import { google } from '@ai-sdk/google'
import { customProvider } from 'ai'

export const myProvider = customProvider({
  languageModels: {
    gem25f: google('gemini-2.5-flash'),
    gem25lite: google('gemini-2.5-flash-lite')
  }
})
