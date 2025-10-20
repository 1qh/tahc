import type { z } from 'zod/v4'

import { VISIBILITIES } from 'constant'
import { array, object, string, union, url, uuid, enum as zenum } from 'zod/v4'

import { MODELS } from '~/ai/models'

const textPartSchema = object({
    text: string().max(2000),
    type: zenum(['text'])
  }),
  filePartSchema = object({
    mediaType: string(),
    name: string().min(1).max(100),
    type: zenum(['file']),
    url: url()
  }),
  partSchema = union([textPartSchema, filePartSchema])

export const postRequestBodySchema = object({
  id: uuid(),
  message: object({
    id: uuid(),
    parts: array(partSchema),
    role: zenum(['user'])
  }),
  selectedChatModel: zenum(MODELS),
  selectedVisibilityType: zenum(VISIBILITIES)
})

export type PostRequestBody = z.infer<typeof postRequestBodySchema>
