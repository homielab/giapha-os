import { lazyPart } from '@/lib/lazyPart'

// The dialogs, menus and panels whose code is not in the first load of a page. Each is
// opened through `LazyDialog` or `LazyPopup` (components/layout/); importing one directly
// puts it, and the popup code of vui-react, back in the first load.

export const memberSearchDialog = lazyPart(
  () => import('@/components/member/MemberSearchDialog')
)
export const memberDetailModal = lazyPart(
  () => import('@/components/modal/MemberDetailModal')
)
export const customEventModal = lazyPart(
  () => import('@/components/modal/CustomEventModal')
)
export const headerMenuPanel = lazyPart(
  () => import('@/components/layout/HeaderMenuPanel')
)
export const memberListPanel = lazyPart(
  () => import('@/components/member/MemberListPanel')
)
export const treeShowPanel = lazyPart(
  () => import('@/components/tree/TreeShowPanel')
)
export const exportMenu = lazyPart(() => import('@/components/tree/ExportMenu'))
export const calendarExportPanel = lazyPart(
  () => import('@/components/events/CalendarExportPanel')
)
