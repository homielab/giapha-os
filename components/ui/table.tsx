'use client'

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode
} from 'react'

import { cx, mergeRefs } from '@/components/ui/vui'

export type TableSortDirection = 'ascending' | 'descending'
export type TableSort = { column: string; direction: TableSortDirection } | null

export interface TableLabels {
  /** Read while loading (a live status). */
  loading?: string
  /** Hidden text after a sorted column's name. */
  ascending?: string
  descending?: string
  /** Name of the select-all checkbox. */
  selectAll?: string
}

const LABELS: Required<TableLabels> = {
  loading: 'Đang tải dữ liệu',
  ascending: 'tăng dần',
  descending: 'giảm dần',
  selectAll: 'Chọn tất cả'
}

interface TableState {
  sort?: TableSort
  onSortChange?: (sort: TableSort) => void
  selected: string[]
  onSelectedChange?: (ids: string[]) => void
  rowIds: string[]
  labels: Required<TableLabels>
}

const TableContext = createContext<TableState>({
  selected: [],
  rowIds: [],
  labels: LABELS
})
const RowContext = createContext<string | undefined>(undefined)

export interface TableProps extends ComponentProps<'table'> {
  /** Names the table for screen readers; shown above it. */
  caption?: ReactNode
  /** Names the scrolling frame when there is no caption. */
  label?: string
  density?: 'normal' | 'compact'
  /** Classes for the scrolling frame. */
  wrapClassName?: string
  /** Props (and `ref`) for the scrolling frame; `className`, `ref` and the rest go to the <table>. */
  wrapProps?: ComponentProps<'div'>
  /** The sorted column and its direction (with onSortChange); you sort the rows. */
  sort?: TableSort
  onSortChange?: (sort: TableSort) => void
  /** Ids of the selected rows (with onSelectedChange). */
  selected?: string[]
  onSelectedChange?: (ids: string[]) => void
  /** Ids of the rows on screen, for the select-all checkbox. */
  rowIds?: string[]
  /** Keep the header row and / or the first column in view while the frame scrolls. */
  sticky?: 'header' | 'column' | 'both'
  /** Height of the frame with a sticky header (CSS length, 24rem by default). */
  maxHeight?: string
  /** Marks the table busy and says so to screen readers; show TableLoadingRows meanwhile. */
  loading?: boolean
  labels?: TableLabels
}

/** Rows of data to compare. Put data-align="end" on number cells (th and td), th scope="row" on the first cell of a row. */
export function Table({
  caption,
  label = 'Bảng',
  density = 'normal',
  className,
  wrapClassName,
  wrapProps,
  sort,
  onSortChange,
  selected = [],
  onSelectedChange,
  rowIds = [],
  sticky,
  maxHeight,
  loading = false,
  labels,
  children,
  ...props
}: TableProps) {
  const captionId = useId()
  const frame = useRef<HTMLDivElement>(null)
  // The frame can be focused while it scrolls, so keyboard users can scroll it;
  // focusable until measured, so it is never a scroll region out of reach
  const [scrolls, setScrolls] = useState(true)
  useEffect(() => {
    const el = frame.current
    if (!el) return
    const check = () =>
      setScrolls(
        el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight
      )
    const observer = new ResizeObserver(check)
    observer.observe(el)
    if (el.firstElementChild) observer.observe(el.firstElementChild)
    return () => observer.disconnect()
  }, [])
  const {
    ref: wrapRef,
    className: wrapPropsClassName,
    style: wrapStyle,
    ...rest
  } = wrapProps ?? {}
  const refs = useMemo(() => mergeRefs(frame, wrapRef), [wrapRef])
  const text = { ...LABELS, ...labels }
  const stuck = sticky === 'both' ? 'header column' : sticky
  return (
    <TableContext.Provider
      value={{
        sort,
        onSortChange,
        selected,
        onSelectedChange,
        rowIds,
        labels: text
      }}>
      <div
        role='region'
        aria-labelledby={caption ? captionId : undefined}
        aria-label={caption ? undefined : label}
        tabIndex={scrolls ? 0 : undefined}
        {...rest}
        style={
          maxHeight
            ? ({
                '--vui-table-max': maxHeight,
                ...wrapStyle
              } as ComponentProps<'div'>['style'])
            : wrapStyle
        }
        ref={refs}
        className={cx('vui-table-wrap', wrapClassName, wrapPropsClassName)}>
        <table
          className={cx('vui-table', className)}
          data-density={density === 'compact' ? 'compact' : undefined}
          data-sticky={stuck}
          aria-busy={loading || undefined}
          {...props}>
          {caption && <caption id={captionId}>{caption}</caption>}
          {children}
        </table>
        <span className='vui-sr-only' role='status'>
          {loading ? text.loading : ''}
        </span>
      </div>
    </TableContext.Provider>
  )
}

