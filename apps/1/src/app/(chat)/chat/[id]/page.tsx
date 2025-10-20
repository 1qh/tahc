import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'

import { DEFAULT_CHAT_MODEL } from '~/ai/models'
import { getSession } from '~/auth/server'
import { Chat } from '~/components/chat'
import { DataStreamHandler } from '~/components/data-stream-handler'
import { getChatById, getMessagesByChatId } from '~/lib/db'
import { convertToUIMessages } from '~/utils'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params,
    chat = await getChatById({ id })
  if (!chat) notFound()
  const session = await getSession()
  if (!session) redirect('/api/guest')
  if (chat.visibility === 'private') {
    if (!session.user.id) return notFound()
    if (session.user.id !== chat.userId) return notFound()
  }
  return (
    <>
      <Chat
        autoResume
        id={chat.id}
        initialChatModel={(await cookies()).get('chat-model')?.value ?? DEFAULT_CHAT_MODEL}
        initialLastContext={chat.lastContext ?? undefined}
        initialMessages={convertToUIMessages(await getMessagesByChatId({ id }))}
        initialVisibilityType={chat.visibility}
        isReadonly={session.user.id !== chat.userId}
      />
      <DataStreamHandler />
    </>
  )
}
