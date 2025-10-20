/* eslint-disable complexity, max-statements, @typescript-eslint/no-misused-promises */
'use client'
import type { Document } from '@a/db/schema'
import type { UseChatHelpers } from '@ai-sdk/react'
import type { UIMessage } from 'ai'
import type { ChangeEvent, Dispatch, RefObject, SetStateAction } from 'react'

import { cn } from '@a/ui'
import {
  Context,
  ContextCacheUsage,
  ContextContent,
  ContextContentBody,
  ContextContentFooter,
  ContextContentHeader,
  ContextInputUsage,
  ContextOutputUsage,
  ContextReasoningUsage,
  ContextTrigger
} from '@a/ui/ai-elements/context'
import {
  PromptInput,
  PromptInputModelSelect,
  PromptInputModelSelectContent,
  PromptInputModelSelectItem,
  PromptInputModelSelectTrigger,
  PromptInputModelSelectValue,
  PromptInputSpeechButton,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar
} from '@a/ui/ai-elements/prompt-input'
import { Button } from '@a/ui/button'
import equal from 'fast-deep-equal'
import { Paperclip, StopCircle } from 'lucide-react'
import { memo, startTransition, useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import useSWR from 'swr'
import { estimateTokenCount } from 'tokenx'
import { useLocalStorage, useWindowSize } from 'usehooks-ts'

import type { AppUsage, Attachment, ChatMessage } from '~/types'

import { saveChatModelAsCookie } from '~/actions'
import { chatModels } from '~/ai/models'
import { fetcher } from '~/utils'

import type { VisibilityType } from './visibility-selector'

import { PreviewAttachment } from './preview-attachment'
import { SuggestedActions } from './suggested-actions'

const PureAttachmentsButton = ({
    fileInputRef,
    selectedModelId,
    status
  }: {
    fileInputRef: RefObject<HTMLInputElement | null>
    selectedModelId: string
    status: UseChatHelpers<ChatMessage>['status']
  }) => (
    <Button
      disabled={status !== 'ready' || selectedModelId === 'reasoning-model'}
      onClick={e => {
        e.preventDefault()
        fileInputRef.current?.click()
      }}
      size='icon'
      variant='ghost'>
      <Paperclip />
    </Button>
  ),
  AttachmentsButton = memo(PureAttachmentsButton),
  PureModelSelectorCompact = ({
    onModelChange,
    selectedModelId
  }: {
    onModelChange?: (modelId: string) => void
    selectedModelId: string
  }) => {
    const [optimisticModelId, setOptimisticModelId] = useState(selectedModelId)
    useEffect(() => {
      setOptimisticModelId(selectedModelId)
    }, [selectedModelId])
    const selectedModel = chatModels.find(m => m.id === optimisticModelId)
    return (
      <PromptInputModelSelect
        onValueChange={modelName => {
          const model = chatModels.find(m => m.name === modelName)
          if (model) {
            setOptimisticModelId(model.id)
            onModelChange?.(model.id)
            startTransition(() => {
              saveChatModelAsCookie(model.id)
            })
          }
        }}
        value={selectedModel?.name}>
        <PromptInputModelSelectTrigger className='gap-0 dark:bg-transparent [&>span]:text-[0px]'>
          <PromptInputModelSelectValue />
        </PromptInputModelSelectTrigger>
        <PromptInputModelSelectContent>
          {chatModels.map(m => (
            <PromptInputModelSelectItem className='text-xs text-muted-foreground' key={m.id} value={m.name}>
              <span className='text-sm text-foreground'>{m.name}</span>
              {m.description}
            </PromptInputModelSelectItem>
          ))}
        </PromptInputModelSelectContent>
      </PromptInputModelSelect>
    )
  },
  ModelSelectorCompact = memo(PureModelSelectorCompact),
  PureStopButton = ({
    setMessages,
    stop
  }: {
    setMessages: UseChatHelpers<ChatMessage>['setMessages']
    stop: () => void
  }) => (
    <Button
      onClick={e => {
        e.preventDefault()
        stop()
        setMessages(m => m)
      }}
      size='icon'
      variant='ghost'>
      <StopCircle />
    </Button>
  ),
  StopButton = memo(PureStopButton)

interface MultimodalInputProps {
  attachments: Attachment[]
  autoFocus?: boolean
  chatId: string
  className?: string
  input: string
  messages: UIMessage[]
  onModelChange?: (modelId: string) => void
  selectedModelId: string
  selectedVisibilityType: VisibilityType
  sendMessage: UseChatHelpers<ChatMessage>['sendMessage']
  setAttachments: Dispatch<SetStateAction<Attachment[]>>
  setInput: Dispatch<SetStateAction<string>>
  setMessages: UseChatHelpers<ChatMessage>['setMessages']
  status: UseChatHelpers<ChatMessage>['status']
  stop: () => void
  usage?: AppUsage
}

const PureMultimodalInput = ({
  attachments,
  autoFocus = true,
  chatId,
  className,
  input,
  messages,
  onModelChange,
  selectedModelId,
  selectedVisibilityType,
  sendMessage,
  setAttachments,
  setInput,
  setMessages,
  status,
  stop,
  usage
}: MultimodalInputProps) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null),
    { width } = useWindowSize(),
    adjustHeight = useCallback(() => {
      if (textareaRef.current) textareaRef.current.style.height = '44px'
    }, [])

  useEffect(() => {
    if (textareaRef.current) adjustHeight()
  }, [adjustHeight])

  const resetHeight = useCallback(() => {
      if (textareaRef.current) textareaRef.current.style.height = '44px'
    }, []),
    [localStorageInput, setLocalStorageInput] = useLocalStorage('input', '')

  useEffect(() => {
    if (textareaRef.current) {
      const domValue = textareaRef.current.value,
        finalValue = domValue || localStorageInput || ''
      setInput(finalValue)
      adjustHeight()
    }
  }, [adjustHeight, localStorageInput, setInput])

  useEffect(() => {
    setLocalStorageInput(input)
  }, [input, setLocalStorageInput])

  const fileInputRef = useRef<HTMLInputElement>(null),
    [uploadQueue, setUploadQueue] = useState<string[]>([]),
    submitForm = useCallback(() => {
      if (!input.trim() && attachments.length === 0) return
      window.history.replaceState({}, '', `/chat/${chatId}`)
      sendMessage({
        parts: [
          ...attachments.map(a => ({ mediaType: a.contentType, name: a.name, type: 'file' as const, url: a.url })),
          { text: input, type: 'text' }
        ],
        role: 'user'
      })
      setAttachments([])
      setLocalStorageInput('')
      resetHeight()
      setInput('')
      if (width && width > 768) textareaRef.current?.focus()
    }, [input, setInput, attachments, sendMessage, setAttachments, setLocalStorageInput, width, chatId, resetHeight]),
    uploadFile = useCallback(async (file: File) => {
      const fd = new FormData()
      fd.append('file', file)
      try {
        const response = await fetch('/api/files/upload', { body: fd, method: 'POST' })
        if (response.ok) {
          const data = (await response.json()) as { contentType: string; pathname: string; url: string },
            { contentType, pathname, url } = data
          return { contentType, name: pathname, url }
        }
        const { error } = (await response.json()) as { error: string }
        toast.error(error)
      } catch {
        toast.error('Failed to upload file, please try again!')
      }
    }, []),
    handleFileChange = useCallback(
      async (e: ChangeEvent<HTMLInputElement>) => {
        const files = [...(e.target.files ?? [])]
        if (!files.length) return
        setUploadQueue(files.map(f => f.name))
        try {
          const uploadPromises = files.map(async f => uploadFile(f)),
            uploadedAttachments = await Promise.all(uploadPromises),
            successfullyUploadedAttachments = uploadedAttachments.filter(a => a !== undefined)
          setAttachments(a => [...a, ...successfullyUploadedAttachments])
        } catch (error) {
          console.error('Error uploading files!', error)
        } finally {
          setUploadQueue([])
        }
      },
      [setAttachments, uploadFile]
    ),
    handleDrop = useCallback(
      async (e: React.DragEvent<HTMLFormElement>) => {
        e.preventDefault()
        const files = [...e.dataTransfer.files]
        if (!files.length) return
        setUploadQueue(files.map(f => f.name))
        try {
          const uploadPromises = files.map(async f => uploadFile(f)),
            uploadedAttachments = await Promise.all(uploadPromises),
            successfullyUploadedAttachments = uploadedAttachments.filter(a => a !== undefined)
          setAttachments(a => [...a, ...successfullyUploadedAttachments])
        } catch (error) {
          console.error('Error uploading dropped files!', error)
        } finally {
          setUploadQueue([])
        }
      },
      [setAttachments, uploadFile]
    ),
    handlePaste = useCallback(
      async (event: ClipboardEvent) => {
        const items = event.clipboardData?.items
        if (!items) return
        const files = [...items].filter(i => i.type.startsWith('image/'))
        if (!files.length) return
        event.preventDefault()
        setUploadQueue(prev => [...prev, 'Pasted image'])
        try {
          const uploaded = await Promise.all(
            files.map(async i => {
              const file = i.getAsFile()
              if (!file) return
              return uploadFile(file)
            })
          )
          setAttachments(at => [...at, ...uploaded.filter(a => a !== undefined)])
        } catch (error) {
          console.error('Error uploading pasted images:', error)
          toast.error('Failed to upload pasted image')
        } finally {
          setUploadQueue([])
        }
      },
      [setAttachments]
    )
  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.addEventListener('paste', handlePaste)
    return () => textarea.removeEventListener('paste', handlePaste)
  }, [handlePaste])
  const documentIds = messages
      .flatMap(m => m.parts.filter(p => p.type.endsWith('Document')).filter(Boolean))
      .map(p =>
        'output' in p && typeof p.output === 'object' && p.output !== null && 'id' in p.output ? p.output.id : undefined
      ),
    { data: documents } = useSWR<Document[]>(
      documentIds.length ? `/api/document?id=${documentIds.join(',')}` : null,
      fetcher
    ),
    docTokens = estimateTokenCount(documents?.map(d => d.content).join('\n')),
    usg = {
      ...usage,
      inputTokens: usage?.inputTokens ?? 0,
      outputTokens: (usage?.outputTokens ?? 0) + docTokens,
      totalTokens: (usage?.inputTokens ?? 0) + (usage?.outputTokens ?? 0)
    }
  return (
    <>
      <input
        className='pointer-events-none fixed -top-4 -left-4 size-0.5 opacity-0'
        multiple
        onChange={handleFileChange}
        ref={fileInputRef}
        tabIndex={-1}
        type='file'
      />
      <PromptInput
        className={cn('rounded-lg bg-background', messages.length === 0 && 'mt-3', className)}
        onDragOver={e => e.preventDefault()}
        onDrop={handleDrop}
        onSubmit={(_, e) => {
          e.preventDefault()
          if (status === 'ready') submitForm()
          else toast.error('Please wait for the model to finish its response!')
        }}>
        {attachments.length > 0 || uploadQueue.length > 0 ? (
          <div className='mt-3.5 flex w-full gap-2 px-3'>
            {attachments.map(as => (
              <PreviewAttachment
                attachment={as}
                key={as.url}
                onRemove={() => {
                  setAttachments(at => at.filter(a => a.url !== as.url))
                  if (fileInputRef.current) fileInputRef.current.value = ''
                }}
              />
            ))}
            {uploadQueue.map(f => (
              <PreviewAttachment attachment={{ contentType: '', name: f, url: '' }} isUploading key={f} />
            ))}
          </div>
        ) : null}
        <PromptInputTextarea
          autoFocus={autoFocus}
          className='mt-0.5 px-4'
          onChange={e => setInput(e.target.value)}
          placeholder='Send a message...'
          ref={textareaRef}
          rows={1}
          value={input}
        />
        <PromptInputToolbar className='gap-0 p-1.5 pt-0'>
          <ModelSelectorCompact onModelChange={onModelChange} selectedModelId={selectedModelId} />
          {typeof window !== 'undefined' && window.location.hostname === 'localhost' && usg.outputTokens ? (
            <Context maxTokens={65_536} modelId={usg.modelId} usage={usg} usedTokens={usg.inputTokens + usg.outputTokens}>
              <ContextTrigger />
              <ContextContent>
                <ContextContentHeader />
                <ContextContentBody>
                  <ContextInputUsage />
                  <ContextOutputUsage />
                  <ContextReasoningUsage />
                  <ContextCacheUsage />
                </ContextContentBody>
                <ContextContentFooter />
              </ContextContent>
            </Context>
          ) : null}
          <AttachmentsButton fileInputRef={fileInputRef} selectedModelId={selectedModelId} status={status} />
          <p className='grow' />
          <PromptInputSpeechButton onTranscriptionChange={setInput} textareaRef={textareaRef} />
          {status === 'submitted' ? (
            <StopButton setMessages={setMessages} stop={stop} />
          ) : (
            <PromptInputSubmit disabled={!input.trim() || uploadQueue.length > 0} status={status} variant='ghost' />
          )}
        </PromptInputToolbar>
      </PromptInput>
      {messages.length === 0 && attachments.length === 0 && uploadQueue.length === 0 && (
        <div className='mt-3 flex flex-wrap justify-center gap-2 *:rounded-full *:border *:hover:bg-background'>
          <SuggestedActions chatId={chatId} selectedVisibilityType={selectedVisibilityType} sendMessage={sendMessage} />
        </div>
      )}
    </>
  )
}

export const MultimodalInput = memo(PureMultimodalInput, (prevProps, nextProps) => {
  if (prevProps.input !== nextProps.input) return false
  if (prevProps.status !== nextProps.status) return false
  if (!equal(prevProps.attachments, nextProps.attachments)) return false
  if (prevProps.selectedVisibilityType !== nextProps.selectedVisibilityType) return false
  if (prevProps.selectedModelId !== nextProps.selectedModelId) return false
  return true
})