export interface TableSortHeaderProps extends ComponentProps<'th'> {
  /** The key passed to onSortChange. */
  column: string
}

/** A column header that sorts: a button inside the th; aria-sort says the order. Pressing it sorts ascending, again descending. */
export function TableSortHeader({
  column,
  children,
  className,
  ...props
}: TableSortHeaderProps) {
  const { sort, onSortChange, labels } = useContext(TableContext)
  const direction = sort?.column === column ? sort.direction : undefined
  return (
    <th
      scope='col'
      aria-sort={direction ?? 'none'}
      className={className}
      {...props}>
      <button
        type='button'
        className='vui-table-sort'
        onClick={() =>
          onSortChange?.({
            column,
            direction: direction === 'ascending' ? 'descending' : 'ascending'
          })
        }>
        {children}
        {direction && (
          <span className='vui-sr-only'>, {labels[direction]}</span>
        )}
      </button>
    </th>
  )
}

/** The checkbox at the head of the selection column: selects every row in rowIds, mixed when only some are. */
export function TableSelectAll({ className, ...props }: ComponentProps<'th'>) {
  const { selected, onSelectedChange, rowIds, labels } =
    useContext(TableContext)
  const count = rowIds.filter((id) => selected.includes(id)).length
  const all = rowIds.length > 0 && count === rowIds.length
  const box = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (box.current) box.current.indeterminate = count > 0 && !all
  }, [count, all])
  return (
    <th scope='col' className={cx('vui-table-select', className)} {...props}>
      <input
        ref={box}
        type='checkbox'
        className='vui-checkbox'
        aria-label={labels.selectAll}
        checked={all}
        disabled={rowIds.length === 0}
        onChange={() =>
          onSelectedChange?.(
            all
              ? selected.filter((id) => !rowIds.includes(id))
              : [...new Set([...selected, ...rowIds])]
          )
        }
      />
    </th>
  )
}

export interface TableRowProps extends ComponentProps<'tr'> {
  /** The row's id in selected / rowIds; a TableSelectCell in it selects it. */
  rowId?: string
}

/** A body row; with a rowId it is tinted and marked while selected. */
export function TableRow({ rowId, ...props }: TableRowProps) {
  const { selected } = useContext(TableContext)
  return (
    <RowContext.Provider value={rowId}>
      <tr
        data-selected={
          (rowId !== undefined && selected.includes(rowId)) || undefined
        }
        {...props}
      />
    </RowContext.Provider>
  )
}

export interface TableSelectCellProps extends ComponentProps<'td'> {
  /** Names the checkbox after the row: "Chọn Vạn Văn Minh". */
  label: string
  disabled?: boolean
}

/** The checkbox that selects its TableRow. */
export function TableSelectCell({
  label,
  disabled,
  className,
  ...props
}: TableSelectCellProps) {
  const { selected, onSelectedChange } = useContext(TableContext)
  const rowId = useContext(RowContext)
  const checked = rowId !== undefined && selected.includes(rowId)
  return (
    <td className={cx('vui-table-select', className)} {...props}>
      <input
        type='checkbox'
        className='vui-checkbox'
        aria-label={label}
        checked={checked}
        disabled={disabled || rowId === undefined}
        onChange={() =>
          rowId !== undefined &&
          onSelectedChange?.(
            checked
              ? selected.filter((id) => id !== rowId)
              : [...selected, rowId]
          )
        }
      />
    </td>
  )
}

export interface TableEmptyProps extends ComponentProps<'tr'> {
  /** The number of columns, so the message spans the table. */
  colSpan: number
}

/** One row across every column for "nothing here": put an EmptyState in it. */
export function TableEmpty({
  colSpan,
  children,
  className,
  ...props
}: TableEmptyProps) {
  return (
    <tr className={cx('vui-table-empty', className)} {...props}>
      <td colSpan={colSpan}>{children}</td>
    </tr>
  )
}

export interface TableLoadingRowsProps {
  /** How many placeholder rows. */
  rows?: number
  columns: number
}

/** Skeleton rows while data loads, hidden from screen readers (Table loading says it instead). */
export function TableLoadingRows({ rows = 3, columns }: TableLoadingRowsProps) {
  return Array.from({ length: rows }, (_, row) => (
    <tr key={row} className='vui-table-loading' aria-hidden='true'>
      {Array.from({ length: columns }, (_, column) => (
        <td key={column}>
          <span className='vui-skeleton' data-shape='text' />
        </td>
      ))}
    </tr>
  ))
}
