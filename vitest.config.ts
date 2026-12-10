import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html'],
      reportsDirectory: 'coverage',
      // Camada de regras do jogo e integração com APIs (lógica testável).
      // Componentes visuais, hooks de áudio e o fluxo OAuth são validados manualmente.
      include: ['src/game/**', 'src/api/**', 'src/storage/**'],
      exclude: ['src/api/spotify.ts', 'src/**/*.test.ts'],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 70,
        statements: 80,
      },
    },
  },
});
