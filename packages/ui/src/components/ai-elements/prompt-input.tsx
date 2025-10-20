/* eslint-disable max-statements */
// oxlint-disable promise/prefer-await-to-then, promise/no-nesting, promise/always-return

'use client'

import type { ChatStatus, FileUIPart } from 'ai'
import type {
  ChangeEvent,
  ChangeEventHandler,
  ClipboardEventHandler,
  ComponentProps,
  FormEvent,
  FormEventHandler,
  HTMLAttributes,
  KeyboardEventHandler,
  PropsWithChildren,
  ReactNode,
  RefObject
} from 'react'

import { cn } from '@a/ui'
import { Button } from '@a/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@a/ui/dropdown-menu'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from '@a/ui/input-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@a/ui/select'
import { Tooltip, TooltipContent, TooltipTrigger } from '@a/ui/tooltip'
import { ImageIcon, Loader2Icon, MicIcon, PaperclipIcon, PlusIcon, SendIcon, SquareIcon, XIcon } from 'lucide-react'
import { nanoid } from 'nanoid'
import Image from 'next/image'
import {
  Children,
  createContext,
  Fragment,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react'

export interface AttachmentsContext {
  add: (files: File[] | FileList) => void
  clear: () => void
  fileInputRef: RefObject<HTMLInputElement | null>
  files: (FileUIPart & { id: string })[]
  openFileDialog: () => void
  remove: (id: string) => void
}

export interface PromptInputController {
  __registerFileInput: (ref: RefObject<HTMLInputElement | null>, open: () => void) => void
  attachments: AttachmentsContext
  textInput: TextInputContext
}

export interface TextInputContext {
  clear: () => void
  setInput: (v: string) => void
  value: string
}

const PromptInputContext = createContext<null | PromptInputController>(null),
  ProviderAttachmentsContext = createContext<AttachmentsContext | null>(null)

export const usePromptInputController = () => {
  const ctx = use(PromptInputContext)
  if (!ctx) throw new Error('Wrap your component inside <PromptInputProvider> to use usePromptInputController().')

  return ctx
}

const useOptionalPromptInputController = () => use(PromptInputContext)

export const useProviderAttachments = () => {
  const ctx = use(ProviderAttachmentsContext)
  if (!ctx) throw new Error('Wrap your component inside <PromptInputProvider> to use useProviderAttachments().')

  return ctx
}

const useOptionalProviderAttachments = () => use(ProviderAttachmentsContext)

export type PromptInputProviderProps = PropsWithChildren<{
  initialInput?: string
}>

export const PromptInputProvider = ({ children, initialInput: initialTextInput = '' }: PromptInputProviderProps) => {
  const [textInput, setTextInput] = useState(initialTextInput),
    clearInput = useCallback(() => setTextInput(''), []),
    [attach, setAttach] = useState<(FileUIPart & { id: string })[]>([]),
    fileInputRef = useRef<HTMLInputElement | null>(null),
    openRef = useRef<() => void>(() => {
      //
    }),
    add = useCallback((files: File[] | FileList) => {
      const incoming = [...files]
      if (incoming.length === 0) return

      setAttach(prev => [
        ...prev,
        ...incoming.map(file => ({
          filename: file.name,
          id: nanoid(),
          mediaType: file.type,
          type: 'file' as const,
          url: URL.createObjectURL(file)
        }))
      ])
    }, []),
    remove = useCallback((id: string) => {
      setAttach(prev => {
        const found = prev.find(f => f.id === id)
        if (found?.url) URL.revokeObjectURL(found.url)
        return prev.filter(f => f.id !== id)
      })
    }, []),
    clear = useCallback(() => {
      setAttach(prev => {
        for (const f of prev) if (f.url) URL.revokeObjectURL(f.url)
        return []
      })
    }, []),
    openFileDialog = useCallback(() => {
      openRef.current()
    }, []),
    attachments = useMemo<AttachmentsContext>(
      () => ({
        add,
        clear,
        fileInputRef,
        files: attach,
        openFileDialog,
        remove
      }),
      [attach, add, remove, clear, openFileDialog]
    ),
    __registerFileInput = useCallback((ref: RefObject<HTMLInputElement | null>, open: () => void) => {
      fileInputRef.current = ref.current
      // eslint-disable-next-line react-hooks/immutability
      openRef.current = open
    }, []),
    controller = useMemo<PromptInputController>(
      () => ({
        __registerFileInput,
        attachments,
        textInput: {
          clear: clearInput,
          setInput: setTextInput,
          value: textInput
        }
      }),
      [textInput, clearInput, attachments, __registerFileInput]
    )

  return (
    <PromptInputContext value={controller}>
      <ProviderAttachmentsContext value={attachments}>{children}</ProviderAttachmentsContext>
    </PromptInputContext>
  )
}

const LocalAttachmentsContext = createContext<AttachmentsContext | null>(null)

export const usePromptInputAttachments = () => {
  const provider = useOptionalProviderAttachments(),
    local = use(LocalAttachmentsContext),
    context = provider ?? local
  if (!context) throw new Error('usePromptInputAttachments must be used within a PromptInput or PromptInputProvider')

  return context
}

export type PromptInputActionAddAttachmentsProps = ComponentProps<typeof DropdownMenuItem> & {
  label?: string
}

export type PromptInputAttachmentProps = HTMLAttributes<HTMLDivElement> & {
  className?: string
  data: FileUIPart & { id: string }
}

export type PromptInputAttachmentsProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  children: (attachment: FileUIPart & { id: string }) => ReactNode
}

