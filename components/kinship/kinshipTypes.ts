export interface PersonNode {
  id: string
  full_name: string
  gender: 'male' | 'female' | 'other'
  birth_year: number | null
  birth_month?: number | null
  birth_day?: number | null
  birth_order: number | null
  generation: number | null
  is_in_law: boolean
  avatar_url?: string | null
}

export interface RelEdge {
  type: string
  person_a: string
  person_b: string
}

export const getGenderStyle = (gender: string) => {
  if (gender === 'male') return 'bg-info-soft text-info'
  if (gender === 'female') return 'bg-danger-soft text-danger'
  return 'bg-sunken text-ink-muted'
}
