// connectors/ — the only place that knows where the data lives.
// connectors/cloud talks to Supabase; connectors/local talks to the SQLite file of the desktop
// and mobile app. Both implement the same interface, and the one in use is chosen at run time.
// Nothing outside connectors/ imports a database client.
// See docs/architecture.md.
export { ConnectorError, type ConnectorErrorCode } from './errors'
export {
  INCENSE_DISABLED,
  INCENSE_STILL_BURNING,
  MEMBER_HAS_RELATIONSHIPS
} from './rules'
export {
  all,
  eq,
  escapeLike,
  gte,
  isIn,
  isNull,
  like,
  neq,
  notIn,
  notNull,
  or,
  READ_PAGE
} from './query'
export type {
  AccountFailure,
  Accounts,
  All,
  Capabilities,
  Condition,
  Connector,
  CurrentSession,
  FileRef,
  FileStore,
  FileUrls,
  Filter,
  GalleryPageQuery,
  Gateway,
  GenerationUpdate,
  LinkedPerson,
  Marriage,
  MergeSummary,
  NewAccount,
  Order,
  PersonLink,
  Procedures,
  Queries,
  RestoreCounts,
  RestoreExtras,
  RestorePayload,
  RestoreResult,
  Scalar,
  SelectQuery,
  Session,
  SessionUser,
  SignInResult,
  UpsertOptions,
  Where,
  WriteOptions
} from './types'
