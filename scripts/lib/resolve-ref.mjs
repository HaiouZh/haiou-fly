// 决定某个上游站这次构建哪个 ref。规则：有 pin 用 pin；否则按 track 跟最新 release 或默认分支。
// 查询失败直接报错，不在 release 与分支之间自动回退——回退会悄悄改掉清单里写死的跟踪策略。

export async function resolveRef(site, gh) {
  const { repo, track, pin } = site.upstream;
  if (pin) return { ref: pin, sha: await gh.refSha(repo, pin) };
  if (track === 'release') {
    const { tag, sha } = await gh.latestRelease(repo);
    return { ref: tag, sha };
  }
  if (track === 'branch') {
    const { branch, sha } = await gh.defaultBranchHead(repo);
    return { ref: branch, sha };
  }
  throw new Error(`站点 ${site.id} 的 track=${track} 无法解析`);
}

export function githubClient(token = process.env.GITHUB_TOKEN) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'haiou-fly-build' };
  if (token) headers.Authorization = `Bearer ${token}`;
  async function api(p) {
    const res = await fetch(`https://api.github.com${p}`, { headers });
    if (!res.ok) throw new Error(`GitHub API ${p} 返回 ${res.status}`);
    return res.json();
  }
  const commitSha = async (repo, ref) => (await api(`/repos/${repo}/commits/${encodeURIComponent(ref)}`)).sha;
  return {
    async latestRelease(repo) {
      const { tag_name } = await api(`/repos/${repo}/releases/latest`);
      return { tag: tag_name, sha: await commitSha(repo, tag_name) };
    },
    async defaultBranchHead(repo) {
      const { default_branch } = await api(`/repos/${repo}`);
      return { branch: default_branch, sha: await commitSha(repo, default_branch) };
    },
    refSha: commitSha,
  };
}
