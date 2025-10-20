import { cookies } from 'next/headers'

import { DEFAULT_CHAT_MODEL } from '~/ai/models'
import { Chat } from '~/components/chat'
import { DataStreamHandler } from '~/components/data-stream-handler'
import { randomId } from '~/utils'

export default async function Page() {
  const id = randomId()
  return (
    <>
      <Chat
        autoResume={false}
        id={id}
        initialChatModel={(await cookies()).get('chat-model')?.value ?? DEFAULT_CHAT_MODEL}
        initialMessages={[]}
        initialVisibilityType='private'
        isReadonly={false}
        key={id}
      />
      <DataStreamHandler />
    </>
  )
}
