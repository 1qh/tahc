import { useCallback, useEffect, useRef, useState } from 'react'
import useSWR from 'swr'

type ScrollFlag = false | ScrollBehavior

export const useScrollToBottom = () => {
  const containerRef = useRef<HTMLDivElement>(null),
    endRef = useRef<HTMLDivElement>(null),
    [isAtBottom, setIsAtBottom] = useState(true),
    { data: scrollBehavior = false, mutate: setScrollBehavior } = useSWR<ScrollFlag>('messages:should-scroll', null, {
      fallbackData: false
    }),
    handleScroll = useCallback(() => {
      if (!containerRef.current) return
      const { clientHeight, scrollHeight, scrollTop } = containerRef.current
      setIsAtBottom(scrollTop + clientHeight >= scrollHeight - 100)
    }, [])

  useEffect(() => {
    if (!containerRef.current) return
    const container = containerRef.current,
      resizeObserver = new ResizeObserver(() => {
        requestAnimationFrame(() => {
          handleScroll()
        })
      }),
      mutationObserver = new MutationObserver(() => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            handleScroll()
          })
        })
      })
    resizeObserver.observe(container)
    mutationObserver.observe(container, {
      attributeFilter: ['style', 'class', 'data-state'],
      attributes: true,
      childList: true,
      subtree: true
    })
    handleScroll()
    return () => {
      resizeObserver.disconnect()
      mutationObserver.disconnect()
    }
  }, [handleScroll])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    container.addEventListener('scroll', handleScroll)
    handleScroll()
    return () => {
      container.removeEventListener('scroll', handleScroll)
    }
  }, [handleScroll])

  useEffect(() => {
    if (scrollBehavior && containerRef.current) {
      const container = containerRef.current,
        scrollOptions: ScrollToOptions = {
          behavior: scrollBehavior,
          top: container.scrollHeight
        }
      container.scrollTo(scrollOptions)
      setScrollBehavior(false)
    }
  }, [scrollBehavior, setScrollBehavior])

  const scrollToBottom = useCallback(
      (currentScrollBehavior: ScrollBehavior = 'smooth') => {
        setScrollBehavior(currentScrollBehavior)
      },
      [setScrollBehavior]
    ),
    onViewportEnter = () => setIsAtBottom(true),
    onViewportLeave = () => setIsAtBottom(false)
  return { containerRef, endRef, isAtBottom, onViewportEnter, onViewportLeave, scrollToBottom }
}
