'use client'

import 'd3-transition'

import { select } from 'd3-selection'
import { type ZoomBehavior } from 'd3-zoom'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore
} from 'react'
import { createPortal } from 'react-dom'

import BubbleTreeToolbar from '@/components/tree/BubbleTreeToolbar'
import ExportButton from '@/components/tree/ExportButton'
import { useAvatarUrl } from '@/context/AvatarUrlContext'
import { buildBubbleGraph, GraphLink, GraphNode } from '@/core/tree/bubbleGraph'
import { bubbleNodeLabel } from '@/core/tree/bubbleLayout'
import { Person, Relationship } from '@/core/types'
import { useBubbleTreeRender } from '@/hooks/useBubbleTreeRender'
import { useI18n } from '@/lib/i18n/useI18n'
import { prepareBubbleExport } from '@/utils/bubbleExport'
import { fitBubbleView } from '@/utils/bubbleTreeRenderer'

// The toolbar row above the canvas (MembersViews), shared with the tree and
// mind map views. Read after hydration; null on the server.
const noSubscribe = () => () => {}
const toolbarSlot = () => document.getElementById('tree-toolbar-portal')
const noSlot = () => null

// Theme colours of the map drawn by d3. CSS beats the SVG presentation
// attributes the renderer sets, and resolves var() (attributes don't).
const BUBBLE_STYLE = `
.bubble-map .bubble-link { stroke: var(--vui-color-border-strong); }
.bubble-map .bubble-link[data-highlighted] { stroke: var(--vui-color-primary-default); }
.bubble-map .bubble-node rect {
  fill: var(--vui-color-bg-raised);
  stroke: var(--vui-color-highlight-default);
  transition: fill 250ms ease, stroke 250ms ease;
}
.bubble-map .bubble-node[data-gender='male'] rect { stroke: var(--vui-color-info-default); }
.bubble-map .bubble-node[aria-pressed='true'] rect {
  fill: var(--vui-color-primary-soft);
  stroke: var(--vui-color-primary-default);
}
.bubble-map .bubble-node text { fill: var(--vui-color-text-default); }
`

export interface BubbleMapTreeProps {
  personsMap: Map<string, Person>
  relationships: Relationship[]
  roots: Person[]
  canEdit?: boolean
}