export const PromptInputAttachment = ({ className, data, ...props }: PromptInputAttachmentProps) => {
  const attachments = usePromptInputAttachments(),
    mediaType = data.mediaType.startsWith('image/') && data.url ? 'image' : 'file'

  return (
    <div
      className={cn(
        'group relative size-14 rounded-md border',
        className,
        mediaType === 'image' ? 'size-14' : 'h-8 w-auto max-w-full'
      )}
      key={data.id}
      {...props}>
      {mediaType === 'image' ? (
        <Image
          alt={data.filename ?? 'attachment'}
          className='size-full rounded-md object-cover'
          height={56}
          src={data.url}
          width={56}
        />
      ) : (
        <div className='flex size-full max-w-full cursor-pointer items-center justify-start gap-2 overflow-hidden px-2 text-muted-foreground'>
          <PaperclipIcon className='size-4 shrink-0' />
          <Tooltip delayDuration={400}>
            <TooltipTrigger className='min-w-0 flex-1'>
              <h4 className='w-full truncate text-left text-sm font-medium'>{data.filename ?? 'Unknown file'}</h4>
            </TooltipTrigger>
            <TooltipContent>
              <div className='text-xs text-muted-foreground'>
                <h4 className='max-w-[240px] overflow-hidden text-left text-sm font-semibold break-words whitespace-normal'>
                  {data.filename ?? 'Unknown file'}
                </h4>
                {data.mediaType ? <div>{data.mediaType}</div> : null}
              </div>
            </TooltipContent>
          </Tooltip>
        </div>
      )}
      <Button
        aria-label='Remove attachment'
        className='absolute -top-1.5 -right-1.5 size-6 rounded-full opacity-0 group-hover:opacity-100'
        onClick={() => attachments.remove(data.id)}
        size='icon'
        type='button'
        variant='outline'>
        <XIcon className='size-3' />
      </Button>
    </div>
  )
}

export const PromptInputAttachments = ({ children, className, ...props }: PromptInputAttachmentsProps) => {
  const attachments = usePromptInputAttachments(),
    [height, setHeight] = useState(0),
    contentRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = contentRef.current
    if (!el) return

    const ro = new ResizeObserver(() => {
      setHeight(el.getBoundingClientRect().height)
    })
    ro.observe(el)
    setHeight(el.getBoundingClientRect().height)
    return () => ro.disconnect()
  }, [])

  useLayoutEffect(() => {
    const el = contentRef.current
    if (!el) return

    setHeight(el.getBoundingClientRect().height)
  }, [attachments.files.length])

  if (attachments.files.length === 0) return null

  return (
    <InputGroupAddon
      align='block-start'
      aria-live='polite'
      className={cn('overflow-hidden transition-[height] duration-200 ease-out', className)}
      style={{ height: attachments.files.length ? height : 0 }}
      {...props}>
      <div className='space-y-2 py-1' ref={contentRef}>
        <div className='flex flex-wrap gap-2'>
          {attachments.files
            .filter(f => !(f.mediaType.startsWith('image/') && f.url))
            .map(file => (
              <Fragment key={file.id}>{children(file)}</Fragment>
            ))}
        </div>
        <div className='flex flex-wrap gap-2'>
          {attachments.files
            .filter(f => f.mediaType.startsWith('image/') && f.url)
            .map(file => (
              <Fragment key={file.id}>{children(file)}</Fragment>
            ))}
        </div>
      </div>
    </InputGroupAddon>
  )
}

