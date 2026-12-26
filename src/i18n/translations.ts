import { AccentColorId, AppLanguage } from '../types/book';

export interface Translations {
  appName: string;
  tabs: {
    bookshelf: string;
    stats: string;
    settings: string;
  };
  greetings: {
    morning: string;
    afternoon: string;
    evening: string;
  };
  bookshelf: {
    title: string;
    importBtn: string;
    searchPlaceholder: string;
    allFormats: string;
    todayPulse: (mins: number, goal: number) => string;
    streakPill: (days: number) => string;
    currentlyReading: string;
    continueReading: string;
    allBooks: (count: number) => string;
    filteredBooks: (format: string, count: number) => string;
    chapters: (n: number) => string;
    readPercent: (p: number) => string;
    notStarted: string;
    newlyAdded: string;
    notesCount: (n: number) => string;
    bookmarksCount: (n: number) => string;
    emptyTitle: string;
    emptySubtitle: string;
    importLocalBtn: string;
    bookDetails: string;
    close: string;
    authorLabel: string;
    startReading: string;
    removeFromShelf: string;
    cancel: string;
    confirmDeleteBook: string;
    removedToast: string;
    importedToast: (title: string, format: string, chapters: number) => string;
    loadingShelf: string;
    viewListA11y: string;
    viewGridA11y: string;
  };
  stats: {
    title: string;
    subtitle: string;
    todayReading: string;
    dailyGoal: (goal: number) => string;
    goalReached: string;
    streakLabel: (days: number) => string;
    checkInBtn: string;
    checkedInBtn: string;
    totalDuration: string;
    totalDays: string;
    totalBooks: string;
    totalNotes: string;
    daysUnit: string;
    booksUnit: string;
    notesUnit: string;
    last7DaysTitle: string;
    minutesUnit: string;
    monthCalendarTitle: (year: number, month: number) => string;
    monthCheckInCount: (days: number) => string;
    weekdays: string[];
    readingLogTitle: string;
    logEmpty: string;
    logEmptySub: string;
    adjustGoal: string;
    manualCheckInToast: string;
    addOfflineLog: string;
    logDurationMin: (m: number) => string;
  };
  settings: {
    title: string;
    subtitle: string;
    sectionGeneral: string;
    language: string;
    languageZh: string;
    languageEn: string;
    dailyGoal: string;
    goalMinutes: (m: number) => string;
    sectionAppearance: string;
    darkMode: string;
    appearanceSystem: string;
    appearanceLight: string;
    appearanceDark: string;
    accentColor: string;
    accentNames: Record<AccentColorId, string>;
    sectionHelp: string;
    userGuide: string;
    userGuideSub: string;
    aboutUs: string;
    aboutUsSub: string;
    done: string;
    guideTitle: string;
    guideSteps: { title: string; body: string; icon: string }[];
    aboutTitle: string;
    aboutTagline: string;
    aboutVersion: string;
    aboutDesc: string;
    aboutPrivacyTitle: string;
    aboutPrivacyDesc: string;
    aboutFormatsTitle: string;
    aboutFormatsDesc: string;
  };
  reader: {
    prevChapter: string;
    nextChapter: string;
    prevPage: string;
    nextPage: string;
    toc: string;
    notes: string;
    typography: string;
    scrollMode: string;
    pagedMode: string;
    listen: string;
    showToolbar: string;
    originalPdf: string;
    reflowText: string;
    settingsTitle: string;
    fontSize: string;
    lineHeight: string;
    lineCompact: string;
    lineNormal: string;
    lineRelaxed: string;
    margins: string;
    marginWide: string;
    marginNormal: string;
    marginAiry: string;
    pageTurn: string;
    scrollOption: string;
    pagedOption: string;
    fontFamily: string;
    paperTheme: string;
    drawerBookmarks: string;
    drawerNotes: string;
    emptyBookmarks: string;
    emptyNotes: string;
    notePrefix: string;
    searchPlaceholder: string;
    searchMatches: (n: number) => string;
    searchScope: (chapters: number) => string;
    searchEmpty: (q: string) => string;
    highlightTitle: string;
    editHighlightTitle: string;
    save: string;
    notePlaceholder: string;
    speakFromHere: string;
    deleteBtn: string;
    ttsPlaying: string;
    ttsPaused: string;
    ttsSegment: (curr: number, total: number) => string;
    autoNextChapter: string;
    pdfPageInfo: (pages: number) => string;
    switchToReflow: string;
  };
}

