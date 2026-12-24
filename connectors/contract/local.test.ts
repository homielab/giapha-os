import { SCHEMA } from '@/core'

import { bunSqliteDriver } from '../local/bunSqliteDriver'
import { createTableSql } from '../local/ddl'
import { createLocalGateway } from '../local/gateway'
import { describeGatewayContract } from './scenarios'

describeGatewayContract('local (SQLite)', async () => {
  const driver = bunSqliteDriver()
  for (const [name, table] of Object.entries(SCHEMA)) {
    await driver.query(createTableSql(name, table), [])
  }
  return { gateway: createLocalGateway(driver), close: () => driver.close() }
})
