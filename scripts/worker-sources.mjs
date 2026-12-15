import { readFile } from 'node:fs/promises';

const sources = [
  'seller-resources', 'planning-facebook-insights', 'planning-facebook-workspace',
  'planning-facebook-enrichment', 'planning-lead-export', 'planning-reporting',
  'planning', 'chris-inbox', 'chris-chat'
];

export async function workerSources() {
  const modules = await Promise.all(sources.map(async (name) => {
    const source = await readFile(new URL('../functions/api/' + name + '.js', import.meta.url), 'utf8');
    // These local imports are already included as top-level declarations in the single Pages Worker.
    return source.replace(/^import \{[^\n]+\} from '\.\/planning-(?:facebook-[a-z]+|lead-export|reporting)\.js';\n/gm, '');
  }));
  return modules.join('\n');
}
