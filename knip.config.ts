import type { KnipConfig } from 'knip';

export default {
  workspaces: {
    '.': {
      // Standalone scripts: the calibration runs by hand against a live backend,
      // scripts/ holds what package scripts and CI call.
      entry: ['docs/calibration/*.mjs', 'scripts/*.mjs'],
    },
    'apps/backend': {
      // Referenced by nest-cli.json ("collection"), shipped with @nestjs/cli.
      ignoreDependencies: ['@nestjs/schematics'],
    },
  },
} satisfies KnipConfig;
