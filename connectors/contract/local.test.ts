import { bunSqliteDriver } from '../local/bunSqliteDriver'
import { createLocalGateway } from '../local/gateway'
import { migrate } from '../local/migrate'
import { describeGatewayContract } from './scenarios'

describeGatewayContract('local (SQLite)', async () => {
  const driver = bunSqliteDriver()
  await migrate(driver)
  return { gateway: createLocalGateway(driver), close: () => driver.close() }
})