export const PromptInputActionAddAttachments = ({
  label = 'Add photos or files',
  ...props
}: PromptInputActionAddAttachmentsProps) => {
  const attachments = usePromptInputAttachments()

  return (
    <DropdownMenuItem
      {...props}
      onSelect={e => {
        e.preventDefault()
        attachments.openFileDialog()
      }}>
      <ImageIcon className='mr-2 size-4' /> {label}
    </DropdownMenuItem>
  )
}

export interface PromptInputMessage {
  files?: FileUIPart[]
  text?: string
}

export type PromptInputProps = Omit<HTMLAttributes<HTMLFormElement>, 'onSubmit'> & {
  accept?: string
  globalDrop?: boolean
  maxFiles?: number
  maxFileSize?: number
  multiple?: boolean
  onError?: (err: { code: 'accept' | 'max_file_size' | 'max_files'; message: string }) => void
  onSubmit: (message: PromptInputMessage, event: FormEvent<HTMLFormElement>) => Promise<void> | void
  syncHiddenInput?: boolean
}

const convertBlobUrlToDataUrl = async (url: string): Promise<string> => {
    const response = await fetch(url),
      blob = await response.blob()
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result as string)
      /* oxlint-disable unicorn/prefer-add-event-listener */
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  },
  onDragOver = (e: DragEvent) => {
    if (e.dataTransfer?.types.includes('Files')) e.preventDefault()
  }

