# Global Copy Studio · 全球化文案裂变工作台 PWA

**本地优先、跨文化、多平台、零服务器依赖的全球化内容生产工作台 PWA。**

用户输入一条产品卖点、品牌介绍或营销思路，系统按不同国家和地区的文化表达习惯与各大海内外社媒平台的原生内容结构，一次生成多套适合当地用户阅读和传播的发布方案（含标题、正文、CTA、标签、3 套差异化版本、自然中文对照与本地化修改说明）。

---

## 核心特性

1. **三步文案裂变工作台（首页即用，无登录墙）**
   - **STEP 01 内容与模式**：内置 4 大「行业营销模式」（外贸/家居建材、跨境电商/美妆护肤、AI/SaaS 软件、个人 IP/自媒体）、5 个一键示例，以及「快速裂变 / 全球内容矩阵」双模式（支持锁定产品事实锚点与禁止虚构红线）。
   - **STEP 02 目标市场（5 大区域 24 个国家）**：北美、欧洲（德国与法国完全独立策略）、东亚（日/韩/陆/港/台独立策略）、东南亚及澳新/中东/印度/拉美/非洲可扩展体系；每个国家均支持独立手动覆盖输出语言（如新加坡自由切换英语/简体中文），并支持新增自定义市场。
   - **STEP 03 发布平台（海内外 8 大平台）**：YouTube、X（单条/Thread）、TikTok、Instagram（Feed/Carousel 轮播/Reels/Story）、LinkedIn、抖音、小红书（7 大内容类型）、微信视频号；支持全部生成、按市场、按平台或精确勾选题组合。

2. **内容编辑列表 + 同一卖点·全球表达对照矩阵**
   - 支持结果筛选（按国家/平台/语言）、3 版本切换（稳健专业/自然传播/创意吸睛）、在线编辑保存、单项重新生成、一键复制长文本（适配 iOS Safari）及导出 Markdown / JSON / Excel CSV 矩阵。

3. **双引擎架构（绝不伪造 AI 能力）**
   - **引擎 A：本地规则生成引擎（默认 · 免费 · 完全离线可用）** —— 依托结构化 JSON 策略库、220+ 多语专业术语、120 条营销 Hook、88 条 CTA 与 110 组替换词，真实按市场×平台重构，并对未收录的自由长尾中文片段诚实标注。
   - **引擎 B：BYOK AI 智能改写引擎（可选）** —— 浏览器直连用户自行配置的 OpenAI 兼容接口（内置 OpenRouter、DeepSeek、OpenAI、SiliconFlow、Groq、Moonshot 等预设），提供 CORS / 401 / 404 / 429 / 断网精准诊断、可控并发队列与异常自动回退本地引擎。

4. **文案实用工具箱（5 合 1）**
   - 原文润色（5 种风格）、海外文案反向本地化、多平台二次改写（如 IG→小红书、YouTube→视频号）、8 维规则质量检查（含非法律意见诚实声明）与双文策略对比。

5. **IndexedDB 收藏与安全数据备份**
   - 7 个默认分类 + 自定义文件夹、编辑历史版本快照、全量或单文件夹 JSON 导出、导入前格式校验/重复检测与冲突处理（跳过/覆盖/保留两份）。**严格保证绝不导出或记录 API Key。**

---

## 本地运行与开发

要求 Node.js >= 20：

```bash
npm install
npm run dev
```

访问 `http://localhost:5173` 即可打开工作台，默认预载「定制门窗 × 美国/德国/日本/新加坡 × 5 大平台 = 20 组」演示案例，无需配置 API Key 即可一键体验。

### 自动化验证与构建

```bash
# 运行完整质检流水线（类型检查 + ESLint + 单元测试 + 生产构建 + PWA/子路径烟雾验收）
bash scripts/check.sh

# 或分步执行
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:acceptance
```

---

## API 配置与隐私安全说明（BYOK）

1. 打开左侧栏（或移动端「更多」）进入 **API 与引擎设置**。
2. 选择支持浏览器 CORS 直连的服务商预设（如 OpenRouter / OpenAI / Groq 等）或填入自定义兼容 `/chat/completions` 的 Base URL、API Key 与 Model 名称。
3. 点击 **测试连接** 验证联通性与 CORS 状态，然后保存配置并按需调整调度优先级（本地优先 / 仅联网用 AI / 默认用 AI）。
4. **安全提示**：API Key 仅保存在本机浏览器 `localStorage`，不上传开发者服务器、不写入静态构建文件、不包含在任何 JSON 导出备份中。请勿在共享或公共设备上保存敏感密钥。

---

## PWA 安装与离线使用

- **iPhone（Safari）**：使用 Safari 打开部署链接并等待加载完成 → 点击底部「分享」按钮 → 选择「添加到主屏幕」。支持刘海屏与 Dynamic Island 安全区域适配，断网后依然可正常打开并使用本地规则引擎、知识库与收藏夹。
- **Android / 桌面 Chrome / Edge**：点击地址栏安装图标或应用内「安装为 PWA 应用」按钮即可独立窗口运行。
- 当发布新版本时，Service Worker 会自动检测并在顶部弹出更新提示条。

---

## GitHub Pages 部署说明

本项目默认采用相对路径（`base: './'`）与 `.nojekyll`，完美兼容 `https://<username>.github.io/<repo>/` 子路径部署与 PWA 安装：

1. 将本仓库推送至 GitHub（默认分支 `main`），构建产物同步至 `gh-pages` 分支。
2. 在 GitHub 仓库 **Settings → Pages → Build and deployment** 中将 Source 设置为 `Deploy from a branch` → `gh-pages` / `/ (root)`。
3. 后续每次推送到 `main` 分支后，`.github/workflows/deploy-pages.yml` 将自动执行 `bash scripts/check.sh` 并将最新 `dist/` 构建产物发布至 `gh-pages` 分支。
