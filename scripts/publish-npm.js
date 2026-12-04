const { execFileSync } = require('node:child_process');
const { mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

exports.publish = (_, { cwd, env, nextRelease: { channel, version } }) => {
  const { name, private: isPrivate } = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8'));
  if (isPrivate) return false;

  // npm rejects semver ranges as dist-tags. Keep the release- prefix for maintenance channels.
  const tag = /^\d+(?:\.(?:\d+|x))?\.x$/i.test(channel) ? `release-${channel}` : channel || 'latest';
  const tempDir = mkdtempSync(join(tmpdir(), 'npm-release-'));
  const tarball = join(tempDir, 'package.tgz');
  const options = { cwd, env, stdio: 'inherit' };

  try {
    // Yarn rewrites workspace: dependencies while packing. npm handles the OIDC exchange.
    execFileSync('yarn', ['pack', '--out', tarball], options);
    execFileSync('npm', ['publish', tarball, '--access', 'public', '--tag', tag], options);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }

  return {
    name: `npm package (@${tag} dist-tag)`,
    url: `https://www.npmjs.com/package/${name}/v/${version}`,
    channel: tag,
  };
};
