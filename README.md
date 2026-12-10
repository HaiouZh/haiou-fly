# haiou.fly 杂货铺

> 用户说法：冗余域名、放点有意思的开源东西、不用维护、纯前端。

haiou.fly 上挂一批纯前端站点。一个仓库按清单 `sites.json` 构建，GitHub Actions 每周自动跑一次，构建成功的站直传到 Cloudflare Pages 各自的子域名；构建失败的站不上传，线上保持上一版。

| 地址 | 内容 | 来源 |
|---|---|---|
| haiou.fly | 门户页 | 本仓库 `portal/` |
| tools.haiou.fly | IT-Tools | CorentinTh/it-tools（GPL-3.0） |
| chef.haiou.fly | CyberChef | gchq/CyberChef（Apache-2.0） |
| ziwei.haiou.fly | 紫微斗数 | Renhuai123/ziwei-doushu（MIT），构建时打补丁 |
| zhongguose.haiou.fly | 中国传统色 | zerosoul/chinese-colors（MIT） |
| colors.haiou.fly | 颜色名百科 | 本仓库 `own/colors/`，数据 meodai/color-names（MIT） |

设计与计划在 `docs_local/`（不入 git）。

## 本地命令

- `npm test`：全部测试。
- `node scripts/build-site.mjs <id>`：构建一个站，产物在 `out/<id>/`，版本信息在 `out/<id>.version.json`。
- `node portal/build.mjs --previous none --versions-dir out`：用本地产物生成门户页。

## 加一个站

1. 只收纯前端、许可证允许再分发的项目。
2. 在 `sites.json` 加一项：上游项目写 `kind: "upstream"`、`upstream.repo`、`upstream.track`（`release` 或 `branch`，**显式写**，不要按「有没有 tag」猜：有的项目 release 是数据集或早已停更）、`build`；自制站写 `kind: "own"`，代码放 `own/<id>/`。
3. 需要改上游才能静态导出的，写 `patches/<id>/apply.mjs`，并在清单里填 `patch`。补丁找不到锚点必须报错退出。
4. 本地 `node scripts/build-site.mjs <id>` 跑通，推送后在 GitHub Actions 手动跑一次「一次性接线」workflow（建 Pages 项目、绑域名、建 DNS），再跑「构建并部署」。

## 临时钉住某个站的版本

上游出了能构建但功能坏的版本时：先在 Cloudflare Pages 面板把该站回滚到上一次部署，再在 `sites.json` 里给它加 `"pin": "<tag 或 commit>"`。上游修好后删掉 `pin`。

## 下线一个站

1. 从 `sites.json` 删掉那一项（门户页下次构建时不再显示）。
2. 在 Cloudflare 删掉对应的 Pages 项目（会一并解绑自定义域名）。
3. 在 haiou.fly 的 DNS 里删掉那条 CNAME。
4. `infra/docs/sites.md` 删掉那一行。

## 令牌

仓库 secret 两个：`CLOUDFLARE_API_TOKEN`（专用令牌，权限 Account › Cloudflare Pages › Edit；Zone › Zone › Read 与 Zone › DNS › Edit，范围只限 haiou.fly）、`CLOUDFLARE_ACCOUNT_ID`。令牌只存在 GitHub secret 里，本机不需要；登记在 `infra/docs/cloudflare-tokens.md`。
