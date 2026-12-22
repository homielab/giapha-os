/** Remounts on every move between dashboard screens, so each one fades in. */
export default function DashboardTemplate({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <div className='page-enter flex w-full flex-1 flex-col'>{children}</div>
  )
}
