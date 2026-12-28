import type { KinshipTermMap } from '@/core/kinship/kinshipCustomTerms'

export const MAX_INTRODUCTION = 20000

export interface FamilySettings {
  introduction: string
  kinshipTerms: KinshipTermMap
  /**
   * 'missing': the database has no settings table yet (migration not run);
   * 'error': the settings could not be read, so they must not be edited.
   */
  status: 'ok' | 'missing' | 'error'
}
