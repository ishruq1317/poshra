// Blocks commits that contain credential-shaped strings. Run by .githooks/pre-commit and CI.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const PATTERNS = [
  ['Hugging Face token', /hf_[A-Za-z0-9]{30,}/],
  ['Kaggle token', /KGAT_[A-Za-z0-9]{20,}/],
  ['Kaggle legacy key', /"key"\s*:\s*"[a-f0-9]{32}"/],
  ['GitHub token', /gh[pousr]_[A-Za-z0-9]{30,}/],
  ['Private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['Generic secret assignment', /(?:api[_-]?key|secret|password)\s*[:=]\s*["'][A-Za-z0-9/+_-]{24,}["']/i],
];
const FORBIDDEN_FILES = /(^|\/)(API_KEY_TOKEN\.txt|HF_TOKEN\.txt|kaggle\.json|\.env(\..+)?)$/;

// Tracked + staged + untracked-but-not-ignored: everything that could reach the public repo.
const files = execSync('git ls-files --cached --others --exclude-standard', { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean);

const hits = [];
for (const file of files) {
  if (FORBIDDEN_FILES.test(file) && !file.endsWith('.env.example')) hits.push(`${file}: forbidden secret file`);
  if (/\.(png|jpg|woff2|ico|onnx|gz)$/.test(file) || file === 'package-lock.json') continue;
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    continue; // deleted in the working tree
  }
  for (const [label, re] of PATTERNS) if (re.test(text)) hits.push(`${file}: ${label}`);
}

if (hits.length) {
  console.error('SECRET SCAN FAILED — refusing to continue:\n' + hits.map((h) => '  ✗ ' + h).join('\n'));
  process.exit(1);
}
console.log(`secret scan: ${files.length} files clean`);
