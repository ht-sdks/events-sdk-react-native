import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function publish(
  { dryRun },
  { cwd, env, nextRelease: { channel, version } }
) {
  const { name, private: isPrivate } = JSON.parse(
    readFileSync(join(cwd, 'package.json'), 'utf8')
  );
  if (isPrivate === true) return false;

  // npm rejects semver ranges as dist-tags. Keep the release- prefix for maintenance channels.
  const tag = /^\d+(?:\.(?:\d+|x))?\.x$/i.test(channel)
    ? `release-${channel}`
    : channel ?? 'latest';
  const tempDir = mkdtempSync(join(tmpdir(), 'npm-release-'));
  const tarball = join(tempDir, 'package.tgz');
  const options = { cwd, env, stdio: 'inherit' };

  try {
    // Yarn rewrites workspace: dependencies while packing. npm handles the OIDC exchange.
    execFileSync('yarn', ['pack', '--out', tarball], options);
    const args = ['publish', tarball, '--access', 'public', '--tag', tag];
    if (dryRun === true) args.push('--dry-run', '--loglevel=verbose');
    execFileSync('npm', args, options);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }

  return {
    name: `npm package (@${tag} dist-tag)`,
    url: `https://www.npmjs.com/package/${name}/v/${version}`,
    channel: tag,
  };
}
