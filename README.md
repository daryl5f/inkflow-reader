# 墨韵阅读 (InkFlow Reader)

基于 **React Native / Expo (TypeScript)** 构建的跨平台移动端多格式电子书阅读 App，界面与交互遵循 **Apple Human Interface Guidelines (HIG)** 规范设计（使用 `dickwu/apple-design-skill` 审查并校准 WCAG AA 对比度、44pt 触控区域、系统浅/深色外观与 iOS Sheet 交互规范）。

## 核心特性

- **多格式本地图书解析**
  - **TXT**：自动识别 UTF-8 / UTF-8 BOM / UTF-16 / GB18030 / GBK 编码，智能识别中英文章节目录并对无章节长文本自动分节。
  - **EPUB**：纯 TypeScript 解析 EPUB 2/3（OPF 元数据、封面图提取、`toc.ncx` / `nav.xhtml` 目录与章节 XHTML 排版）。
  - **PDF**：支持 **原版 PDF 缩放视图** 与 **重排文本模式** 双模式切换，重排模式支持主题、划线笔记、全文搜索与听书。
  - **Markdown**：按标题自动生成章节目录，支持引用块、列表、代码块及行内加粗/斜体/代码样式。
- **书架与本地管理**
  - iOS Large Title 书架视图，自动跟随系统浅色 / 深色模式。
  - 支持封面网格与详情列表切换、按格式筛选、关键词检索、最近在读卡片与自动记忆阅读进度。
  - 内置 4 本示例书（TXT / EPUB / Markdown / PDF），开箱即可体验全部功能。
- **沉浸阅读与知识沉淀**
  - 排版设置：字号（14–28 pt）、行距、边距、4 种字体、4 套经 WCAG AA 校验的护眼纸张主题（素纸白 / 羊皮卷 / 竹韵绿 / 墨夜黑）、上下滚动 / 左右翻页切换。
  - 目录、书签与全书关键词检索（高亮上下文直达段落）。
  - 四色划线高亮与读书笔记，点击段落即可记录感悟。
  - TTS 语音朗读：逐段高亮播报、0.75x–2.0x 语速切换、上下段跳转与自动续读下一章。

## 本地运行

```bash
npm install
npx expo start
```

- 使用手机 **Expo Go** 扫描终端二维码即可在 iOS / Android 真机预览。
- 运行 Web 预览：`npm run web`
- 类型检查：`npm run typecheck`
- 单元测试：`npm test`
