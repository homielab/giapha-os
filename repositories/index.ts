// repositories/ — queries, one module per area (members, relationships, events, gallery…),
// written once against the connector interface, never against Supabase or SQLite directly.
// A repository receives its connector as an argument; it does not import connectors/cloud
// or connectors/local.
// See docs/architecture.md.
export {
  customEventsRepository,
  type CustomEventRow,
  type CustomEventsRepository
} from './customEvents'
export {
  familySettingsRepository,
  type FamilySettingsRepository,
  type FamilySettingsRow
} from './familySettings'
export {
  galleryRepository,
  type GalleryItemRow,
  type GalleryRepository,
  type GalleryTagRow
} from './gallery'
export {
  hallsRepository,
  type HallRow,
  type HallsRepository,
  type OfferingRow,
  type OfferingSummary
} from './halls'
export { personsRepository, type PersonsRepository } from './persons'
export {
  privateDetailsRepository,
  type PrivateDetailsRepository,
  type PrivateDetailsRow
} from './privateDetails'
export {
  PARENT_CHILD_TYPES,
  relationshipsRepository,
  type RelationshipsRepository
} from './relationships'