const zh: Translations = {
  appName: '墨韵阅读',
  tabs: {
    bookshelf: '书架',
    stats: '统计',
    settings: '设置',
  },
  greetings: {
    morning: '早安 · 晨光宜读',
    afternoon: '午安 · 偷得浮生半日闲',
    evening: '晚安 · 静夜书香伴眠',
  },
  bookshelf: {
    title: '书架',
    importBtn: '导入',
    searchPlaceholder: '搜索书名、作者或文件名',
    allFormats: '全部',
    todayPulse: (mins, goal) => `今日已读 ${mins} / ${goal} 分钟`,
    streakPill: (days) => `连续打卡 ${days} 天`,
    currentlyReading: '正在阅读',
    continueReading: '继续阅读',
    allBooks: (count) => `我的藏书（${count}）`,
    filteredBooks: (format, count) => `${format} 图书（${count}）`,
    chapters: (n) => `${n} 章`,
    readPercent: (p) => `已读 ${p}%`,
    notStarted: '尚未开始',
    newlyAdded: '新导入',
    notesCount: (n) => `${n} 条笔记`,
    bookmarksCount: (n) => `${n} 书签`,
    emptyTitle: '书架空空如也',
    emptySubtitle: '点击下方按钮从设备导入 TXT、EPUB、PDF 或 Markdown 图书。',
    importLocalBtn: '导入本地图书',
    bookDetails: '图书详情',
    close: '关闭',
    authorLabel: '作者',
    startReading: '开始阅读',
    removeFromShelf: '移出书架',
    cancel: '取消',
    confirmDeleteBook: '确认删除本书及笔记',
    removedToast: '已从书架移除该图书',
    importedToast: (title, format, chapters) => `已导入《${title}》（${format} · 共 ${chapters} 章节）`,
    loadingShelf: '正在打开墨韵书架…',
    viewListA11y: '切换为列表视图',
    viewGridA11y: '切换为封面网格',
  },
  stats: {
    title: '阅读统计',
    subtitle: '记录每一刻安静的阅读时光',
    todayReading: '今日阅读时长',
    dailyGoal: (goal) => `每日目标 ${goal} 分钟`,
    goalReached: '今日目标已达成',
    streakLabel: (days) => `已连续打卡 ${days} 天`,
    checkInBtn: '今日阅读打卡',
    checkedInBtn: '今日已打卡',
    totalDuration: '累计时长',
    totalDays: '打卡天数',
    totalBooks: '书架藏书',
    totalNotes: '划线笔记',
    daysUnit: '天',
    booksUnit: '本',
    notesUnit: '条',
    last7DaysTitle: '近 7 日阅读时长',
    minutesUnit: '分钟',
    monthCalendarTitle: (year, month) => `${year} 年 ${month} 月阅读打卡`,
    monthCheckInCount: (days) => `本月打卡 ${days} 天`,
    weekdays: ['日', '一', '二', '三', '四', '五', '六'],
    readingLogTitle: '读书记录',
    logEmpty: '暂无阅读记录',
    logEmptySub: '打开任意图书阅读超过 15 秒，系统将自动记录你的阅读时长。',
    adjustGoal: '调整目标',
    manualCheckInToast: '打卡成功！保持每日阅读好习惯。',
    addOfflineLog: '记一笔',
    logDurationMin: (m) => (m < 1 ? '不足 1 分钟' : `${m} 分钟`),
  },
  settings: {
    title: '设置',
    subtitle: '定制属于你的舒适阅读空间',
    sectionGeneral: '通用与目标',
    language: '应用语言',
    languageZh: '简体中文',
    languageEn: 'English',
    dailyGoal: '每日阅读目标',
    goalMinutes: (m) => `${m} 分钟`,
    sectionAppearance: '外观与主题',
    darkMode: '深色模式',
    appearanceSystem: '跟随系统',
    appearanceLight: '浅色',
    appearanceDark: '深色',
    accentColor: '颜色主题',
    accentNames: {
      blue: '海韵蓝',
      amber: '墨韵琥珀',
      forest: '松烟青绿',
      indigo: '暮山紫韵',
      crimson: '绯红印章',
    },
    sectionHelp: '帮助与支持',
    userGuide: '使用教程',
    userGuideSub: '导入图书、排版、划线与听书指南',
    aboutUs: '关于我们',
    aboutUsSub: '墨韵阅读 v1.1.0 · 本地隐私优先',
    done: '完成',
    guideTitle: '使用教程',
    guideSteps: [
      {
        icon: 'document-text-outline',
        title: '1. 导入本地电子书',
        body: '点击书架右上角「+ 导入」，支持从系统文件选择 TXT（自动识别 UTF-8/GBK 并智能分章）、EPUB、PDF 与 Markdown。',
      },
      {
        icon: 'color-palette-outline',
        title: '2. 舒适排版与纸张主题',
        body: '阅读时点击底部「排版」，可自由调节字号、行距、边距、字体与 4 套护眼纸张主题，并随时切换上下滚动或左右翻页。',
      },
      {
        icon: 'create-outline',
        title: '3. 划线高亮与读书笔记',
        body: '轻点正文任意段落即可弹出笔记面板，选择 4 种高亮色彩并写下批注；所有笔记与书签都可在底部「笔记」中一键回顾。',
      },
      {
        icon: 'headset-outline',
        title: '4. TTS 语音听书与搜索',
        body: '点击右上角耳机图标开启逐段高亮听书，支持 0.75x–2.0x 语速与自动续读下一章；点击放大镜即可全书关键词搜索。',
      },
      {
        icon: 'stats-chart-outline',
        title: '5. 阅读时长统计与打卡',
        body: '在阅读界面停留时会自动累计时长，前往底部「统计」页查看近 7 日趋势、月度打卡日历与完整读书记录。',
      },
    ],
    aboutTitle: '关于我们',
    aboutTagline: '让每一次翻页都回归纯粹与专注',
    aboutVersion: '版本 1.1.0 (Expo React Native)',
    aboutDesc:
      '墨韵阅读 (InkFlow Reader) 是一款遵循 Apple Human Interface Guidelines 设计的跨平台本地电子书阅读器，致力于提供赏心悦目的排版体验与安静可靠的知识沉淀空间。',
    aboutPrivacyTitle: '本地优先，保护隐私',
    aboutPrivacyDesc: '您导入的图书文件、阅读进度、书签、划线笔记与统计数据全部仅保存在本机，不会上传至任何第三方服务器。',
    aboutFormatsTitle: '支持的图书格式',
    aboutFormatsDesc: 'TXT（UTF-8/UTF-16/GBK 智能分章）、EPUB 2/3、PDF（原版与重排双模式）、Markdown。',
  },
  reader: {
    prevChapter: '上一章',
    nextChapter: '下一章',
    prevPage: '上一页',
    nextPage: '下一页',
    toc: '目录',
    notes: '笔记',
    typography: '排版',
    scrollMode: '滚动',
    pagedMode: '翻页',
    listen: '听书',
    showToolbar: '显示工具栏',
    originalPdf: '原版 PDF',
    reflowText: '重排文本',
    settingsTitle: '排版与主题',
    fontSize: '字号',
    lineHeight: '行距',
    lineCompact: '紧凑',
    lineNormal: '适中',
    lineRelaxed: '舒展',
    margins: '边距',
    marginWide: '宽幅',
    marginNormal: '标准',
    marginAiry: '留白',
    pageTurn: '翻页',
    scrollOption: '上下滚动',
    pagedOption: '左右翻页',
    fontFamily: '字体',
    paperTheme: '纸张主题',
    drawerBookmarks: '书签',
    drawerNotes: '笔记',
    emptyBookmarks: '暂无书签，点击阅读页右上角书签图标即可收藏当前章节。',
    emptyNotes: '暂无划线与笔记，阅读时轻点任意段落即可高亮并记录批注。',
    notePrefix: '笔记：',
    searchPlaceholder: '输入关键词全文搜索',
    searchMatches: (n) => `共找到 ${n} 处匹配`,
    searchScope: (chapters) => `在全书 ${chapters} 个章节中检索`,
    searchEmpty: (q) => `未找到包含「${q}」的段落`,
    highlightTitle: '划线与笔记',
    editHighlightTitle: '编辑笔记',
    save: '保存',
    notePlaceholder: '写下你的读书感悟或批注（选填）',
    speakFromHere: '从此段开始听书',
    deleteBtn: '删除',
    ttsPlaying: '正在语音朗读',
    ttsPaused: '朗读已暂停',
    ttsSegment: (curr, total) => `第 ${curr} / ${total} 段`,
    autoNextChapter: '自动续章',
    pdfPageInfo: (pages) => `原版 PDF · 共 ${pages} 页`,
    switchToReflow: '重排/听书',
  },
};

