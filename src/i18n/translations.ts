import { AccentColorId, AppLanguage, BookshelfSortBy } from '../types/book';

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
    favoritesFilter: string;
    finishedFilter: string;
    todayPulse: (mins: number, goal: number) => string;
    streakPill: (days: number) => string;
    currentlyReading: string;
    continueReading: string;
    allBooks: (count: number) => string;
    filteredBooks: (label: string, count: number) => string;
    chapters: (n: number) => string;
    readPercent: (p: number) => string;
    finishedBadge: string;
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
    favoriteBtn: string;
    unfavoriteBtn: string;
    markFinishedBtn: string;
    markReadingBtn: string;
    removeFromShelf: string;
    cancel: string;
    confirmDeleteBook: string;
    removedToast: string;
    importedToast: (title: string, format: string, chapters: number) => string;
    loadingShelf: string;
    viewListA11y: string;
    viewGridA11y: string;
    sortLabels: Record<BookshelfSortBy, string>;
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
    badgesTitle: string;
    badgesUnlockedCount: (unlocked: number, total: number) => string;
    readingLogTitle: string;
    logEmpty: string;
    logEmptySub: string;
    adjustGoal: string;
    manualCheckInToast: string;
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
    autoScroll: string;
    autoScrollActive: string;
    showToolbar: string;
    originalPdf: string;
    reflowText: string;
    settingsTitle: string;
    brightness: string;
    fontSize: string;
    fontWeight: string;
    weightRegular: string;
    weightMedium: string;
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
    tapToTurn: string;
    firstLineIndent: string;
    textAlign: string;
    alignLeft: string;
    alignJustify: string;
    onLabel: string;
    offLabel: string;
    fontFamily: string;
    paperTheme: string;
    drawerBookmarks: string;
    drawerNotes: string;
    exportNotes: string;
    exportedNotice: string;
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
    shareQuote: string;
    notePlaceholder: string;
    speakFromHere: string;
    deleteBtn: string;
    ttsPlaying: string;
    ttsPaused: string;
    ttsSegment: (curr: number, total: number) => string;
    autoNextChapter: string;
    sleepTimerOff: string;
    sleepTimerMins: (m: number) => string;
    remainingMins: (m: number) => string;
    pdfPageInfo: (pages: number) => string;
    switchToReflow: string;
    tapHintCenter: string;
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
    favoritesFilter: '收藏',
    finishedFilter: '已读完',
    todayPulse: (mins, goal) => `今日已读 ${mins} / ${goal} 分钟`,
    streakPill: (days) => `连续打卡 ${days} 天`,
    currentlyReading: '正在阅读',
    continueReading: '继续阅读',
    allBooks: (count) => `我的藏书（${count}）`,
    filteredBooks: (label, count) => `${label}（${count}）`,
    chapters: (n) => `${n} 章`,
    readPercent: (p) => `已读 ${p}%`,
    finishedBadge: '已读完',
    notStarted: '尚未开始',
    newlyAdded: '新导入',
    notesCount: (n) => `${n} 条笔记`,
    bookmarksCount: (n) => `${n} 书签`,
    emptyTitle: '暂无匹配的图书',
    emptySubtitle:
      '支持导入 TXT、EPUB、PDF、Markdown、DOCX、MOBI/AZW、FB2、HTML、RTF 与 CBZ 漫画包。',
    importLocalBtn: '导入本地图书',
    bookDetails: '图书详情',
    close: '关闭',
    authorLabel: '作者',
    startReading: '开始阅读',
    favoriteBtn: '加入收藏',
    unfavoriteBtn: '取消收藏',
    markFinishedBtn: '标记已读完',
    markReadingBtn: '标为在读',
    removeFromShelf: '移出书架',
    cancel: '取消',
    confirmDeleteBook: '确认删除本书及笔记',
    removedToast: '已从书架移除该图书',
    importedToast: (title, format, chapters) => `已导入《${title}》（${format} · 共 ${chapters} 章节）`,
    loadingShelf: '正在打开墨韵书架…',
    viewListA11y: '切换为列表视图',
    viewGridA11y: '切换为封面网格',
    sortLabels: {
      recent: '最近阅读',
      title: '按书名',
      progress: '按进度',
      added: '最新导入',
    },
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
    badgesTitle: '阅读成就勋章',
    badgesUnlockedCount: (unlocked, total) => `已解锁 ${unlocked} / ${total}`,
    readingLogTitle: '读书记录',
    logEmpty: '暂无阅读记录',
    logEmptySub: '打开任意图书阅读超过 15 秒，系统将自动记录你的阅读时长。',
    adjustGoal: '调整目标',
    manualCheckInToast: '打卡成功！保持每日阅读好习惯。',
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
    userGuideSub: '三区点击翻页、10 种格式导入、划线导出与听书',
    aboutUs: '关于我们',
    aboutUsSub: '墨韵阅读 v1.2.0 · 本地隐私优先',
    done: '完成',
    guideTitle: '使用教程',
    guideSteps: [
      {
        icon: 'hand-left-outline',
        title: '1. 轻点三区翻页与沉浸模式',
        body: '阅读时轻点屏幕中间即可隐藏或呼出上下工具栏；轻点屏幕左侧/右侧（或左右滑动）即可翻上一页/下一页；长按任意段落即可划线写笔记。',
      },
      {
        icon: 'document-text-outline',
        title: '2. 支持 10 种常用图书与文档格式',
        body: '点击书架右上角「+ 导入」，支持 TXT（自动 UTF-8/GBK 与分章）、EPUB、PDF、Markdown、DOCX（Word）、MOBI/AZW、FB2、HTML、RTF 与 CBZ 漫画包。',
      },
      {
        icon: 'color-palette-outline',
        title: '3. 护眼亮度与精细排版',
        body: '点击底部「排版」可调节护眼亮度遮罩、字号、字重粗细、行距、边距、首行缩进、两端对齐与 4 套纸张主题，并支持滚动模式下的「自动滚屏」。',
      },
      {
        icon: 'share-outline',
        title: '4. 划线笔记与一键导出',
        body: '长按段落选择 4 色高亮并写批注，还可一键分享金句；在底部「笔记」抽屉点击「导出」，即可将整本书笔记导出为 Markdown 文本。',
      },
      {
        icon: 'headset-outline',
        title: '5. 听书定时与阅读成就',
        body: '点击耳机图标开启逐段高亮 TTS 听书，支持 0.75x–2.0x 语速、15/30/60 分钟睡眠定时与自动续章；在「统计」页查看阅读时长、打卡日历与成就勋章。',
      },
    ],
    aboutTitle: '关于我们',
    aboutTagline: '让每一次翻页都回归纯粹与专注',
    aboutVersion: '版本 1.2.0 (Expo React Native)',
    aboutDesc:
      '墨韵阅读 (InkFlow Reader) 是一款遵循 Apple Human Interface Guidelines 设计的跨平台本地电子书阅读器，致力于提供赏心悦目的排版体验、顺手的翻页手感与可靠的知识沉淀空间。',
    aboutPrivacyTitle: '本地优先，保护隐私',
    aboutPrivacyDesc:
      '您导入的图书文件、阅读进度、书签、划线笔记与统计数据全部仅保存在本机，不会上传至任何第三方服务器。',
    aboutFormatsTitle: '支持的 10 种图书与文档格式',
    aboutFormatsDesc:
      'TXT（UTF-8/UTF-16/GBK）、EPUB 2/3、PDF（原版与重排）、Markdown、DOCX、MOBI / PRC / AZW（无加密）、FB2、HTML、RTF、CBZ 漫画图集。',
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
    autoScroll: '滚屏',
    autoScrollActive: '暂停滚屏',
    showToolbar: '显示工具栏',
    originalPdf: '原版 PDF',
    reflowText: '重排文本',
    settingsTitle: '排版与阅读设置',
    brightness: '亮度',
    fontSize: '字号',
    fontWeight: '字重',
    weightRegular: '常规',
    weightMedium: '加粗',
    lineHeight: '行距',
    lineCompact: '紧凑',
    lineNormal: '适中',
    lineRelaxed: '舒展',
    margins: '边距',
    marginWide: '宽幅',
    marginNormal: '标准',
    marginAiry: '留白',
    pageTurn: '模式',
    scrollOption: '上下滚动',
    pagedOption: '左右翻页',
    tapToTurn: '点击左右翻页',
    firstLineIndent: '首行缩进',
    textAlign: '对齐',
    alignLeft: '左对齐',
    alignJustify: '两端对齐',
    onLabel: '开启',
    offLabel: '关闭',
    fontFamily: '字体',
    paperTheme: '纸张主题',
    drawerBookmarks: '书签',
    drawerNotes: '笔记',
    exportNotes: '导出笔记',
    exportedNotice: '已准备好导出全部划线笔记',
    emptyBookmarks: '暂无书签，点击阅读页右上角书签图标即可收藏当前章节。',
    emptyNotes: '暂无划线与笔记，长按正文任意段落即可高亮并记录批注。',
    notePrefix: '笔记：',
    searchPlaceholder: '输入关键词全文搜索',
    searchMatches: (n) => `共找到 ${n} 处匹配`,
    searchScope: (chapters) => `在全书 ${chapters} 个章节中检索`,
    searchEmpty: (q) => `未找到包含「${q}」的段落`,
    highlightTitle: '划线与笔记',
    editHighlightTitle: '编辑笔记',
    save: '保存',
    shareQuote: '分享金句',
    notePlaceholder: '写下你的读书感悟或批注（选填）',
    speakFromHere: '从此段听书',
    deleteBtn: '删除',
    ttsPlaying: '正在语音朗读',
    ttsPaused: '朗读已暂停',
    ttsSegment: (curr, total) => `第 ${curr} / ${total} 段`,
    autoNextChapter: '自动续章',
    sleepTimerOff: '定时关',
    sleepTimerMins: (m) => `${m}分停`,
    remainingMins: (m) => (m <= 0 ? '即将读完' : `全书约剩 ${m} 分钟`),
    pdfPageInfo: (pages) => `原版 PDF · 共 ${pages} 页`,
    switchToReflow: '重排/听书',
    tapHintCenter: '轻点左/右翻页 · 轻点中间显隐菜单 · 长按段落记笔记',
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
    favoritesFilter: 'Favorites',
    finishedFilter: 'Finished',
    todayPulse: (mins, goal) => `Today ${mins} / ${goal} min`,
    streakPill: (days) => `${days}-day streak`,
    currentlyReading: 'Continue Reading',
    continueReading: 'Resume',
    allBooks: (count) => `My Shelf (${count})`,
    filteredBooks: (label, count) => `${label} (${count})`,
    chapters: (n) => `${n} ch`,
    readPercent: (p) => `${p}% read`,
    finishedBadge: 'Finished',
    notStarted: 'Unread',
    newlyAdded: 'New',
    notesCount: (n) => `${n} notes`,
    bookmarksCount: (n) => `${n} bookmarks`,
    emptyTitle: 'No matching books',
    emptySubtitle:
      'Import local TXT, EPUB, PDF, Markdown, DOCX, MOBI/AZW, FB2, HTML, RTF, or CBZ archives.',
    importLocalBtn: 'Import Local Book',
    bookDetails: 'Book Details',
    close: 'Close',
    authorLabel: 'Author',
    startReading: 'Start Reading',
    favoriteBtn: 'Add to Favorites',
    unfavoriteBtn: 'Remove Favorite',
    markFinishedBtn: 'Mark as Finished',
    markReadingBtn: 'Mark as Reading',
    removeFromShelf: 'Remove from Shelf',
    cancel: 'Cancel',
    confirmDeleteBook: 'Delete Book & Notes',
    removedToast: 'Book removed from library',
    importedToast: (title, format, chapters) =>
      `Imported “${title}” (${format} · ${chapters} chapters)`,
    loadingShelf: 'Opening InkFlow Library…',
    viewListA11y: 'Switch to list view',
    viewGridA11y: 'Switch to grid view',
    sortLabels: {
      recent: 'Recent',
      title: 'Title',
      progress: 'Progress',
      added: 'Newest',
    },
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
    badgesTitle: 'Reading Badges',
    badgesUnlockedCount: (unlocked, total) => `${unlocked} / ${total} unlocked`,
    readingLogTitle: 'Reading History',
    logEmpty: 'No reading sessions yet',
    logEmptySub: 'Open any book and read for over 15 seconds to log time automatically.',
    adjustGoal: 'Daily Goal',
    manualCheckInToast: 'Checked in for today! Keep your streak going.',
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
    userGuideSub: 'Tap zones, 10 formats, note export & sleep timer',
    aboutUs: 'About InkFlow',
    aboutUsSub: 'InkFlow Reader v1.2.0 · Local-first',
    done: 'Done',
    guideTitle: 'User Guide',
    guideSteps: [
      {
        icon: 'hand-left-outline',
        title: '1. Tap Zones & Immersive Reading',
        body: 'Tap the center of the screen to hide or show toolbars. Tap left/right (or swipe left/right) to turn pages. Long-press any paragraph to highlight or add notes.',
      },
      {
        icon: 'document-text-outline',
        title: '2. 10 Popular Book & Document Formats',
        body: 'Import TXT (auto UTF-8/GBK), EPUB, PDF, Markdown, DOCX (Word), MOBI/AZW, FB2, HTML, RTF, and CBZ comic archives.',
      },
      {
        icon: 'color-palette-outline',
        title: '3. Brightness Dimmer & Typography',
        body: 'Adjust eye-care brightness dimmer, font size, weight, leading, margins, first-line indent, alignment, 4 paper themes, and Auto-Scroll.',
      },
      {
        icon: 'share-outline',
        title: '4. Highlights & Markdown Export',
        body: 'Long-press paragraphs to highlight in 4 colors, share quotes, or export all book annotations as Markdown from the Notes drawer.',
      },
      {
        icon: 'headset-outline',
        title: '5. TTS Sleep Timer & Badges',
        body: 'Listen hands-free with 0.75x–2.0x speed, 15/30/60 min sleep timer, and unlock reading achievement badges in Stats.',
      },
    ],
    aboutTitle: 'About InkFlow',
    aboutTagline: 'Pure, distraction-free reading on every page',
    aboutVersion: 'Version 1.2.0 (Expo React Native)',
    aboutDesc:
      'InkFlow Reader is a cross-platform local e-book reader crafted to Apple Human Interface Guidelines—combining tactile page turns, 10-format support, and quiet knowledge capture.',
    aboutPrivacyTitle: 'Local-First Privacy',
    aboutPrivacyDesc:
      'All imported books, progress, bookmarks, notes, and reading statistics stay strictly on your device and are never uploaded.',
    aboutFormatsTitle: '10 Supported Formats',
    aboutFormatsDesc:
      'TXT (UTF-8/UTF-16/GBK), EPUB 2/3, PDF (Original & Reflow), Markdown, DOCX, DRM-free MOBI / PRC / AZW, FB2, HTML, RTF, CBZ.',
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
    autoScroll: 'Auto',
    autoScrollActive: 'Pause',
    showToolbar: 'Show Controls',
    originalPdf: 'Original PDF',
    reflowText: 'Reflow Text',
    settingsTitle: 'Typography & Reading',
    brightness: 'Dimmer',
    fontSize: 'Size',
    fontWeight: 'Weight',
    weightRegular: 'Regular',
    weightMedium: 'Medium',
    lineHeight: 'Leading',
    lineCompact: 'Tight',
    lineNormal: 'Medium',
    lineRelaxed: 'Loose',
    margins: 'Margins',
    marginWide: 'Wide',
    marginNormal: 'Standard',
    marginAiry: 'Airy',
    pageTurn: 'Mode',
    scrollOption: 'Scroll',
    pagedOption: 'Paged',
    tapToTurn: 'Tap Left/Right to Page',
    firstLineIndent: 'Indent',
    textAlign: 'Align',
    alignLeft: 'Left',
    alignJustify: 'Justify',
    onLabel: 'On',
    offLabel: 'Off',
    fontFamily: 'Font',
    paperTheme: 'Paper Theme',
    drawerBookmarks: 'Bookmarks',
    drawerNotes: 'Notes',
    exportNotes: 'Export',
    exportedNotice: 'Notes ready to share / copied',
    emptyBookmarks: 'No bookmarks yet. Tap the bookmark icon in the top bar to save this chapter.',
    emptyNotes: 'No highlights yet. Long-press any paragraph while reading to highlight or add a note.',
    notePrefix: 'Note: ',
    searchPlaceholder: 'Search full book',
    searchMatches: (n) => `${n} match${n === 1 ? '' : 'es'} found`,
    searchScope: (chapters) => `Searching across ${chapters} chapters`,
    searchEmpty: (q) => `No matches for “${q}”`,
    highlightTitle: 'Highlight & Note',
    editHighlightTitle: 'Edit Note',
    save: 'Save',
    shareQuote: 'Share Quote',
    notePlaceholder: 'Write your thought or annotation (optional)',
    speakFromHere: 'Listen Here',
    deleteBtn: 'Delete',
    ttsPlaying: 'Speaking aloud',
    ttsPaused: 'Speech paused',
    ttsSegment: (curr, total) => `Block ${curr} / ${total}`,
    autoNextChapter: 'Auto Next',
    sleepTimerOff: 'Timer Off',
    sleepTimerMins: (m) => `${m}m Stop`,
    remainingMins: (m) => (m <= 0 ? 'Almost done' : `~${m} min left`),
    pdfPageInfo: (pages) => `Original PDF · ${pages} pages`,
    switchToReflow: 'Reflow / TTS',
    tapHintCenter: 'Tap left/right to turn · Tap center for menu · Long-press to note',
  },
};

export const TRANSLATIONS: Record<AppLanguage, Translations> = { zh, en };

export function getTimeGreeting(lang: AppLanguage, hour = new Date().getHours()): string {
  const g = TRANSLATIONS[lang].greetings;
  if (hour < 12) return g.morning;
  if (hour < 18) return g.afternoon;
  return g.evening;
}
