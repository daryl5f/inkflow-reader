import { Annotation, Book, BookContent, Bookmark } from '../types/book';
import { parseMarkdownBook } from '../parsers/markdownParser';
import { buildMinimalPdfBytes, parsePdfBook } from '../parsers/pdfParser';
import { parseTxtBook } from '../parsers/txtParser';

const SAMPLE_TXT_CONTENT = `作者：沈听雨

序章 暮色里的旧书店

深秋的傍晚来得格外早。巷口那盏暖黄色的路灯刚亮起来，旧书店的木门便发出一声悠长的吱呀轻响。细雨顺着青灰色的屋檐滴落，在石板路上敲出细碎而有节奏的声响，整条老街像是忽然慢了下来。

店里弥漫着松木书架与陈年纸张交织的气息。角落的铜制台灯下，一整排线装书和现代平装本静静靠在一起，像是跨越了数十年的老友。玻璃橱窗上凝着一层薄薄的水汽，把街对面面包房漏出的橘色光晕拉成柔和的光带。

柜台旁的黑胶唱机正低低地转着，偶有轻微的沙沙声夹杂在大提琴的旋律之间。每当雨夜降临，城里匆忙赶路的人们都会加快步伐，只有少数不急着回家的人，会推开这扇挂着黄铜风铃的木门，把潮湿的雨衣挂在门廊，然后在泛黄的书页里躲过一整晚的秋风。

书店老板姓周，街坊们都习惯叫他周伯。他从不在店里催促客人买书，只是每隔一小时拎着一只紫砂壶，给每个角落续上一杯温热的陈皮普洱。用他的话说，书和人一样，讲究缘分，有些书要在书架上等十年，才等得到真正读懂它第一页的那个人。

第一章 风起青萍之末

林屿把伞收在门廊的陶瓷桶里，甩了甩袖口上的雨珠。他从大衣内袋掏出一张泛黄的借书卡，上面用钢笔写着一行清瘦的字迹：『凡所阅读，皆为重逢』。这张卡片是他整理祖父遗物时，从一只铁皮饼干盒底层翻出来的，边缘已经磨出温柔的毛边。

柜台后的老人没有抬头，只是慢条斯理地擦拭着一副圆框老花镜。“你要找的那本册子，昨晚刚从阁楼里理出来。”老人指了指二楼木梯旁的红漆书柜，“第三层靠左，封面是靛青色的。你祖父当年走得急，托我替他收好，说等哪天家里出了爱翻旧纸的小辈，再交到他手里。”

林屿愣了片刻，低头看了一眼借书卡背面淡淡的邮戳，日期竟停留在三十七年前的霜降。那时候这条老巷还没有地铁站，港口也还能听见远洋货轮归航时的长鸣。他轻声道了谢，沿着狭长的木楼梯一步步走上二楼。

木楼梯踩上去微微颤动，发出岁月沉淀后的低沉回响。二楼比楼下安静许多，窗外的雨丝斜斜敲打在格纹玻璃上，把远处城市的霓虹晕染成一片模糊的琥珀色。两排顶天立地的樟木书架之间，只摆着一张铺了墨绿色绒布的长桌，桌角立着一盏带绿色玻璃灯罩的银行家台灯。

林屿在红漆书柜前停下脚步。第三层摆着许多地方志与旧航海图册，最左侧果然静静立着一本没有书脊烫字的靛青色布面精装书。布面在灯光下呈现出近乎深夜海面的光泽，边角包着手工鞣制的深棕色牛皮，摸上去仍带着微凉而踏实的质感。

他把书捧到长桌前，拉开灯绳。暖黄的光柱瞬间倾泻在绒布桌面上，照亮空气里缓慢浮沉的细小尘埃。楼下隐约传来风铃再次响起的声音，紧接着又归于沉寂，仿佛整座城市都被隔绝在这片被纸墨包裹的孤岛之外。

林屿深吸了一口气，修长的手指轻轻搭上厚重的封面。他隐隐有种预感，翻开这本书的瞬间，那些关于南方海港、失落灯塔以及祖父年轻时从未对家人提起的远行往事，都将沿着一行行铅字重新浮出水面。

第二章 纸页间的星图

那本靛青色布面精装书比想象中沉一些。翻开扉页，既没有出版社印记，也没有目录编号，只夹着一枚干枯的银杏叶书签。叶脉在几十年的光阴里沉淀成半透明的琥珀色，边缘用极细的蓝黑墨水写着一行经纬度坐标，笔锋与借书卡如出一辙。

林屿轻轻拂去叶面上的细尘，第一页的文字便映入眼帘。那是一段关于南方港口灯塔的记录，字里行间描绘着潮汐的起落、船笛的回响，以及守塔人在无月之夜抄录星辰位置的习惯。纸张是早年少见的道林纸，虽已微微泛黄，却依旧挺括，字迹工整得像印刷体一般。

往后翻过几页，书页中央竟夹着两张折叠起来的硫酸纸手绘星图。林屿小心翼翼地将图纸沿着折痕摊平，只见密密麻麻的银灰色线条勾勒出冬季南天的主要星座，猎户座、大犬座与船底座的亮星旁，都用细小的楷书标注了观测日期、风向与当夜的海面能见度。

在星图右下角的空白处，还有一段写给未来读者的附注：“如果有一天你站在白沙岬的防波堤尽头，请别急着看手机里的导航。等午夜潮水退到第三块礁石下方，抬头望向正南偏东十五度，那里有一颗不会在城市灯光里现身的星。”

“每一本书都有自己的潮汐。”林屿低声念出页眉的批注。他忽然明白，真正让人停下脚步的从来不是故事的结局，而是某一行恰好照见自己心境的句子。在屏幕信息如洪水般奔涌的时代，竟然还有人愿意用整个冬天的时间，把风声、星光与等候写进一本沉默的纸书里。

他取出随身携带的笔记本，将坐标与那段关于防波堤的笔记逐字誊抄下来。笔尖划过纸面时发出沙沙的轻响，与窗外渐密的秋雨悄然合拍。这一刻，他甚至觉得三十七年前坐在灯塔窗边的祖父，正隔着悠长的时间与自己共享同一盏台灯。

第三章 长夜与微光

雨势在午夜前渐渐转小。店里的挂钟敲过十一下，茶壶里的普洱还带着温热的回甘。周伯端着两只粗陶杯走上二楼，把其中一杯轻轻放在绿绒桌边，目光落在摊开的硫酸纸星图上，脸上露出一抹意味深长的笑意。

“你祖父当年在气象站工作，后来调去海岛守了三年灯塔。”周伯在长桌对面坐下，声音温和得像老旧的木吉他，“那时候没有卫星云图，船只进港全靠灯塔和星历。他把最晴朗的那些夜晚都画进了这本册子里，说万一哪天自己老了记不清方向，翻开它就能找回年轻时的那片海。”

林屿捧着温热的茶杯，指腹感受着陶釉粗糙而真诚的纹理。他想起童年记忆里总是沉默寡言的祖父，原来在平静的晚年之前，也曾独自面对过辽阔的暗夜与翻涌的浪涛，并把所有未说出口的浪漫都妥帖藏进了文字与星图之中。

两人又聊了许久，从旧港口的石砌码头谈到如今高楼林立的滨海大道。不知不觉间，楼下老巷的路灯在湿润的地面映出修长的倒影，空气里飘来雨后特有的清冽草木香。周伯提醒他末班车快到了，并把一枚新的铜质书签递给他，嘱咐他把靛青色精装书带回去慢慢读完。

林屿在笔记本上抄下最后一段文字，郑重地合上书页。走出旧书店时，巷口的雨已经完全停了。窗外云层散开了一道缝隙，一弯清亮的月牙浮在屋檐上方，几颗明亮的秋星正在墨蓝色的夜空里静静闪烁。他把书抱在怀里，知道明天清晨醒来时，另一段阅读旅程又将从新的章节开始。`;