export const PromptInput = ({
  accept,
  children,
  className,
  globalDrop,
  maxFiles,
  maxFileSize,
  multiple,
  onError,
  onSubmit,
  syncHiddenInput,
  ...props
}: PromptInputProps) => {
  // eslint-disable-next-line @typescript-eslint/non-nullable-type-assertion-style
  const controller = useOptionalPromptInputController() as PromptInputController,
    usingProvider = Boolean(controller),
    inputRef = useRef<HTMLInputElement | null>(null),
    anchorRef = useRef<HTMLSpanElement>(null),
    formRef = useRef<HTMLFormElement | null>(null)

  useEffect(() => {
    const root = anchorRef.current?.closest('form')
    if (root instanceof HTMLFormElement) formRef.current = root
  }, [])

  const [items, setItems] = useState<(FileUIPart & { id: string })[]>([]),
    files = usingProvider ? controller.attachments.files : items,
    openFileDialogLocal = useCallback(() => {
      inputRef.current?.click()
    }, []),
    matchesAccept = useCallback(
      (f: File) => {
        if (!accept || accept.trim() === '') return true

        if (accept.includes('image/*')) return f.type.startsWith('image/')

        return true
      },
      [accept]
    ),
    addLocal = useCallback(
      (fileList: File[] | FileList) => {
        const incoming = [...fileList],
          accepted = incoming.filter(f => matchesAccept(f))
        if (incoming.length && accepted.length === 0) {
          onError?.({
            code: 'accept',
            message: 'No files match the accepted types.'
          })
          return
        }
        const withinSize = (f: File) => (maxFileSize ? f.size <= maxFileSize : true),
          sized = accepted.filter(withinSize)
        if (accepted.length > 0 && sized.length === 0) {
          onError?.({
            code: 'max_file_size',
            message: 'All files exceed the maximum size.'
          })
          return
        }

        setItems(prev => {
          const capacity = typeof maxFiles === 'number' ? Math.max(0, maxFiles - prev.length) : undefined,
            capped = typeof capacity === 'number' ? sized.slice(0, capacity) : sized
          if (typeof capacity === 'number' && sized.length > capacity)
            onError?.({
              code: 'max_files',
              message: 'Too many files. Some were not added.'
            })

          const next: (FileUIPart & { id: string })[] = []
          for (const file of capped)
            next.push({
              filename: file.name,
              id: nanoid(),
              mediaType: file.type,
              type: 'file',
              url: URL.createObjectURL(file)
            })

          return [...prev, ...next]
        })
      },
      [matchesAccept, maxFiles, maxFileSize, onError]
    ),
    add = usingProvider ? (f: File[] | FileList) => controller.attachments.add(f) : addLocal,
    remove = usingProvider
      ? (id: string) => controller.attachments.remove(id)
      : (id: string) =>
          setItems(prev => {
            const found = prev.find(file => file.id === id)
            if (found?.url) URL.revokeObjectURL(found.url)

            return prev.filter(file => file.id !== id)
          }),
    clear = usingProvider
      ? () => controller.attachments.clear()
      : () =>
          setItems(prev => {
            for (const file of prev) if (file.url) URL.revokeObjectURL(file.url)

            return []
          }),
    openFileDialog = usingProvider ? () => controller.attachments.openFileDialog() : openFileDialogLocal

  useEffect(() => {
    if (!usingProvider) return
    controller.__registerFileInput(inputRef, () => inputRef.current?.click())
  }, [usingProvider, controller])

  useEffect(() => {
    if (syncHiddenInput && inputRef.current && files.length === 0) inputRef.current.value = ''
  }, [files, syncHiddenInput])

  useEffect(() => {
    const form = formRef.current
    if (!form) return

    const onDrop = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault()

      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) add(e.dataTransfer.files)
    }
    form.addEventListener('dragover', onDragOver)
    form.addEventListener('drop', onDrop)
    return () => {
      form.removeEventListener('dragover', onDragOver)
      form.removeEventListener('drop', onDrop)
    }
  }, [add])

  useEffect(() => {
    if (!globalDrop) return

    const onDrop = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault()

      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) add(e.dataTransfer.files)
    }
    document.addEventListener('dragover', onDragOver)
    document.addEventListener('drop', onDrop)
    return () => {
      document.removeEventListener('dragover', onDragOver)
      document.removeEventListener('drop', onDrop)
    }
  }, [add, globalDrop])

  useEffect(
    () => () => {
      if (!usingProvider) for (const f of files) if (f.url) URL.revokeObjectURL(f.url)
    },
    [usingProvider, files]
  )

  const handleChange: ChangeEventHandler<HTMLInputElement> = event => {
      if (event.currentTarget.files) add(event.currentTarget.files)
    },
    ctx = useMemo<AttachmentsContext>(
      () => ({
        add,
        clear,
        fileInputRef: inputRef,
        files: files.map(item => ({ ...item, id: item.id })),
        openFileDialog,
        remove
      }),
      [files, add, remove, clear, openFileDialog]
    ),
    handleSubmit: FormEventHandler<HTMLFormElement> = event => {
      event.preventDefault()

      const form = event.currentTarget,
        text = usingProvider
          ? controller.textInput.value
          : (() => {
              const formData = new FormData(form)
              return (formData.get('message') as string) || ''
            })()

      if (!usingProvider) form.reset()

      // oxlint-disable promise/catch-or-return
      // biome-ignore lint/nursery/noFloatingPromises: x
      Promise.all(
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        files.map(async ({ id, ...item }) => {
          if (item.url.startsWith('blob:'))
            return {
              ...item,
              url: await convertBlobUrlToDataUrl(item.url)
            }

          return item
        })
      ).then((convertedFiles: FileUIPart[]) => {
        try {
          const result = onSubmit({ files: convertedFiles, text }, event)

          if (result instanceof Promise)
            result
              .then(() => {
                clear()
                if (usingProvider) controller.textInput.clear()
              })
              .catch(() => {
                //
              })
          else {
            clear()
            if (usingProvider) controller.textInput.clear()
          }
        } catch {
          //
        }
      })
    },
    inner = (
      <>
        <span aria-hidden='true' className='hidden' ref={anchorRef} />
        <input
          accept={accept}
          aria-label='Upload files'
          className='hidden'
          multiple={multiple}
          onChange={handleChange}
          ref={inputRef}
          title='Upload files'
          type='file'
        />
        <form className={cn('w-full', className)} onSubmit={handleSubmit} {...props}>
          <InputGroup>{children}</InputGroup>
        </form>
      </>
    )

  return usingProvider ? inner : <LocalAttachmentsContext value={ctx}>{inner}</LocalAttachmentsContext>
}

export type PromptInputBodyProps = HTMLAttributes<HTMLDivElement>

export const PromptInputBody = ({ className, ...props }: PromptInputBodyProps) => (
  <div className={cn('contents', className)} {...props} />
)

export type PromptInputTextareaProps = ComponentProps<typeof InputGroupTextarea>

const handleKeyDown: KeyboardEventHandler<HTMLTextAreaElement> = e => {
  if (e.key === 'Enter') {
    if (e.nativeEvent.isComposing) return
    if (e.shiftKey) return
    e.preventDefault()
    e.currentTarget.form?.requestSubmit()
  }
}

