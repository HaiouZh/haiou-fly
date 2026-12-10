#!/usr/bin/env node
// 构建一个站：node scripts/build-site.mjs <id>
// 上游站：解析 ref → 按 sha 浅拉取到 work/<id> → 打补丁 → install → cmd → 检查产物 → 复制到 out/<id>。
// 自制站：在 own/<id> 里执行 cmd。任一步失败以非 0 退出，且不会留下 out/<id>。
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, getSite } from './lib/sites.mjs';
import { resolveRef, githubClient } from './lib/resolve-ref.mjs';
import { checkOutput, dropFiles } from './lib/check-output.mjs';

function run(cmd, cwd, env = {}) {
  console.log(`\n$ ${cmd}    (在 ${path.relative(ROOT, cwd) || '.'})`);
  // 上游的构建命令按 Linux shell 写（如 `NODE_OPTIONS=... vite build`）；Windows 本地用 Git Bash 跑，与 CI 一致
  const shell = process.platform === 'win32' ? 'bash' : '/bin/sh';
  execSync(cmd, { cwd, stdio: 'inherit', shell, env: { ...process.env, ...env } });
}

function warnNode(site) {
  const want = String(site.build.node);
  const have = process.versions.node.split('.')[0];
  if (want !== have) console.warn(`⚠ 站点 ${site.id} 要求 Node ${want}，当前是 ${have}（CI 里按清单装，本地仅提示）`);
}

async function main() {
  const id = process.argv[2];
  if (!id) throw new Error('用法：node scripts/build-site.mjs <id>');
  const site = getSite(id);
  if (site.kind === 'portal') throw new Error('门户页用 node portal/build.mjs 构建');
  warnNode(site);

  const outDir = path.join(ROOT, 'out', id);
  const versionFile = path.join(ROOT, 'out', `${id}.version.json`);
  rmSync(outDir, { recursive: true, force: true });
  rmSync(versionFile, { force: true });

  let workDir;
  let version;
  if (site.kind === 'upstream') {
    const { repo } = site.upstream;
    const { ref, sha } = await resolveRef(site, githubClient());
    console.log(`站点 ${id}：${repo} @ ${ref}（${sha}）`);
    workDir = path.join(ROOT, 'work', id);
    rmSync(workDir, { recursive: true, force: true });
    mkdirSync(workDir, { recursive: true });
    run('git init -q', workDir);
    run(`git fetch -q --depth 1 https://github.com/${repo}.git ${sha}`, workDir);
    run('git -c advice.detachedHead=false checkout -q FETCH_HEAD', workDir);
    const head = execSync('git rev-parse HEAD', { cwd: workDir, encoding: 'utf8' }).trim();
    if (head !== sha) throw new Error(`检出的 ${head} 与解析出的 ${sha} 不一致`);
    version = { id, repo, ref, sha };
    const env = { UPSTREAM_REPO: repo, UPSTREAM_SHA: sha, NEXT_TELEMETRY_DISABLED: '1' };
    if (site.patch) run(`node "${path.join(ROOT, site.patch)}" "${workDir}"`, ROOT, env);
    run(site.build.install, workDir, env);
    run(site.build.cmd, workDir, env);
  } else {
    workDir = path.join(ROOT, 'own', id);
    if (!existsSync(workDir)) throw new Error(`自制站目录 ${workDir} 不存在`);
    const sha = execSync('git rev-parse HEAD', { cwd: ROOT, encoding: 'utf8' }).trim();
    version = { id, repo: 'HaiouZh/haiou-fly', ref: 'main', sha };
    run(site.build.cmd, workDir);
  }

  const built = path.join(workDir, site.build.out);
  const dropped = dropFiles(built, site.build.drop);
  if (dropped.length) console.log(`按清单删掉 ${dropped.length} 个文件：${dropped.join(', ')}`);
  const report = checkOutput(built);
  console.log(`产物检查通过：${report.files} 个文件，最大 ${report.largest.path}（${report.largest.bytes} 字节）`);
  cpSync(built, outDir, { recursive: true });
  writeFileSync(versionFile, JSON.stringify({ ...version, files: report.files, builtAt: new Date().toISOString() }, null, 2) + '\n');
  console.log(`完成：out/${id}/`);
}

main().catch((e) => {
  console.error(`\n✖ ${e.message}`);
  process.exit(1);
});