const SAMPLE_MD_CONTENT = `# 现代移动应用设计手记

作者：墨韵设计实验室

## 一、以阅读为中心的排版原则

优秀的阅读器应该像一块**澄澈的玻璃**，让界面退居幕后，让文字成为唯一的主角。

> 好的排版不是让人注意到字体有多特别，而是让眼睛在连续阅读两小时后依然感到轻松。

在移动端屏幕上，以下三个参数直接决定阅读舒适度：

- **字号与视距**：中文正文建议默认 \`17px - 19px\`，配合可随时微调的步进控制。
- **黄金行高**：\`1.7 - 1.9\` 倍行距能有效避免长段落跳行。
- **留白呼吸感**：两侧留出 \`20px - 26px\` 页边距，减少视线往返疲劳。

## 二、护眼色彩与明暗对比

纯白底配纯黑字在夜间或强光下容易产生眩光。因此成熟的数字阅读器通常会提供多套经过校准的纸张色板：

1. **素纸白**：低饱和暖白底色，还原轻量胶版纸质感。
2. **羊皮卷**：柔和米黄底色，适合长时间沉浸式文学阅读。
3. **竹韵绿**：自然青灰绿调，有效缓解视觉紧张。
4. **墨夜黑**：深炭灰背景搭配柔灰文字，避免 OLED 屏幕刺眼对比。

---

## 三、高效检索与知识沉淀

阅读不仅是输入，更是思考与连接的过程。通过结构化数据结构，我们可以把笔记无缝绑定到段落坐标：

\`\`\`typescript
interface ReadingAnnotation {
  chapterIndex: number;
  blockIndex: number;
  quote: string;
  note: string;
  color: 'amber' | 'sage' | 'sky' | 'rose';
}
\`\`\`

当你随时**点击段落划线**、记下灵光一闪的想法，并通过*全文搜索*回顾关键词时，一本书才真正内化为你的个人知识库。`;

