// Filled avatar behind initials or the default figure: male info (chàm),
// female highlight (sen); text on it uses text-canvas.
export function getAvatarBg(gender: string) {
  if (gender === 'male') return 'bg-info'
  if (gender === 'female') return 'bg-highlight'
  return 'bg-line-strong'
}