export default function BubbleMapTree({
  personsMap,
  relationships,
  roots,
  canEdit = false
}: BubbleMapTreeProps) {
  const { t } = useI18n()
  const avatarUrl = useAvatarUrl()
  const containerRef = useRef<HTMLDivElement>(null)
  const fullscreenRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [zoomLevel, setZoomLevel] = useState(1)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const { nodes, links } = useMemo(
    () => buildBubbleGraph(personsMap, relationships, roots),
    [personsMap, relationships, roots]
  )

  const effectiveSelectedNodeId =
    selectedNodeId && nodes.some((node) => node.id === selectedNodeId)
      ? selectedNodeId
      : null

  // Resolve descendants from the raw relationships. D3 mutates link
  // endpoints into GraphNode objects once the simulation starts.
  const highlightedNodeIds = useMemo(() => {
    if (!effectiveSelectedNodeId) return null

    const childrenByParent = new Map<string, string[]>()
    relationships.forEach((relationship) => {
      if (
        relationship.type !== 'biological_child' &&
        relationship.type !== 'adopted_child'
      ) {
        return
      }

      const children = childrenByParent.get(relationship.person_a) || []
      children.push(relationship.person_b)
      childrenByParent.set(relationship.person_a, children)
    })

    const descendantIds = new Set<string>([effectiveSelectedNodeId])
    const queue = [effectiveSelectedNodeId]

    while (queue.length > 0) {
      const parentId = queue.shift()!
      const children = childrenByParent.get(parentId) || []

      children.forEach((childId) => {
        if (!descendantIds.has(childId)) {
          descendantIds.add(childId)
          queue.push(childId)
        }
      })
    }

    return descendantIds
  }, [effectiveSelectedNodeId, relationships])

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === fullscreenRef.current)
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () =>
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  // Stable callbacks: the D3 effect depends on these, so identity churn here
  // would tear down and rebuild the simulation on every render.
  const handleZoomLevelChange = useCallback(
    (k: number) => setZoomLevel((prev) => (prev === k ? prev : k)),
    []
  )
  const handleSelectionClear = useCallback(() => setSelectedNodeId(null), [])
  const handleNodeClick = useCallback(
    (nodeId: string) =>
      setSelectedNodeId((currentId) => (currentId === nodeId ? null : nodeId)),
    []
  )
  const handleRenderError = useCallback(
    (renderError: Error) => setError(renderError),
    []
  )

  const canvasLabel = t('bubbleTreeLabel')
  const getNodeLabel = useCallback(
    (node: GraphNode) =>
      bubbleNodeLabel(node, (name, year) =>
        t('bubbleNodeBorn', { name, year: String(year) })
      ),
    [t]
  )

  useBubbleTreeRender({
    svgRef,
    containerRef,
    zoomRef,
    nodes,
    links,
    isFullscreen,
    avatarUrl,
    onZoomLevelChange: handleZoomLevelChange,
    onSelectionChange: handleSelectionClear,
    onNodeClick: handleNodeClick,
    onRenderError: handleRenderError,
    canvasLabel,
    getNodeLabel
  })

  // Update visual emphasis without rebuilding the force simulation.
  useEffect(() => {
    if (!svgRef.current) return

    const getNodeId = (endpoint: string | GraphNode) =>
      typeof endpoint === 'string' ? endpoint : endpoint.id

    const svg = select(svgRef.current)
    const nodeSelection = svg.selectAll<SVGGElement, GraphNode>('.bubble-node')
    const linkSelection = svg.selectAll<SVGLineElement, GraphLink>(
      '.bubble-link'
    )

    nodeSelection
      .transition()
      .duration(250)
      .style('opacity', (node) =>
        highlightedNodeIds && !highlightedNodeIds.has(node.id) ? 0.16 : 1
      )

    // Colours come from BUBBLE_STYLE (theme tokens), keyed on these
    // attributes; the renderer's own fill and stroke attributes lose to CSS.
    nodeSelection
      .attr('aria-pressed', (node) =>
        effectiveSelectedNodeId === node.id ? 'true' : 'false'
      )
      .attr('data-gender', (node) => node.people[0].gender)

    nodeSelection
      .select<SVGRectElement>('rect')
      .transition()
      .duration(250)
      .attr('stroke-width', (node) => {
        if (effectiveSelectedNodeId === node.id) return node.isRoot ? 6 : 4
        return node.isRoot ? 4 : 2
      })

    const isLinkHighlighted = (link: GraphLink) => {
      if (!highlightedNodeIds) return false
      const sourceId = getNodeId(link.source as string | GraphNode)
      const targetId = getNodeId(link.target as string | GraphNode)
      return (
        highlightedNodeIds.has(sourceId) && highlightedNodeIds.has(targetId)
      )
    }

    linkSelection.attr('data-highlighted', (link) =>
      isLinkHighlighted(link) ? '' : null
    )

    linkSelection
      .transition()
      .duration(250)
      .attr('stroke-opacity', (link) => {
        if (!highlightedNodeIds) return 0.6
        return isLinkHighlighted(link) ? 0.9 : 0.08
      })
      .attr('stroke-width', (link) => (isLinkHighlighted(link) ? 3 : 2))
    // Runs again after every redraw of the map (same inputs as the renderer),
    // so new nodes get their gender and selection attributes.
  }, [
    effectiveSelectedNodeId,
    highlightedNodeIds,
    nodes,
    links,
    isFullscreen,
    avatarUrl,
    getNodeLabel
  ])

  const changeZoom = (nextLevel: number) => {
    if (!svgRef.current || !zoomRef.current) return

    select(svgRef.current)
      .transition()
      .duration(180)
      .call(zoomRef.current.scaleTo, nextLevel)
  }

  // Back to the whole family in view
  const resetZoom = () => {
    if (!svgRef.current || !zoomRef.current) return
    fitBubbleView(svgRef.current, zoomRef.current, 220)
  }

  const slot = useSyncExternalStore(noSubscribe, toolbarSlot, noSlot)

  const toggleFullscreen = async () => {
    if (!fullscreenRef.current) return

    try {
      if (document.fullscreenElement === fullscreenRef.current) {
        await document.exitFullscreen()
      } else if (!document.fullscreenElement) {
        await fullscreenRef.current.requestFullscreen()
      }
    } catch (fullscreenError) {
      console.error('Fullscreen error:', fullscreenError)
    }
  }

  const toolbar = (
    <div className='flex flex-wrap items-center justify-center gap-2'>
      <BubbleTreeToolbar
        containerRef={containerRef}
        zoomRef={zoomRef}
        zoomLevel={zoomLevel}
        isFullscreen={isFullscreen}
        onZoomChange={changeZoom}
        onResetZoom={resetZoom}
        onToggleFullscreen={toggleFullscreen}
      />
      {canEdit && (
        <ExportButton
          targetId='bubble-export-container'
          prepare={prepareBubbleExport}
        />
      )}
    </div>
  )

  if (error) {
    return (
      <div className='absolute inset-0 flex items-center justify-center overflow-hidden rounded-lg border border-line bg-canvas p-4 text-center'>
        <span className='text-sm text-ink-muted'>
          {t('unsupportedBrowser', { error: error.message })}
        </span>
      </div>
    )
  }

  return (
    <div
      ref={fullscreenRef}
      className={`bubble-map absolute inset-0 overflow-hidden bg-canvas ${
        isFullscreen ? 'rounded-none border-0' : 'rounded-lg border border-line'
      }`}>
      <style dangerouslySetInnerHTML={{ __html: BUBBLE_STYLE }} />
      {/* In the toolbar row like the other views; inside the canvas in
          full screen, where that row is hidden. */}
      {slot && !isFullscreen ? (
        createPortal(toolbar, slot)
      ) : (
        <div className='absolute top-4 right-4 z-50'>{toolbar}</div>
      )}

      <div
        ref={containerRef}
        id='bubble-export-container'
        className='h-full w-full'>
        <svg ref={svgRef} className='block h-full w-full' />
      </div>
    </div>
  )
}
