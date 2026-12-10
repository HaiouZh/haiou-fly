# haiou-fly 项目约定

- 是什么：见 README。设计 `docs_local/specs/`，计划与执行账本 `docs_local/plans/`（`docs_local/` 不入 git）。
- 硬约束：纯静态、不加统计、产物文件数 ≤ 19,000 且单文件 ≤ 25 MiB；Cloudflare 令牌只放 GitHub secret 和用户环境变量，不进仓库、不打印。
- 脚本零依赖（Node ≥ 22 自带能力），测试用 `node --test`。

## 验证命令

- 门禁：`npm test`（退出码 0 为绿）
- 无 typecheck（纯 JS）
- 构建冒烟：`node scripts/build-site.mjs <id>`
