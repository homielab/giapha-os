import { Icon } from '@homielab/vui-react/icon'
import { cx } from '@homielab/vui-react/vui'

interface GenderIconProps {
  className?: string
  /** Spoken name ("Nam"/"Nữ") when no text says the gender; omit to hide the icon from screen readers. */
  label?: string
}

// Vietnam UI has no male or female icon. `stroke-2` keeps them clear at badge size.
export function MaleIcon({ className, label }: GenderIconProps) {
  return (
    <Icon
      d='M15 14a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM13.5 10.5 19 5M15 5h4v4'
      className={cx('stroke-2', className)}
      label={label}
    />
  )
}

export function FemaleIcon({ className, label }: GenderIconProps) {
  return (
    <Icon
      d='M17 10a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 15v6M9 18h6'
      className={cx('stroke-2', className)}
      label={label}
    />
  )
}