const SAMPLE_EPUB_CHAPTERS = [
  {
    title: '卷一 · 岛屿来信',
    blocks: [
      { type: 'heading' as const, level: 2 as const, text: '卷一 · 岛屿来信' },
      {
        type: 'paragraph' as const,
        text: '清晨六点，海雾还没有完全退去。白色的渡轮缓慢驶离码头，在灰蓝色的海面上划出一道笔直的尾迹。',
      },
      {
        type: 'paragraph' as const,
        text: '邮差阿海背着帆布邮包站在甲板前沿，手里捏着三封寄往东岸灯塔的航空信。岛上的居民大多已经搬去城里，但每周二和周五的船班依然准时靠岸。',
      },
      {
        type: 'quote' as const,
        text: '“只要还有一封信在路上，海风就总有抵达的方向。”',
      },
      {
        type: 'paragraph' as const,
        text: '阿海把帆布包往肩上提了提，远远看见山坡上的石屋升起一缕细细的炊烟。那是守书人陈先生每天煮咖啡的时间。',
      },
    ],
  },
  {
    title: '卷二 · 阁楼里的修书人',
    blocks: [
      { type: 'heading' as const, level: 2 as const, text: '卷二 · 阁楼里的修书人' },
      {
        type: 'paragraph' as const,
        text: '陈先生的工作台正对着大海。桌上整齐排列着竹骨刀、手工宣纸、浆糊小碗和一卷卷米白色的棉线。',
      },
      {
        type: 'paragraph' as const,
        text: '被海水打湿卷边的旧书，在他手里经过压平、补纸、重新锁线，往往三天后就能重新挺括如初。他说每一道折痕都是上一位读者留下的路标。',
      },
      {
        type: 'paragraph' as const,
        text: '翻开刚修补好的航海日记，夹页里竟藏着一张半世纪前的手绘星图，纸角标注着岛屿南端礁石的准确经纬度。',
      },
    ],
  },
  {
    title: '卷三 · 潮汐归处',
    blocks: [
      { type: 'heading' as const, level: 2 as const, text: '卷三 · 潮汐归处' },
      {
        type: 'paragraph' as const,
        text: '傍晚退潮时，滩涂上露出大片圆润的鹅卵石。海鸥低低掠过水面，发出清脆的鸣叫。',
      },
      {
        type: 'paragraph' as const,
        text: '阿海把新寄来的两箱文学杂志放进阅览室。夕阳斜斜照进木窗，整间屋子都被镀上了一层温暖的橘金色。岛屿虽小，但书架上的世界却辽阔无边。',
      },
    ],
  },
];

export interface SampleSeedData {
  books: Book[];
  contents: Record<string, BookContent>;
  bookmarks: Bookmark[];
  annotations: Annotation[];
}

