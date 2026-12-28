import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import prettier from 'eslint-config-prettier/flat'
import { defineConfig, globalIgnores } from 'eslint/config'

// Layers and their dependency rule: docs/architecture.md.
const SUPABASE = {
  group: ['@supabase/*'],
  message:
    'Only connectors/cloud talks to Supabase. Use a repository or a service (docs/architecture.md).'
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
    '**/connectors/local/**'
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

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  // Everywhere but connectors/cloud; the layers below add their own rules to it.
  {
    ignores: ['connectors/cloud/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [SUPABASE] }] }
  },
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
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'src-tauri/target/**',
    'src-tauri/gen/**',
    'next-env.d.ts'
  ])
])

export default eslintConfig
