import { describeQueriesContract, storeFamily } from '../contract/queries'
import { describeGatewayContract } from '../contract/scenarios'
import { createLocalGateway } from './gateway'
import { migrate } from './migrate'
import { createLocalQueries } from './queries'
import { wasmSqliteDriver } from './wasmSqliteDriver'

// The driver of the app's preview in a browser must behave as the one the tests of the
// local connector run on.

describeGatewayContract('local (SQLite in WebAssembly)', async () => {
  const driver = await wasmSqliteDriver()
  await migrate(driver)
  return { gateway: createLocalGateway(driver), close: () => driver.close() }
})

describeQueriesContract('local (SQLite in WebAssembly)', async (family) => {
  const driver = await wasmSqliteDriver()
  await migrate(driver)
  await storeFamily(createLocalGateway(driver), family)
  return { queries: createLocalQueries(driver), close: () => driver.close() }
})
