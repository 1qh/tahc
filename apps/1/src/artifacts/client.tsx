import type { Monaco } from '@monaco-editor/react'

import { Response } from '@a/ui/ai-elements/response'
import { Spinner } from '@a/ui/spinner'
import { DiffEditor } from '@monaco-editor/react'
import { Copy, History, Lightbulb, PenTool, Redo, Undo } from 'lucide-react'
import { useTheme } from 'next-themes'
import { toast } from 'sonner'

import { Artifact } from '~/components/create-artifact'

export const textArtifact = new Artifact({
  actions: [
    {
      description: 'View changes',
      icon: <History />,
      onClick: ({ handleVersionChange }) => handleVersionChange('toggle')
    },
    {
      description: 'Previous version',
      icon: <Undo />,
      isDisabled: ({ currentVersionIndex }) => currentVersionIndex === 0,
      onClick: ({ handleVersionChange }) => handleVersionChange('prev')
    },
    {
      description: 'Next version',
      icon: <Redo />,
      isDisabled: ({ isCurrentVersion }) => isCurrentVersion,
      onClick: ({ handleVersionChange }) => handleVersionChange('next')
    },
    {
      description: 'Copy to clipboard',
      icon: <Copy />,
      onClick: ({ content }) => {
        navigator.clipboard.writeText(content)
        toast.success('Copied to clipboard!')
      }
    }
  ],
  content: ({ content, currentVersionIndex, getDocAt, isLoading, mode }) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const { theme } = useTheme(),
      themeName = 'custom'
    if (isLoading) return <Spinner />
    if (mode === 'diff')
      return (
        <DiffEditor
          beforeMount={({ editor }: Monaco) => {
            editor.defineTheme(themeName, {
              base: theme === 'dark' ? 'vs-dark' : 'vs',
              colors: {
                'editor.background': '#00000000',
                'editor.lineHighlightBackground': '#00000000',
                'editor.lineHighlightBorder': '#00000000',
                'editorCursor.foreground': '#00000000'
              },
              inherit: true,
              rules: []
            })
          }}
          className='pl-4'
          modified={getDocAt(currentVersionIndex)}
          options={{
            contextmenu: false,
            folding: false,
            foldingHighlight: false,
            fontFamily: 'BlinkMacSystemFont',
            fontSize: 15,
            glyphMargin: false,
            letterSpacing: -0.3,
            lineNumbers: 'off',
            matchBrackets: 'never',
            minimap: { enabled: false },
            occurrencesHighlight: 'off',
            padding: { bottom: 80, top: 15 },
            quickSuggestions: false,
            readOnly: true,
            renderIndicators: false,
            renderOverviewRuler: false,
            renderSideBySide: false,
            renderWhitespace: 'none',
            scrollbar: {
              horizontal: 'hidden',
              useShadows: false,
              verticalScrollbarSize: 10,
              verticalSliderSize: 10
            },
            scrollBeyondLastLine: false,
            selectionHighlight: false,
            wordWrap: 'on'
          }}
          original={getDocAt(0)}
          theme={themeName}
        />
      )
    return (
      <div className='mx-auto max-w-5xl px-8 pt-4 pb-18 whitespace-pre-line'>
        <Response>{content}</Response>
      </div>
    )
  },
  description: 'Useful for text content, like drafting essays and emails.',
  onStreamPart: ({ setArtifact, streamPart }) => {
    if (streamPart.type === 'data-textDelta')
      setArtifact(a => ({
        ...a,
        content: a.content + streamPart.data,
        isVisible: a.status === 'streaming' && a.content.length > 400 && a.content.length < 450 ? true : a.isVisible,
        status: 'streaming'
      }))
  },
  toolbar: [
    {
      description: 'Add final polish',
      icon: <PenTool />,
      onClick: ({ sendMessage }) => {
        sendMessage({
          parts: [
            {
              text: 'Please add final polish and check for grammar, add section titles for better structure, and ensure everything reads smoothly.',
              type: 'text'
            }
          ],
          role: 'user'
        })
      }
    },
    {
      description: 'Adjust reading level',
      icon: <Lightbulb />,
      onClick: () => null
    }
  ]
})
