import nextVitals from 'eslint-config-next/core-web-vitals'
const config = [
  ...nextVitals,
  { ignores: ['.next/**', 'node_modules/**', 'coverage/**', 'test-results/**', 'playwright-report/**'] },
  { rules: { 'react-hooks/exhaustive-deps': 'warn', 'react-hooks/set-state-in-effect': 'warn', 'react-hooks/purity': 'warn', 'react-hooks/immutability': 'error' } },
]

export default config