export const PromptInputTextarea = ({
  className,
  onChange,
  placeholder = 'What would you like to know?',
  ...props
}: PromptInputTextareaProps) => {
  const controller = useOptionalPromptInputController(),
    attachments = usePromptInputAttachments(),
    handlePaste: ClipboardEventHandler<HTMLTextAreaElement> = event => {
      const { items } = event.clipboardData

      if (!items.length) return

      const files: File[] = []

      for (const item of items)
        if (item.kind === 'file') {
          const file = item.getAsFile()
          if (file) files.push(file)
        }

      if (files.length > 0) {
        event.preventDefault()
        attachments.add(files)
      }
    },
    controlledProps = controller
      ? {
          onChange: (e: ChangeEvent<HTMLTextAreaElement>) => {
            controller.textInput.setInput(e.currentTarget.value)
            onChange?.(e)
          },
          value: controller.textInput.value
        }
      : {
          onChange
        }

  return (
    <InputGroupTextarea
      className={cn('field-sizing-content max-h-48 min-h-16', className)}
      name='message'
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      placeholder={placeholder}
      {...props}
      {...controlledProps}
    />
  )
}

export type PromptInputToolbarProps = Omit<ComponentProps<typeof InputGroupAddon>, 'align'>

export const PromptInputToolbar = ({ className, ...props }: PromptInputToolbarProps) => (
  <InputGroupAddon align='block-end' className={cn('justify-between gap-1', className)} {...props} />
)

export type PromptInputToolsProps = HTMLAttributes<HTMLDivElement>

export const PromptInputTools = ({ className, ...props }: PromptInputToolsProps) => (
  <div className={cn('flex items-center gap-1', className)} {...props} />
)

export type PromptInputButtonProps = ComponentProps<typeof InputGroupButton>

export const PromptInputButton = ({ className, size, variant = 'ghost', ...props }: PromptInputButtonProps) => {
  const newSize = size ?? (Children.count(props.children) > 1 ? 'sm' : 'icon-sm')

  return <InputGroupButton className={cn(className)} size={newSize} type='button' variant={variant} {...props} />
}

export type PromptInputActionMenuProps = ComponentProps<typeof DropdownMenu>
export const PromptInputActionMenu = (props: PromptInputActionMenuProps) => <DropdownMenu {...props} />

export type PromptInputActionMenuTriggerProps = PromptInputButtonProps

export const PromptInputActionMenuTrigger = ({ children, className, ...props }: PromptInputActionMenuTriggerProps) => (
  <DropdownMenuTrigger asChild>
    <PromptInputButton className={className} {...props}>
      {children ?? <PlusIcon className='size-4' />}
    </PromptInputButton>
  </DropdownMenuTrigger>
)

export type PromptInputActionMenuContentProps = ComponentProps<typeof DropdownMenuContent>
export const PromptInputActionMenuContent = ({ className, ...props }: PromptInputActionMenuContentProps) => (
  <DropdownMenuContent align='start' className={cn(className)} {...props} />
)

export type PromptInputActionMenuItemProps = ComponentProps<typeof DropdownMenuItem>
export const PromptInputActionMenuItem = ({ className, ...props }: PromptInputActionMenuItemProps) => (
  <DropdownMenuItem className={cn(className)} {...props} />
)

export type PromptInputSubmitProps = ComponentProps<typeof InputGroupButton> & {
  status?: ChatStatus
}

export const PromptInputSubmit = ({
  children,
  className,
  size = 'icon-sm',
  status,
  variant = 'default',
  ...props
}: PromptInputSubmitProps) => {
  let Icon = <SendIcon className='size-4' />

  if (status === 'submitted') Icon = <Loader2Icon className='size-4 animate-spin' />
  else if (status === 'streaming') Icon = <SquareIcon className='size-4' />
  else if (status === 'error') Icon = <XIcon className='size-4' />

  return (
    <InputGroupButton aria-label='Submit' className={cn(className)} size={size} type='submit' variant={variant} {...props}>
      {children ?? Icon}
    </InputGroupButton>
  )
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  onend: ((this: SpeechRecognition, ev: Event) => unknown) | null
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => unknown) | null
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => unknown) | null
  onstart: ((this: SpeechRecognition, ev: Event) => unknown) | null
  start: () => void
  stop: () => void
}

interface SpeechRecognitionAlternative {
  confidence: number
  transcript: string
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string
}

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList
}

