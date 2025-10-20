'use client'

import { useEffect, useRef } from 'react'

import { textArtifact } from '~/artifacts/client'
import { initialArtifactData, useArtifact } from '~/hooks/use-artifact'

import { useDataStream } from './data-stream-provider'

export const DataStreamHandler = () => {
  const { dataStream } = useDataStream(),
    { artifact, setArtifact, setMetadata } = useArtifact(),
    lastProcessedIndex = useRef(-1)
  useEffect(() => {
    if (!dataStream.length) return
    const newDeltas = dataStream.slice(lastProcessedIndex.current + 1)
    lastProcessedIndex.current = dataStream.length - 1
    for (const delta of newDeltas) {
      textArtifact.onStreamPart({
        setArtifact,
        // eslint-disable-next-line @typescript-eslint/no-misused-promises
        setMetadata,
        streamPart: delta
      })
      setArtifact(a => {
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        if (!a) return { ...initialArtifactData, status: 'streaming' }
        // eslint-disable-next-line @typescript-eslint/switch-exhaustiveness-check
        switch (delta.type) {
          case 'data-clear':
            return { ...a, content: '', status: 'streaming' }
          case 'data-finish':
            return { ...a, status: 'idle' }
          case 'data-id':
            return { ...a, documentId: delta.data, status: 'streaming' }
          case 'data-title':
            return { ...a, status: 'streaming', title: delta.data }
          default:
            return a
        }
      })
    }
  }, [dataStream, setArtifact, setMetadata, artifact])

  return null
}
