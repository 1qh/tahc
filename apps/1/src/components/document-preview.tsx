'use client'

import type { Document } from '@a/db/schema'
import type { MouseEvent, RefObject } from 'react'

import { Response } from '@a/ui/ai-elements/response'
import { Spinner } from '@a/ui/spinner'
import equal from 'fast-deep-equal'
import { FileText, Maximize } from 'lucide-react'
import { memo, useCallback, useEffect, useMemo, useRef } from 'react'
import useSWR from 'swr'

import { useArtifact } from '~/hooks/use-artifact'
import { fetcher } from '~/utils'

import type { UIArtifact } from './artifact'

import { DocumentToolCall, DocumentToolResult } from './document'

interface ArtifactResult {
  id: string
  title: string
}

const PureHitboxLayer = ({
    hitboxRef,
    result,
    setArtifact
  }: {
    hitboxRef: RefObject<HTMLDivElement | null>
    result: ArtifactResult
    setArtifact: (updaterFn: ((currentArtifact: UIArtifact) => UIArtifact) | UIArtifact) => void
  }) => {
    const handleClick = useCallback(
      (event: MouseEvent<HTMLElement>) => {
        const bb = event.currentTarget.getBoundingClientRect()
        setArtifact(a =>
          a.status === 'streaming'
            ? { ...a, isVisible: true }
            : {
                ...a,
                boundingBox: { height: bb.height, left: bb.x, top: bb.y, width: bb.width },
                documentId: result.id,
                isVisible: true,
                title: result.title
              }
        )
      },
      [setArtifact, result]
    )
    return (
      <div
        aria-hidden='true'
        className='absolute top-0 left-0 z-[1] size-full rounded-xl'
        onClick={handleClick}
        ref={hitboxRef}
        role='presentation'
      />
    )
  },
  HitboxLayer = memo(PureHitboxLayer, (prevProps, nextProps) => {
    if (!equal(prevProps.result, nextProps.result)) return false
    return true
  }),
  PureDocumentHeader = ({ isStreaming, title }: { isStreaming: boolean; title: string }) => (
    <div className='flex items-center gap-2 p-3 [&>svg]:stroke-1 [&>svg]:text-muted-foreground'>
      {isStreaming ? <Spinner /> : <FileText />}
      {title}
      <Maximize className='ml-auto transition-all duration-300 group-hover:scale-125 group-hover:stroke-2 group-hover:text-foreground' />
    </div>
  ),
  DocumentHeader = memo(PureDocumentHeader, (prevProps, nextProps) => {
    if (prevProps.title !== nextProps.title) return false
    if (prevProps.isStreaming !== nextProps.isStreaming) return false
    return true
  })

interface DocumentPreviewProps {
  args?: {
    content?: string
    error?: string
    id?: string
    isUpdate?: boolean
    title?: string
  }
  isReadonly: boolean
  result?: ArtifactResult
}

export const DocumentPreview = ({ args, isReadonly, result }: DocumentPreviewProps) => {
  const { artifact, setArtifact } = useArtifact(),
    { data: documents, isLoading: isDocumentsFetching } = useSWR<Document[]>(
      result ? `/api/document?id=${result.id}` : null,
      fetcher
    ),
    previewDocument = useMemo(() => documents?.at(-1), [documents]),
    hitboxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const bb = hitboxRef.current?.getBoundingClientRect()
    if (artifact.documentId && bb)
      setArtifact(a => ({ ...a, boundingBox: { height: bb.height, left: bb.x, top: bb.y, width: bb.width } }))
  }, [artifact.documentId, setArtifact])

  if (artifact.isVisible) {
    if (result)
      return <DocumentToolResult isReadonly={isReadonly} result={{ id: result.id, title: result.title }} type='create' />
    if (args)
      return (
        <DocumentToolCall
          args={{
            title: args.title ?? ''
          }}
          isReadonly={isReadonly}
          type='create'
        />
      )
  }
  if (isDocumentsFetching) return <Spinner />

  const document =
    previewDocument ??
    (artifact.status === 'streaming'
      ? {
          content: artifact.content,
          createdAt: new Date(),
          id: artifact.documentId,
          title: artifact.title,
          userId: 'noop'
        }
      : null)
  if (!document) return null

  return args ? null : (
    <div className='group relative my-3 w-full cursor-pointer overflow-hidden rounded-2xl border bg-background shadow-sm transition-all duration-300 hover:scale-[101%] hover:shadow-2xl hover:drop-shadow-2xl'>
      <HitboxLayer hitboxRef={hitboxRef} result={result ?? { id: '', title: '' }} setArtifact={setArtifact} />
      <DocumentHeader isStreaming={artifact.status === 'streaming'} title={document.title} />
      <Response className='h-80 px-3 whitespace-pre-line sm:px-6'>{document.content}</Response>
    </div>
  )
}