interface SpeechRecognitionResult {
  [index: number]: SpeechRecognitionAlternative
  isFinal: boolean
  item: (index: number) => SpeechRecognitionAlternative
  readonly length: number
}

interface SpeechRecognitionResultList {
  [index: number]: SpeechRecognitionResult
  item: (index: number) => SpeechRecognitionResult
  readonly length: number
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition
    webkitSpeechRecognition: new () => SpeechRecognition
  }
}

export type PromptInputSpeechButtonProps = ComponentProps<typeof PromptInputButton> & {
  onTranscriptionChange?: (text: string) => void
  textareaRef?: RefObject<HTMLTextAreaElement | null>
}

export const PromptInputSpeechButton = ({
  className,
  onTranscriptionChange,
  textareaRef,
  ...props
}: PromptInputSpeechButtonProps) => {
  const [isListening, setIsListening] = useState(false),
    [recognition, setRecognition] = useState<null | SpeechRecognition>(null),
    recognitionRef = useRef<null | SpeechRecognition>(null)

  useEffect(() => {
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      const SpeechRecog = window.SpeechRecognition || window.webkitSpeechRecognition,
        speechRecognition = new SpeechRecog()

      speechRecognition.continuous = true
      speechRecognition.interimResults = true
      speechRecognition.lang = 'en-US'

      speechRecognition.onstart = () => {
        setIsListening(true)
      }

      speechRecognition.onend = () => {
        setIsListening(false)
      }

      speechRecognition.onresult = event => {
        let finalTranscript = ''

        // eslint-disable-next-line @typescript-eslint/prefer-for-of
        for (let i = 0; i < event.results.length; i += 1)
          if (event.results[i]?.isFinal) finalTranscript += event.results[i]?.[0]?.transcript

        if (finalTranscript.length && textareaRef?.current) {
          const textarea = textareaRef.current,
            currentValue = textarea.value,
            newValue = currentValue + (currentValue ? ' ' : '') + finalTranscript

          textarea.value = newValue
          textarea.dispatchEvent(new Event('input', { bubbles: true }))
          onTranscriptionChange?.(newValue)
        }
      }

      speechRecognition.onerror = event => {
        console.error('Speech recognition error:', event.error)
        setIsListening(false)
      }

      recognitionRef.current = speechRecognition
      setRecognition(speechRecognition)
    }

    return () => {
      if (recognitionRef.current) recognitionRef.current.stop()
    }
  }, [textareaRef, onTranscriptionChange])

  const toggleListening = useCallback(() => {
    if (!recognition) return

    if (isListening) recognition.stop()
    else recognition.start()
  }, [recognition, isListening])

  return (
    <PromptInputButton
      className={cn(
        'relative transition-all duration-200',
        isListening && 'animate-pulse bg-accent text-accent-foreground',
        className
      )}
      disabled={!recognition}
      onClick={toggleListening}
      {...props}>
      <MicIcon className='size-4' />
    </PromptInputButton>
  )
}

export type PromptInputModelSelectProps = ComponentProps<typeof Select>

export const PromptInputModelSelect = (props: PromptInputModelSelectProps) => <Select {...props} />

export type PromptInputModelSelectTriggerProps = ComponentProps<typeof SelectTrigger>

export const PromptInputModelSelectTrigger = ({ className, ...props }: PromptInputModelSelectTriggerProps) => (
  <SelectTrigger
    className={cn(
      'border-none bg-transparent font-medium text-muted-foreground shadow-none transition-colors',
      'hover:bg-accent hover:text-foreground [&[aria-expanded="true"]]:bg-accent [&[aria-expanded="true"]]:text-foreground',
      className
    )}
    {...props}
  />
)

export type PromptInputModelSelectContentProps = ComponentProps<typeof SelectContent>

export const PromptInputModelSelectContent = ({ className, ...props }: PromptInputModelSelectContentProps) => (
  <SelectContent className={cn(className)} {...props} />
)

export type PromptInputModelSelectItemProps = ComponentProps<typeof SelectItem>

export const PromptInputModelSelectItem = ({ className, ...props }: PromptInputModelSelectItemProps) => (
  <SelectItem className={cn(className)} {...props} />
)

export type PromptInputModelSelectValueProps = ComponentProps<typeof SelectValue>

export const PromptInputModelSelectValue = ({ className, ...props }: PromptInputModelSelectValueProps) => (
  <SelectValue className={cn(className)} {...props} />
)
