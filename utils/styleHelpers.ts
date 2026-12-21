export function getAvatarBg(gender: string) {
  if (gender === 'male') return 'bg-linear-to-br from-info to-info'
  if (gender === 'female') return 'bg-linear-to-br from-danger to-danger'
  return 'bg-linear-to-br from-line-strong to-line-strong'
}
