import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import prettier from 'eslint-config-prettier/flat'
import { defineConfig, globalIgnores } from 'eslint/config'

// Layers and their dependency rule: docs/architecture.md.
const SUPABASE = {
  group: ['@supabase/*'],
  message:
    'Only connectors/cloud and utils/supabase talk to Supabase. Use a repository or a service (docs/architecture.md).'
}
const CONCRETE_CONNECTORS = {
  group: [
    '@/connectors/cloud',
    '@/connectors/cloud/**',
    '@/connectors/local',
    '@/connectors/local/**',
    '**/connectors/cloud',
    '**/connectors/cloud/**',
    '**/connectors/local',
    '**/connectors/local/**',
    '@/utils/supabase/**'
  ],
  message:
    'Repositories and services are written once for every data source: take the connector as an argument (docs/architecture.md).'
}
const OUTSIDE_CORE = {
  group: [
    '@/*',
    '!@/core',
    '!@/core/**',
    '../../*',
    'next',
    'next/*',
    'react',
    'react-dom'
  ],
  message:
    'core/ is pure logic and imports only from core/ (docs/architecture.md).'
}

// Files that broke a layer rule before the rules existed. Move their database access behind a
// repository, then delete the line: this list only shrinks, never add to it.
const SUPABASE_IMPORT_ALLOWLIST = [
  'app/api/health/route.ts',
  'components/UserProvider.tsx'
]

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    files: ['core/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [OUTSIDE_CORE, SUPABASE] }]
    }
  },
  {
    files: ['repositories/**', 'services/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [SUPABASE, CONCRETE_CONNECTORS] }
      ]
    }
  },
  {
    files: ['app/**', 'components/**'],
    ignores: SUPABASE_IMPORT_ALLOWLIST,
    rules: { 'no-restricted-imports': ['error', { patterns: [SUPABASE] }] }
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts'
  ])
])

export default eslintConfig
