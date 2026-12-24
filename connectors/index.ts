// connectors/ — the only place that knows where the data lives.
// connectors/cloud talks to Supabase; connectors/local talks to the SQLite file of the desktop
// and mobile app. Both implement the same interface, and the one in use is chosen at run time.
// Nothing outside connectors/ imports a database client.
// See docs/architecture.md.
export {}
