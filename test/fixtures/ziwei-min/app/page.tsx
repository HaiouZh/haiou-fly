// 测试夹具：上游 app/page.tsx 的页脚片段
export default function Home() { const c = { footerText: '' }; return (
            不构成任何医疗、投资、法律或重大决策建议。
          </p>
          <p className="text-[10px] tracking-wider" style={{ color: c.footerText }}>
            <a href="/terms" style={{ color: c.footerText, textDecoration: 'underline' }}>服务条款</a>
            {' · '}
            <a href="/privacy" style={{ color: c.footerText, textDecoration: 'underline' }}>隐私政策</a>
          </p>
); }
