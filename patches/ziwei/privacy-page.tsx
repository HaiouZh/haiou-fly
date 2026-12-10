// haiou.fly 补丁：替换上游的隐私政策页（上游那份写的是它自己的站点与账号体系）。
export const metadata = { title: '关于本站与隐私 · 紫微斗数 · haiou.fly', description: '本站不收集任何数据，排盘在你的浏览器里完成。' };

const repo = process.env.UPSTREAM_REPO || 'Renhuai123/ziwei-doushu';
const sha = process.env.UPSTREAM_SHA || '';

export default function PrivacyPage() {
  const linkStyle = { color: 'var(--ac)' };
  return (
    <main style={{ maxWidth: 760, margin: '0 auto', padding: '60px 24px 80px', color: 'var(--tx-1)', lineHeight: 1.8 }}>
      <p><a href="/" style={linkStyle}>‹ 返回首页</a></p>
      <h1 style={{ fontSize: 28, fontWeight: 600, margin: '16px 0 24px' }}>关于本站与隐私</h1>
      <p>本站是 <a href="https://haiou.fly" style={linkStyle}>haiou.fly</a> 上的一个纯静态站点，没有服务器、没有数据库、没有账号，也不加任何统计脚本。</p>
      <p>你填写的出生信息只在你自己的浏览器里计算命盘，不会发送到任何地方。</p>
      <p>AI 解读与合盘分析在本站不可用：上游开源版本身不含这些接口。</p>
      <p>
        本站由开源项目 <a href={`https://github.com/${repo}`} style={linkStyle}>{repo}</a>（MIT）构建
        {sha ? <>，本次构建的版本是 <a href={`https://github.com/${repo}/tree/${sha}`} style={linkStyle}>{sha.slice(0, 7)}</a></> : null}
        。数据集与古籍原文的来源和许可见上游仓库。
      </p>
      <p>本站内容仅供传统文化学习参考，不构成任何医疗、投资、法律或重大决策建议。</p>
    </main>
  );
}
