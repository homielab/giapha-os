import { bunSqliteDriver } from '../local/bunSqliteDriver'
import { createLocalGateway } from '../local/gateway'
import { migrate } from '../local/migrate'
import { createLocalQueries } from '../local/queries'
import { describeQueriesContract, storeFamily } from './queries'
import { describeGatewayContract } from './scenarios'

describeGatewayContract('local (SQLite)', async () => {
  const driver = bunSqliteDriver()
  await migrate(driver)
  return { gateway: createLocalGateway(driver), close: () => driver.close() }
})

describeQueriesContract('local (SQLite)', async (family) => {
  const driver = bunSqliteDriver()
  await migrate(driver)
  await storeFamily(createLocalGateway(driver), family)
  return { queries: createLocalQueries(driver), close: () => driver.close() }
})
