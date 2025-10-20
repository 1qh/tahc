import type { ChatModel } from './models'

interface Entitlements {
  availableChatModelIds: ChatModel['id'][]
  maxMessagesPerDay: number
}

type UserType = 'guest' | 'regular'

export const entitlementsByUserType: Record<UserType, Entitlements> = {
  guest: {
    availableChatModelIds: ['gem25f'],
    maxMessagesPerDay: 20
  },
  regular: {
    availableChatModelIds: ['gem25f'],
    maxMessagesPerDay: 100
  }
}
