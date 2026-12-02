#!/usr/bin/env node
// Checks the old architecture's hand-written AlphaVideoGpuViewManagerSpec
// against the codegen spec the new architecture generates its interface from.
//
// The view manager marks every prop setter and command @Override, so a prop
// added to the codegen spec but not to the old-arch class compiles on the new
// architecture and fails on the old one (as storage and maxStorageBytes did in
// 1.0.1). This needs no Android build.
//
// Usage: node scripts/check-oldarch-spec.mjs

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const spec = readFileSync(join(root, 'react-native/src/AlphaVideoGpuViewNativeComponent.ts'), 'utf8');
const oldArch = readFileSync(
  join(root, 'react-native/android/src/oldarch/java/dev/mediacache/alphavideo/gpu/reactnative/AlphaVideoGpuViewManagerSpec.java'),
  'utf8',
);

const propsBlock = spec.match(/interface NativeProps extends ViewProps \{([\s\S]*?)\n\}/)?.[1];
const commandsList = spec.match(/supportedCommands:\s*\[([^\]]*)\]/)?.[1];
if (!propsBlock || !commandsList) {
  console.error('❌ Could not find NativeProps or supportedCommands in the codegen spec.');
  process.exit(1);
}

const props = [...propsBlock.matchAll(/^\s+(\w+)\??:/gm)]
  .map((m) => m[1])
  .filter((name) => !/^on[A-Z]/.test(name));
const commands = [...commandsList.matchAll(/'(\w+)'/g)].map((m) => m[1]);

const declared = (method) => new RegExp(`abstract void ${method}\\(`).test(oldArch);
const missing = [
  ...props.map((p) => `set${p[0].toUpperCase()}${p.slice(1)}`),
  ...commands,
].filter((method) => !declared(method));

if (missing.length) {
  console.error(`❌ The old-arch AlphaVideoGpuViewManagerSpec lacks: ${missing.join(', ')}`);
  process.exit(1);
}
console.log(`✅ Old-arch spec declares all ${props.length} prop setters and ${commands.length} commands.`);