const en: Translations = {
  appName: 'InkFlow Reader',
  tabs: {
    bookshelf: 'Library',
    stats: 'Stats',
    settings: 'Settings',
  },
  greetings: {
    morning: 'Good morning · Quiet time to read',
    afternoon: 'Good afternoon · Pick up a chapter',
    evening: 'Good evening · Unwind with a book',
  },
  bookshelf: {
    title: 'Library',
    importBtn: 'Import',
    searchPlaceholder: 'Search titles, authors, or files',
    allFormats: 'All',
    todayPulse: (mins, goal) => `Today ${mins} / ${goal} min`,
    streakPill: (days) => `${days}-day streak`,
    currentlyReading: 'Continue Reading',
    continueReading: 'Resume',
    allBooks: (count) => `My Shelf (${count})`,
    filteredBooks: (format, count) => `${format} Books (${count})`,
    chapters: (n) => `${n} ch`,
    readPercent: (p) => `${p}% read`,
    notStarted: 'Unread',
    newlyAdded: 'New',
    notesCount: (n) => `${n} notes`,
    bookmarksCount: (n) => `${n} bookmarks`,
    emptyTitle: 'Your shelf is empty',
    emptySubtitle: 'Tap below to import local TXT, EPUB, PDF, or Markdown books.',
    importLocalBtn: 'Import Local Book',
    bookDetails: 'Book Details',
    close: 'Close',
    authorLabel: 'Author',
    startReading: 'Start Reading',
    removeFromShelf: 'Remove from Shelf',
    cancel: 'Cancel',
    confirmDeleteBook: 'Delete Book & Notes',
    removedToast: 'Book removed from library',
    importedToast: (title, format, chapters) =>
      `Imported “${title}” (${format} · ${chapters} chapters)`,
    loadingShelf: 'Opening InkFlow Library…',
    viewListA11y: 'Switch to list view',
    viewGridA11y: 'Switch to grid view',
  },
  stats: {
    title: 'Reading Stats',
    subtitle: 'Track your daily habit and reading history',
    todayReading: "Today's Reading",
    dailyGoal: (goal) => `Daily goal ${goal} min`,
    goalReached: 'Daily Goal Reached',
    streakLabel: (days) => `${days}-day reading streak`,
    checkInBtn: 'Check In Today',
    checkedInBtn: 'Checked In Today',
    totalDuration: 'Total Time',
    totalDays: 'Check-In Days',
    totalBooks: 'Books',
    totalNotes: 'Notes',
    daysUnit: 'days',
    booksUnit: '',
    notesUnit: '',
    last7DaysTitle: 'Last 7 Days',
    minutesUnit: 'min',
    monthCalendarTitle: (year, month) => `${year}-${String(month).padStart(2, '0')} Check-Ins`,
    monthCheckInCount: (days) => `${days} days this month`,
    weekdays: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
    readingLogTitle: 'Reading History',
    logEmpty: 'No reading sessions yet',
    logEmptySub: 'Open any book and read for over 15 seconds to log time automatically.',
    adjustGoal: 'Daily Goal',
    manualCheckInToast: 'Checked in for today! Keep your streak going.',
    addOfflineLog: 'Log',
    logDurationMin: (m) => (m < 1 ? '< 1 min' : `${m} min`),
  },
  settings: {
    title: 'Settings',
    subtitle: 'Tailor your personal reading studio',
    sectionGeneral: 'General & Goal',
    language: 'Language',
    languageZh: '简体中文',
    languageEn: 'English',
    dailyGoal: 'Daily Reading Goal',
    goalMinutes: (m) => `${m} min`,
    sectionAppearance: 'Appearance & Theme',
    darkMode: 'Dark Mode',
    appearanceSystem: 'System',
    appearanceLight: 'Light',
    appearanceDark: 'Dark',
    accentColor: 'Color Theme',
    accentNames: {
      blue: 'Ocean Blue',
      amber: 'Warm Amber',
      forest: 'Forest Sage',
      indigo: 'Royal Indigo',
      crimson: 'Crimson Seal',
    },
    sectionHelp: 'Help & Info',
    userGuide: 'User Guide',
    userGuideSub: 'Importing, typography, highlights & TTS',
    aboutUs: 'About InkFlow',
    aboutUsSub: 'InkFlow Reader v1.1.0 · Local-first',
    done: 'Done',
    guideTitle: 'User Guide',
    guideSteps: [
      {
        icon: 'document-text-outline',
        title: '1. Import Local Books',
        body: 'Tap "+ Import" in Library to load TXT (auto UTF-8/GBK & smart chapters), EPUB, PDF, or Markdown files from your device.',
      },
      {
        icon: 'color-palette-outline',
        title: '2. Typography & Paper Themes',
        body: 'Tap "Type" while reading to customize font size, line spacing, margins, typeface, 4 eye-care paper themes, and scroll vs. paged reading.',
      },
      {
        icon: 'create-outline',
        title: '3. Highlights & Notes',
        body: 'Tap any paragraph while reading to highlight in 4 colors and write a study note. Review all highlights and bookmarks anytime.',
      },
      {
        icon: 'headset-outline',
        title: '4. Text-to-Speech & Full Search',
        body: 'Tap the headphones icon to listen paragraph by paragraph (0.75x–2.0x speed, auto next chapter). Tap search to find words across all chapters.',
      },
      {
        icon: 'stats-chart-outline',
        title: '5. Stats & Daily Check-In',
        body: 'Reading time is tracked automatically while you read. Visit the Stats tab for 7-day trends, monthly check-in calendar, and reading logs.',
      },
    ],
    aboutTitle: 'About InkFlow',
    aboutTagline: 'Pure, distraction-free reading on every page',
    aboutVersion: 'Version 1.1.0 (Expo React Native)',
    aboutDesc:
      'InkFlow Reader is a cross-platform local e-book reader crafted to Apple Human Interface Guidelines—combining inviting editorial bookshelves with focused typography and knowledge capture.',
    aboutPrivacyTitle: 'Local-First Privacy',
    aboutPrivacyDesc:
      'All imported books, progress, bookmarks, notes, and reading statistics stay strictly on your device and are never uploaded.',
    aboutFormatsTitle: 'Supported Formats',
    aboutFormatsDesc: 'TXT (UTF-8/UTF-16/GBK), EPUB 2/3, PDF (Original & Reflow), Markdown.',
  },
  reader: {
    prevChapter: 'Previous',
    nextChapter: 'Next Chapter',
    prevPage: 'Prev',
    nextPage: 'Next',
    toc: 'Contents',
    notes: 'Notes',
    typography: 'Type',
    scrollMode: 'Scroll',
    pagedMode: 'Paged',
    listen: 'Listen',
    showToolbar: 'Show Controls',
    originalPdf: 'Original PDF',
    reflowText: 'Reflow Text',
    settingsTitle: 'Typography & Theme',
    fontSize: 'Size',
    lineHeight: 'Leading',
    lineCompact: 'Tight',
    lineNormal: 'Medium',
    lineRelaxed: 'Loose',
    margins: 'Margins',
    marginWide: 'Wide',
    marginNormal: 'Standard',
    marginAiry: 'Airy',
    pageTurn: 'Layout',
    scrollOption: 'Scroll',
    pagedOption: 'Paged',
    fontFamily: 'Font',
    paperTheme: 'Paper Theme',
    drawerBookmarks: 'Bookmarks',
    drawerNotes: 'Notes',
    emptyBookmarks: 'No bookmarks yet. Tap the bookmark icon in the top bar to save this chapter.',
    emptyNotes: 'No highlights yet. Tap any paragraph while reading to highlight or add a note.',
    notePrefix: 'Note: ',
    searchPlaceholder: 'Search full book',
    searchMatches: (n) => `${n} match${n === 1 ? '' : 'es'} found`,
    searchScope: (chapters) => `Searching across ${chapters} chapters`,
    searchEmpty: (q) => `No matches for “${q}”`,
    highlightTitle: 'Highlight & Note',
    editHighlightTitle: 'Edit Note',
    save: 'Save',
    notePlaceholder: 'Write your thought or annotation (optional)',
    speakFromHere: 'Listen from here',
    deleteBtn: 'Delete',
    ttsPlaying: 'Speaking aloud',
    ttsPaused: 'Speech paused',
    ttsSegment: (curr, total) => `Block ${curr} / ${total}`,
    autoNextChapter: 'Auto Next',
    pdfPageInfo: (pages) => `Original PDF · ${pages} pages`,
    switchToReflow: 'Reflow / TTS',
  },
};

export const TRANSLATIONS: Record<AppLanguage, Translations> = { zh, en };

export function getTimeGreeting(lang: AppLanguage, hour = new Date().getHours()): string {
  const g = TRANSLATIONS[lang].greetings;
  if (hour < 12) return g.morning;
  if (hour < 18) return g.afternoon;
  return g.evening;
}