export function buildSampleSeedData(): SampleSeedData {
  const now = Date.now();

  // 1. TXT Sample Book
  const txtParsed = parseTxtBook(SAMPLE_TXT_CONTENT, '旧书店与星图.txt');
  const txtBookId = 'sample-txt-1';
  const txtBook: Book = {
    id: txtBookId,
    title: '旧书店与星图',
    author: txtParsed.author,
    description: '深秋雨夜的一间旧书店、一枚银杏叶书签，与跨越数十年的文字重逢。',
    format: 'txt',
    coverColor: '#2C3E50',
    coverAccent: '#E0B482',
    fileName: '旧书店与星图.txt',
    fileSize: 2840,
    addedAt: now - 3600_000 * 5,
    lastReadAt: now - 600_000,
    totalChapters: txtParsed.chapters.length,
    totalWords: txtParsed.totalWords,
    isSample: true,
  };
  const txtContent: BookContent = {
    bookId: txtBookId,
    format: 'txt',
    chapters: txtParsed.chapters,
  };

  // 2. EPUB Sample Book
  const epubBookId = 'sample-epub-1';
  const epubChapters = SAMPLE_EPUB_CHAPTERS.map((ch, idx) => {
    const plainText = ch.blocks.map((b) => b.text).join('\n');
    return {
      id: `epub-sample-ch-${idx}`,
      index: idx,
      title: ch.title,
      blocks: ch.blocks,
      plainText,
      wordCount: plainText.replace(/\s+/g, '').length,
    };
  });
  const epubBook: Book = {
    id: epubBookId,
    title: '海雾与灯塔手记',
    author: '林清远',
    description: '一部以海岛邮差与修书人为主角的精排 EPUB 短篇散文集。',
    format: 'epub',
    coverColor: '#5C3A2E',
    coverAccent: '#F0D3B8',
    fileName: '海雾与灯塔手记.epub',
    fileSize: 18420,
    addedAt: now - 3600_000 * 12,
    lastReadAt: now - 3600_000 * 3,
    totalChapters: epubChapters.length,
    totalWords: epubChapters.reduce((sum, ch) => sum + ch.wordCount, 0),
    isSample: true,
  };
  const epubContent: BookContent = {
    bookId: epubBookId,
    format: 'epub',
    chapters: epubChapters,
  };

  // 3. Markdown Sample Book
  const mdParsed = parseMarkdownBook(SAMPLE_MD_CONTENT, '现代移动应用设计手记.md');
  const mdBookId = 'sample-md-1';
  const mdBook: Book = {
    id: mdBookId,
    title: mdParsed.title,
    author: mdParsed.author,
    description: '探讨数字阅读器排版美学、护眼色板与个人知识沉淀的 Markdown 技术长文。',
    format: 'md',
    coverColor: '#2E4B3E',
    coverAccent: '#C5DEC9',
    fileName: '现代移动应用设计手记.md',
    fileSize: 2360,
    addedAt: now - 3600_000 * 24,
    lastReadAt: now - 3600_000 * 8,
    totalChapters: mdParsed.chapters.length,
    totalWords: mdParsed.totalWords,
    isSample: true,
  };
  const mdContent: BookContent = {
    bookId: mdBookId,
    format: 'md',
    chapters: mdParsed.chapters,
  };

  // 4. PDF Sample Book (Real generated PDF 1.4 binary + bilingual readable text pages)
  const pdfBookId = 'sample-pdf-1';
  const pdfBytes = buildMinimalPdfBytes('InkFlow Reader Guide', 'InkFlow Studio', [
    [
      'InkFlow Reader - PDF Edition (Page 1)',
      'Welcome to InkFlow Mobile Book Reader.',
      'This is a genuine multi-page PDF 1.4 document generated locally.',
      'You can view the original fixed-layout PDF with zoom controls,',
      'or switch to Reflow Text Mode for highlights, themes, search, and TTS.',
    ],
    [
      'Supported Formats & Features (Page 2)',
      '1. TXT: Auto UTF-8 / GBK encoding detection and smart chapter splitting.',
      '2. EPUB: Full OPF, TOC, cover image, and rich chapter extraction.',
      '3. Markdown: Structured headings, quotes, lists, and code blocks.',
      '4. PDF: Dual Original Layout & Text Reflow experience with TTS.',
    ],
    [
      'Reading Comfort & Knowledge Capture (Page 3)',
      'Tap the center of any reading screen to toggle the minimal toolbar.',
      'Tap any paragraph to highlight with 4 colors and attach study notes.',
      'Use built-in Text-to-Speech (TTS) to listen hands-free at your pace.',
    ],
  ]);

  const pdfPrebuiltPages = [
    {
      pageNumber: 1,
      text: 'InkFlow 墨韵阅读 · PDF 使用指南（第 1 页）\n欢迎体验墨韵阅读 App 的 PDF 双模阅读引擎。\n本示例内置了真实生成的多页标准 PDF 1.4 文档：你可以直接在「原版版式」下缩放浏览，也可以一键切换到「重排文本模式」，享受护眼主题、字号调节、划线笔记、全文搜索与 TTS 语音朗读。',
    },
    {
      pageNumber: 2,
      text: '多格式本地解析能力（第 2 页）\n1. TXT 纯文本：自动识别 UTF-8 / UTF-16 / GBK 编码，智能切分中英文章节目录。\n2. EPUB 电子书：完整解析 OPF 清单、封面图、目录结构与章节排版。\n3. Markdown 文档：自动依据标题生成目录，支持引用、列表与代码块高亮。\n4. PDF 文档：支持原版渲染预览与文本重排阅读双模式切换。',
    },
    {
      pageNumber: 3,
      text: '沉浸阅读与知识沉淀（第 3 页）\n阅读时轻点屏幕中央即可呼出或隐藏顶部与底部工具栏，减少干扰。\n轻点任意段落可进行四色划线高亮并撰写读书笔记，所有书签与批注均实时保存在本地。开启听书模式后支持调节语速与自动续读下一章。',
    },
  ];
  const pdfParsed = parsePdfBook(pdfBytes, '墨韵阅读PDF指南.pdf', pdfPrebuiltPages);
  const pdfBook: Book = {
    id: pdfBookId,
    title: '墨韵阅读 PDF 指南',
    author: 'InkFlow Studio',
    description: '内置真实多页 PDF 示例，支持原版缩放视图与重排听书双模式体验。',
    format: 'pdf',
    coverColor: '#6B3642',
    coverAccent: '#F3C7CE',
    fileName: '墨韵阅读PDF指南.pdf',
    fileSize: pdfBytes.length,
    addedAt: now - 3600_000 * 36,
    lastReadAt: now - 3600_000 * 20,
    totalChapters: pdfParsed.chapters.length,
    totalWords: pdfParsed.totalWords,
    isSample: true,
  };
  const pdfContent: BookContent = {
    bookId: pdfBookId,
    format: 'pdf',
    chapters: pdfParsed.chapters,
    pdfBase64: pdfParsed.pdfBase64,
    pdfPages: pdfParsed.pdfPages,
  };

  const sampleBookmarks: Bookmark[] = [
    {
      id: 'sample-bm-1',
      bookId: txtBookId,
      chapterIndex: 2,
      chapterTitle: txtParsed.chapters[2]?.title ?? '第二章 纸页间的星图',
      excerpt: '“每一本书都有自己的潮汐。”林屿低声念出页眉的批注。',
      createdAt: now - 1800_000,
    },
  ];

  const sampleAnnotations: Annotation[] = [
    {
      id: 'sample-note-1',
      bookId: txtBookId,
      chapterIndex: 1,
      chapterTitle: txtParsed.chapters[1]?.title ?? '第一章 风起青萍之末',
      blockIndex: 1,
      quote: '他从大衣内袋掏出一张泛黄的借书卡，上面用钢笔写着一行清瘦的字迹：『凡所阅读，皆为重逢』。',
      note: '很喜欢这句“凡所阅读，皆为重逢”，很有旧书店的温度。',
      color: 'amber',
      createdAt: now - 2400_000,
      updatedAt: now - 2400_000,
    },
  ];

  return {
    books: [txtBook, epubBook, mdBook, pdfBook],
    contents: {
      [txtBookId]: txtContent,
      [epubBookId]: epubContent,
      [mdBookId]: mdContent,
      [pdfBookId]: pdfContent,
    },
    bookmarks: sampleBookmarks,
    annotations: sampleAnnotations,
  };
}
