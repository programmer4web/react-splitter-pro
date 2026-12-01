// Packs the library and verifies that a fresh consumer app installs it and type-checks.
// Opt-in: run `npm run verify:consumers` before a release candidate or stable release.
import { execSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const run = (command, cwd) => execSync(command, { cwd, stdio: 'inherit', shell: true });

const appDir = mkdtempSync(join(tmpdir(), 'react-splitter-pro-consumer-'));
mkdirSync(join(appDir, 'src'));

// Pack into the temp folder so the library's own tarball is never touched.
const [{ filename }] = JSON.parse(
  execSync(`npm pack --json --pack-destination "${appDir}"`, { cwd: root, encoding: 'utf8' }),
);
const tarball = join(appDir, filename).replace(/\\/g, '/');

writeFileSync(
  join(appDir, 'package.json'),
  JSON.stringify(
    {
      name: 'react-splitter-pro-consumer-check',
      private: true,
      type: 'module',
      dependencies: {
        'react-splitter-pro': `file:${tarball}`,
        '@mui/material': '^7.3.11',
        '@emotion/react': '^11.14.0',
        '@emotion/styled': '^11.14.1',
        react: '^19.3.0',
        'react-dom': '^19.3.0',
      },
      devDependencies: {
        '@types/react': '^19.3.0',
        '@types/react-dom': '^19.3.0',
        typescript: '^5.9.3',
      },
    },
    null,
    2,
  ),
);

writeFileSync(
  join(appDir, 'tsconfig.json'),
  JSON.stringify(
    {
      compilerOptions: {
        target: 'ES2020',
        module: 'ESNext',
        moduleResolution: 'bundler',
        jsx: 'react-jsx',
        strict: true,
        noEmit: true,
      },
      include: ['src'],
    },
    null,
    2,
  ),
);

writeFileSync(
  join(appDir, 'src', 'App.tsx'),
  `import { Splitter, SplitterPanel } from 'react-splitter-pro';
import type { Size } from 'react-splitter-pro';

const defaultSize: Size = '40%';

export function App() {
  return (
    <Splitter>
      <SplitterPanel id="left" defaultSize={defaultSize} collapsible>Left</SplitterPanel>
      <SplitterPanel id="right">Right</SplitterPanel>
    </Splitter>
  );
}
`,
);

try {
  run('npm install', appDir);
  run('npx tsc --noEmit -p .', appDir);
} catch (error) {
  // Keep the temp app on failure so the install and type-check output can be inspected.
  console.error(`Consumer check failed. Temp app kept for inspection: ${appDir}`);
  throw error;
}

rmSync(appDir, { recursive: true, force: true });
console.log('Consumer check passed. Temp app removed.');
