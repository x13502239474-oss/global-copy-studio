import { Check, Cpu, Globe2, ShieldCheck, Smartphone, Sparkles } from 'lucide-react';

export function GuidePage() {
  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          使用指南与双引擎说明
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          了解 Global Copy Studio 的离线规则能力边界、BYOK AI 增强配置、iPhone PWA 安装步骤与 GitHub Pages 部署方式。
        </p>
      </div>

      {/* Honest Dual-Engine Capability Comparison Table */}
      <section className="gcs-panel overflow-hidden">
        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Cpu className="h-4 w-4 text-brand-600" />
            双引擎诚实能力对照（绝不伪造 AI 能力）
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            纯前端零服务器离线环境不可能实现无限制的自由跨文化翻译，因此我们把本地规则资产库做到扎实可用，同时预留 BYOK AI 接口供深度进阶。
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-4 py-2.5 font-semibold">核心能力</th>
                <th className="px-4 py-2.5 font-semibold">引擎 A：本地规则引擎（默认）</th>
                <th className="px-4 py-2.5 font-semibold">引擎 B：AI 智能改写（BYOK 可选）</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="px-4 py-2.5 font-medium">完全离线使用</td>
                <td className="px-4 py-2.5 text-emerald-700 font-medium">支持（断网可打开并持续生成）</td>
                <td className="px-4 py-2.5 text-slate-500">不支持（断网可自动回退本地）</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium">市场策略 × 平台原生结构</td>
                <td className="px-4 py-2.5">支持（24 市场 × 8 平台 × 3 版本）</td>
                <td className="px-4 py-2.5">支持（注入 12 维 Prompt + 行业术语）</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium">行业术语与卖点映射</td>
                <td className="px-4 py-2.5">支持（220+ 预置术语 + 用户自定义词库）</td>
                <td className="px-4 py-2.5">支持（结合上下文灵活融合）</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium">长尾自由中文转任意外语</td>
                <td className="px-4 py-2.5">有限（命中卖点地道外语，未命中片段诚实提示待润色）</td>
                <td className="px-4 py-2.5 text-brand-700 font-medium">强（自然母语级自由跨文化重构）</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium">使用成本</td>
                <td className="px-4 py-2.5 text-emerald-700 font-medium">完全免费</td>
                <td className="px-4 py-2.5">按用户自有 API 服务商实际用量计费</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 3-Step Workflow + Matrix & Global Comparison */}
      <section className="gcs-panel p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <Globe2 className="h-4 w-4 text-brand-600" />
          快速上手三步法
        </h2>
        <ol className="space-y-2.5 text-xs text-slate-600 leading-relaxed list-decimal pl-5">
          <li>
            <strong className="text-slate-800">输入卖点并按需选行业模式：</strong>
            在 STEP 01 选择「外贸/家居建材」「跨境电商/美妆」「AI/SaaS」「个人 IP」之一，或直接输入产品卖点；开启「全球内容矩阵模式」可锁定统一事实锚点与严禁虚构红线。
          </li>
          <li>
            <strong className="text-slate-800">自由组合目标市场与语言：</strong>
            在 STEP 02 多选具体国家，并为每个市场单独微调输出语言（例如新加坡可在英语与简体中文之间自由切换）。
          </li>
          <li>
            <strong className="text-slate-800">选择发布平台与内容形式：</strong>
            在 STEP 03 勾选海内外平台并配置细分子形式（如 X Thread、Instagram 多页轮播、小红书 7 大内容类型），点击生成即可在「内容编辑列表」与「全球表达对照矩阵」间自由切换、复制、体检或导出。
          </li>
        </ol>
      </section>

      {/* iPhone & Desktop PWA Guide */}
      <section className="gcs-panel p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-brand-600" />
          手机端安装 PWA 与离线使用说明（iPhone / Android / 桌面端）
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-600 leading-relaxed">
          <div className="rounded-lg bg-slate-50 p-3.5 space-y-1.5">
            <div className="font-semibold text-slate-800">iPhone（Safari）添加到主屏幕</div>
            <p>1. 用 Safari 打开本站公网链接并等待页面完整加载一次。</p>
            <p>2. 点击底部工具栏中央的「分享」图标，向下滑动选择「添加到主屏幕」。</p>
            <p>3. 之后从桌面图标打开即独立全屏运行，完美适配刘海屏与灵动岛，无网也能打开生成本地文案。</p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3.5 space-y-1.5">
            <div className="font-semibold text-slate-800">Android / 桌面 Chrome / Edge 安装</div>
            <p>1. 点击地址栏右侧的「安装应用」图标，或点击侧边栏/顶部的「安装为 PWA 应用」按钮。</p>
            <p>2. 所有收藏、历史批次与自定义词库保存在设备本地 IndexedDB 中，不会随关闭浏览器而丢失。</p>
          </div>
        </div>
      </section>

      {/* CORS & Security Guide */}
      <section className="gcs-panel p-5 space-y-2.5 text-xs text-slate-600 leading-relaxed">
        <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-brand-600" />
          隐私边界与浏览器 CORS 跨域说明
        </h2>
        <p>
          <Check className="inline h-3.5 w-3.5 text-emerald-600 mr-1" />
          本应用是纯静态前端 PWA（默认部署于 GitHub Pages），<strong>无任何开发者后端服务器、无强制账号登录、无用户文案上传</strong>。
        </p>
        <p>
          <Sparkles className="inline h-3.5 w-3.5 text-brand-600 mr-1" />
          当浏览器直连第三方 AI API 出现跨域（CORS）报错时，说明该服务商限制网页前端直连。你可以在「API 设置」中选择支持浏览器直连的服务商（如 OpenRouter、OpenAI、Groq），或使用你自己搭建并开启 CORS 允许头的兼容接口；也可随时使用免费离线本地规则引擎。
        </p>
      </section>
    </div>
  );
}
