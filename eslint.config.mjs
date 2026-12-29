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

/**
 * Refuses the class of a Vietnam UI component written by hand (`vui-btn`, `vui-menu-item`…):
 * the components of `@homielab/vui-react` bring their own. A selector that styles
 * a component from outside (`[&>.vui-card]:p-4`) is fine.
 */
const handWrittenClasses = (allowed = []) => {
  const but = allowed.map((name) => `(?!${name}(?![\\w-]))`).join('')
  const name = `(^|\\s)${but}vui-(btn|input|select|dialog|menu|alert|card|toggle)(?![a-z])`
  const message =
    'Use the component of @homielab/vui-react instead of its class (DESIGN.md, Components). No component fits: add the file to HAND_WRITTEN_CLASSES in eslint.config.mjs.'
  return {
    'no-restricted-syntax': [
      'error',
      { selector: `Literal[value=/${name}/]`, message },
      { selector: `TemplateElement[value.raw=/${name}/]`, message }
    ]
  }
}
/** Where a class stays, because no component fits. */
const HAND_WRITTEN_CLASSES = [
  // A card that is a link or a <details>: `Card` is always an <article>
  { file: 'components/home/FeatureCards.tsx', classes: ['vui-card'] },
  { file: 'components/kinship/KinshipView.tsx', classes: ['vui-card'] },
  { file: 'components/member/MemberFormGroup.tsx', classes: ['vui-card'] },
  // The body is the <form> itself
  {
    file: 'components/admin/AdminCreateUserModal.tsx',
    classes: ['vui-dialog-body']
  },
  // Person lists with a photo in each row: `Combobox` and `Command` have text rows
  {
    file: 'components/kinship/KinshipPersonSelector.tsx',
    classes: ['vui-input', 'vui-menu', 'vui-menu-item']
  },
  {
    file: 'components/member/PersonSelectorParts.tsx',
    classes: ['vui-input', 'vui-menu', 'vui-menu-item']
  },
  {
    file: 'components/member/MemberSearchDialog.tsx',
    classes: ['vui-menu-item', 'vui-menu-label']
  }
]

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
  {
    files: ['**/*.{ts,tsx}'],
    ignores: ['**/*.test.{ts,tsx}'],
    rules: handWrittenClasses()
  },
  ...HAND_WRITTEN_CLASSES.map(({ file, classes }) => ({
    files: [file],
    rules: handWrittenClasses(classes)
  })),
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
