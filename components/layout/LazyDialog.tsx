'use client'

import { createElement, useEffect } from 'react'

import PartLoadingDialog from '@/components/layout/PartLoadingDialog'
import { usePartLoad } from '@/hooks/usePartLoad'
import { useLoadedPart, type LazyPart } from '@/lib/lazyPart'

interface LazyDialogProps<P> {
  part: LazyPart<P>
  /** The props of the dialog itself. */
  props: P
  open: boolean
  onClose: () => void
  label: string
}

/**
 * A dialog whose code is fetched the first time it opens. Until then a small loading
 * dialog takes its place at once; Esc closes that too.
 */
export default function LazyDialog<P extends object>({
  part,
  props,
  open,
  onClose,
  label
}: LazyDialogProps<P>) {
  const Part = useLoadedPart(part)
  if (Part) return createElement(Part, props)
  return open ? <Loading part={part} label={label} onClose={onClose} /> : null
}

function Loading<P>({
  part,
  label,
  onClose
}: Pick<LazyDialogProps<P>, 'part' | 'label' | 'onClose'>) {
  const { state, start } = usePartLoad(part)
  useEffect(() => {
    void start()
  }, [start])
  return (
    <PartLoadingDialog
      label={label}
      state={state}
      onRetry={() => void start()}
      onClose={onClose}
    />
  )
}
