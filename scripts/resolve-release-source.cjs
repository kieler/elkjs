// Select the Java source for this elkjs release and resolve it to a commit.
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

const repository = 'https://github.com/eclipse-elk/elk.git';
const version = require('../package.json').version;
const overridePath = '.github/elk-release-source.json';
const commitPattern = /^[0-9a-f]{40}$/;
const tagPattern = /^v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

function releaseRef() {
  let override;
  try {
    override = JSON.parse(readFileSync(resolve(__dirname, '..', overridePath), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return `v${version}`;
    throw error;
  }
  if (override.elkjsVersion !== version) {
    throw new Error(`${overridePath} is for elkjs ${override.elkjsVersion}. Remove it or review and update it explicitly for ${version}.`);
  }
  return override.elkRef;
}

function resolveCommit(ref) {
  if (typeof ref === 'string' && commitPattern.test(ref)) return ref;
  if (typeof ref !== 'string' || !tagPattern.test(ref)) {
    throw new Error('Java ELK source must be a release tag (for example v0.12.2) or a full commit SHA.');
  }

  const tag = `refs/tags/${ref}`;
  const output = execFileSync('git', ['ls-remote', repository, tag, `${tag}^{}`], { encoding: 'utf8' });
  const refs = new Map(output.trim().split('\n').filter(Boolean).map(line => {
    const [sha, name] = line.split('\t');
    return [name, sha];
  }));
  const commit = refs.get(`${tag}^{}`) ?? refs.get(tag);
  if (!commitPattern.test(commit)) {
    throw new Error(`Java ELK release tag ${ref} does not exist. Create it in Eclipse ELK or explicitly choose a Java ELK base in ${overridePath}.`);
  }
  return commit;
}

try {
  const ref = releaseRef();
  console.log(`${ref} ${resolveCommit(ref)}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
