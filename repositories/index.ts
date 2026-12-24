// repositories/ — queries, one module per area (members, relationships, events, gallery…),
// written once against the connector interface, never against Supabase or SQLite directly.
// A repository receives its connector as an argument; it does not import connectors/cloud
// or connectors/local.
// See docs/architecture.md.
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
