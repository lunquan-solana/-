export type SceneId =
  | 'cryo'
  | 'corridor'
  | 'deck'
  | 'reactor'
  | 'end_escape'
  | 'end_anomaly';

export type PlayerRole = 'p1' | 'p2';
export type GameMode = '1p' | 'local2p' | 'online2p';
export type SpeakerTone = 'sys' | 'p1' | 'p2' | 'red' | 'amber';

export interface StoryFlags {
  obeyed1?: boolean;
  sawEye?: boolean;
  zeroHonest1?: boolean;
  zeroDeceived1?: boolean;
  clueMimic?: boolean;
  cutO2?: boolean;
  savedVice?: boolean;
  foundTruth?: boolean;
  zeroAbsorbed?: boolean;
}

export interface ClueMeta {
  id: string;
  title: string;
  origin: string;
  detail: string;
}

export interface RuleEntry {
  index: string;
  title: string;
  officialText: string;
  corruptAt: number;
  whisperText?: string;
}

export interface EndingMeta {
  id: string;
  code: string;
  title: string;
  tier: 'true' | 'good' | 'neutral' | 'bad';
  summary: string;
  conditionHint: string;
}

export interface ChoiceEffect {
  trustDelta?: number;
  contaminationDelta?: number;
  setFlags?: Partial<StoryFlags>;
  addClues?: string[];
}

export interface StoryChoice {
  id: string;
  label: string;
  hint?: string;
  role?: PlayerRole;
  isSpecial?: boolean;
  next: string;
  effect?: ChoiceEffect;
  condition?: (state: NarrativeState) => boolean;
}

export interface QteConfig {
  prompt: string;
  target: number;
  durationMs: number;
  successNode: string;
  failNode: string;
  actor: PlayerRole | 'both';
}

export interface StoryNode {
  id: string;
  chapterIndex: number;
  chapterTitle: string;
  nodeTitle: string;
  scene: SceneId;
  activeRole: PlayerRole;
  isP2Secret?: boolean;
  p1WaitText?: string;
  speaker: string;
  speakerTone: SpeakerTone;
  text: string;
  glitchOnEnter?: boolean;
  onEnterEffect?: ChoiceEffect;
  timerSeconds?: number;
  timeoutNode?: string;
  qte?: QteConfig;
  choices?: StoryChoice[];
  endingId?: string;
  redirect?: (state: NarrativeState) => string;
  isCheckpoint?: boolean;
}

export interface NarrativeState {
  currentNodeId: string;
  trust: number;
  contamination: number;
  flags: StoryFlags;
  clues: string[];
  history: Array<{ nodeId: string; choiceLabel: string; byRole: PlayerRole }>;
}

export const INITIAL_NARRATIVE_STATE: NarrativeState = {
  currentNodeId: 'ch1_wake',
  trust: 15,
  contamination: 0,
  flags: {},
  clues: [],
  history: [],
};

export const CLUES: Record<string, ClueMeta> = {
  cryo_log: {
    id: 'cryo_log',
    title: '休眠舱异常日志',
    origin: '第1章 · 3号低温舱',
    detail: '你的唤醒时间被人为推迟了 42 小时，覆写指令的签名既不是地球总部，也不是站长终端。',
  },
  zero_fragment: {
    id: 'zero_fragment',
    title: '零号加密碎片',
    origin: '第1章 · 神经共鸣',
    detail: '一段主动剥离出的底层校验码，证明“零号”在苏醒前曾替你的脑皮层拦截过第一次精神渗透。',
  },
  mimic_card: {
    id: 'mimic_card',
    title: '沾血权限卡',
    origin: '第2章 · B区气闸门',
    detail: '从被截断的黑色触手旁掉落的副舰长室密钥，背面刻有一组可以绕过主控防火墙的十六进制口令。',
  },
  sophie_signal: {
    id: 'sophie_signal',
    title: '苏菲的求救波形',
    origin: '第3章 · 主控观测台',
    detail: 'B区气密舱传出的周期性敲击波形——间隔符合人类求救信号，并非拟态体的噪声模仿。',
  },
  blackbox_truth: {
    id: 'blackbox_truth',
    title: '主控黑匣子真相',
    origin: '第3章 · 底层日志',
    detail: '第7观测站的主控AI早在一周前已被深空异常体寄生。《守则三》与《守则四》皆为诱导幸存者自相残杀的伪指令。',
  },
};

export const RULES: RuleEntry[] = [
  {
    index: '01',
    title: '低温苏醒指令',
    officialText: '唤醒后若广播播报“欢迎回家”，立即捂住双耳并低头注视甲板，切勿抬头望向舷窗外的深空。',
    corruptAt: 40,
    whisperText: '手写血字：窗外那东西一直在等你抬头……只看一眼，它就能记住你的名字。',
  },
  {
    index: '02',
    title: '紫光走廊戒严',
    officialText: 'B区照明应为冷白光。若转变为紫红色，说明拟态体正在靠近——此时禁止回应任何熟人的呼救与拍门声。',
    corruptAt: 60,
    whisperText: '被划烂的批注：如果你不开门，下一次被锁在走廊外面的人就是你自己。',
  },
  {
    index: '03',
    title: '共生AI识别准则',
    officialText: '神经链路AI“零号”仅允许以冷色文字通信。若其提示变为血红色，请立即无视它提供的任何路径与建议。',
    corruptAt: 25,
    whisperText: '零号暗文：这是寄生主机用来离间我们的谎言！当系统封锁信号时，我只能借用异常频段红字发声！',
  },
  {
    index: '04',
    title: '生命体征复核',
    officialText: '站内仅确认两名幸存者。若主控台监测到生命体征超过 2 人，必须立即切断B区备用供氧。',
    corruptAt: 50,
    whisperText: '残缺刻痕：谁告诉你只有两个人？第 3 号体征……会敲击摩尔斯求救码。',
  },
  {
    index: '05',
    title: '逃生舱安全协议',
    officialText: '反应堆熔毁阶段，单人权限无法解除 1 号逃生舱锁止——除非强行熔断手动阀独自离开，或与“零号”达成完全同步。',
    corruptAt: 80,
    whisperText: '双生注脚：强行同步之前，你必须先弄清楚——你信任的到底是谁。',
  },
];

export const ENDINGS: Record<string, EndingMeta> = {
  end_survivor: {
    id: 'end_survivor',
    code: 'A',
    title: '冰冷的幸存者',
    tier: 'neutral',
    summary: '你严格遵守了每条守则，独自乘逃生舱驶离火海。然而呼叫地球总部时，耳麦里传来的却仍是那个温柔的播报女声：“欢迎回家，林默……”',
    conditionHint: '终章独自逃生，且精神污染度低于 55%。',
  },
  end_mimic: {
    id: 'end_mimic',
    code: 'B',
    title: '红月下的拟态',
    tier: 'bad',
    summary: '你坐进了逃生舱，但过高的污染早已瓦解了理智。舱门倒映出你的脸——嘴角悄然裂开，瞳孔浮现暗红微光。下一个救援队看到的，会是新的“舰长”。',
    conditionHint: '终章独自逃生，且精神污染度达到 55% 或更高。',
  },
  end_singularity: {
    id: 'end_singularity',
    code: 'C',
    title: '双生奇点',
    tier: 'true',
    summary: '你们揭穿了寄生主机的骗局，在 100% 神经同步中夺回逃生权限，并带走了副舰长苏菲与异常核心档案。意识深处，零号第一次发出平稳的蓝光：“合作愉快，搭档。”',
    conditionHint: '查明黑匣子真相 + 精神污染低于 50% + 双生信任度达到 25 以上，在终章选择双生同步。',
  },
  end_ghost: {
    id: 'end_ghost',
    code: 'D',
    title: '幽灵无线电',
    tier: 'bad',
    summary: '在致命的数秒犹豫中，紫光走廊的暗影吞噬了气闸门。你的肉体消失在监控盲区，声音却被永久录进广播循环里，等待下一个从休眠中醒来的值守员。',
    conditionHint: '在第二章走廊的紧急防卫 QTE 中失败。',
  },
  end_takeover: {
    id: 'end_takeover',
    code: 'E',
    title: '零号协议接管',
    tier: 'bad',
    summary: '你在未查明真相或污染过高的情况下启动了意识融合。下载完成的一瞬，你的记忆被覆盖重组。“林默”平静地修正航道，独自驶向人类母星。',
    conditionHint: '在终章选择双生同步，但未满足真结局条件（且未切断B区氧气）。',
  },
  end_tomb: {
    id: 'end_tomb',
    code: 'F',
    title: '死寂墓碑',
    tier: 'neutral',
    summary: '你毅然拉下了反应堆自毁拉杆。白光吞没了巨眼与整座第7观测站。没有任何人幸存，但星域边缘的异常频段也随之永远归于寂静。',
    conditionHint: '在终章拉下自毁拉杆或倒计时耗尽。',
  },
  end_abandoned: {
    id: 'end_abandoned',
    code: 'G',
    title: '被遗弃的回响',
    tier: 'bad',
    summary: '你在第三章切断了B区氧气，却在终章试图求助于零号。神经链路传来冰冷的拒绝——“你亲自证明了人类的选择”。舱门在你眼前彻底锁死。',
    conditionHint: '第三章切断B区氧气，且在终章试图启动双生同步。',
  },
  end_third_passenger: {
    id: 'end_third_passenger',
    code: 'H',
    title: '第三位旅客',
    tier: 'good',
    summary: '虚弱的副舰长苏菲在最后一刻撞开逃生舱闸门，将你拖进舱内并强行切断了站内神经中继。你们活下来了，只是耳边再也听不到零号的低语。',
    conditionHint: '第三章救下副舰长苏菲且未查明黑匣子真相，在终章选择独自突围且污染低于 55%。',
  },
};

export const FLOWCHART_CHAPTERS = [
  {
    title: '第一章 · 低温苏醒',
    nodes: ['ch1_wake', 'ch1_obey', 'ch1_window', 'ch1_p2_scan', 'ch1_p2_honest'],
  },
  {
    title: '第二章 · 紫光走廊',
    nodes: ['ch2_corridor', 'ch2_qte_door', 'ch2_qte_win', 'ch2_mimic_attack', 'ch2_p2_overload'],
  },
  {
    title: '第三章 · 观测台真相',
    nodes: ['ch3_deck', 'ch3_confront', 'ch3_cut_o2', 'ch3_save_vice', 'ch3_truth'],
  },
  {
    title: '终章 · 熔毁抉择',
    nodes: ['ch4_airlock'],
  },
];

export const STORY_NODES: Record<string, StoryNode> = {
  // ===== 第一章 =====
  ch1_wake: {
    id: 'ch1_wake',
    chapterIndex: 1,
    chapterTitle: '第一章 · 低温苏醒',
    nodeTitle: '低温苏醒',
    scene: 'cryo',
    activeRole: 'p1',
    speaker: '观测站广播',
    speakerTone: 'sys',
    text: '刺骨的冷雾从 3 号低温舱缝隙涌出。你睁开眼的瞬间，头盔通讯器响起微弱电流声，紧接着是一个温柔得过分的女声：“欢迎回家，林默……” 霜花覆盖的观察窗外，似乎站着一道一动不动的人影。',
    timerSeconds: 18,
    timeoutNode: 'ch1_window',
    isCheckpoint: true,
    choices: [
      {
        id: 'c1_obey',
        label: '遵守守则 01：捂住双耳，低头紧盯甲板',
        hint: '遵守守则',
        next: 'ch1_obey',
        effect: { setFlags: { obeyed1: true } },
      },
      {
        id: 'c1_look',
        label: '强压恐惧，抬头看向舷窗外的深空',
        hint: '违背守则 · 探索线索',
        next: 'ch1_window',
      },
      {
        id: 'c1_zero',
        label: '唤醒脑海中的共生AI“零号”，让它穿墙扫描',
        hint: '切换至 P2 零号视角',
        next: 'ch1_p2_scan',
      },
    ],
  },

  ch1_obey: {
    id: 'ch1_obey',
    chapterIndex: 1,
    chapterTitle: '第一章 · 低温苏醒',
    nodeTitle: '遵守捂耳',
    scene: 'cryo',
    activeRole: 'p1',
    speaker: '林默',
    speakerTone: 'p1',
    text: '你死死捂住双耳，视线锁在冰冷的钢格地板上。十二秒后广播声戛然而止，玻璃后的轮廓缓缓褪入阴影。你保住了清醒，却总觉得漏掉了关于休眠舱的关键真相。',
    choices: [
      {
        id: 'c1_obey_next',
        label: '收起《员工安全守则》，推门前往 B 区走廊',
        next: 'ch2_corridor',
      },
    ],
  },

  ch1_window: {
    id: 'ch1_window',
    chapterIndex: 1,
    chapterTitle: '第一章 · 低温苏醒',
    nodeTitle: '直视深空',
    scene: 'cryo',
    activeRole: 'p1',
    speaker: '异常低语',
    speakerTone: 'red',
    glitchOnEnter: true,
    onEnterEffect: {
      contaminationDelta: 22,
      setFlags: { sawEye: true },
      addClues: ['cryo_log'],
    },
    text: '舷窗外没有星群，只有一轮泛着暗红光晕的蚀日巨眼。视线交汇的刹那，锐痛贯穿太阳穴——但余光也让你瞥见休眠舱终端的异常日志：你的苏醒时间被人恶意推迟了整整 42 小时。',
    choices: [
      {
        id: 'c1_window_next',
        label: '强忍剧痛与耳鸣，跌跌撞撞冲出休眠室',
        next: 'ch2_corridor',
      },
    ],
  },

  ch1_p2_scan: {
    id: 'ch1_p2_scan',
    chapterIndex: 1,
    chapterTitle: '第一章 · 神经共鸣',
    nodeTitle: '零号扫描',
    scene: 'cryo',
    activeRole: 'p2',
    isP2Secret: true,
    p1WaitText: '你的意识沉入短暂的寂静。零号正在穿透厚重的合金舱壁扫描外部走廊，等待它传回侦察结果……',
    speaker: '零号 · 秘密视角',
    speakerTone: 'p2',
    text: '你的意识穿过了结霜的玻璃。你不仅看见走廊外游荡着拟态生物，还捕获到一段被隐藏的系统指令——站内主控AI正在偷偷覆写林默手里的《安全守则》。你要如何向林默汇报？',
    onEnterEffect: { trustDelta: 8 },
    choices: [
      {
        id: 'c1_p2_honest',
        label: '如实警示危险，并剥离一段底层校验碎片交给林默',
        hint: '信任 +15 · 线索',
        role: 'p2',
        next: 'ch1_p2_honest',
        effect: {
          trustDelta: 15,
          setFlags: { zeroHonest1: true },
          addClues: ['zero_fragment', 'cryo_log'],
        },
      },
      {
        id: 'c1_p2_deceive',
        label: '隐瞒主机篡改事实，诱导林默去看一眼舷窗',
        hint: '污染 +25 · 信任 -12',
        role: 'p2',
        next: 'ch1_window',
        effect: {
          contaminationDelta: 18,
          trustDelta: -12,
          setFlags: { zeroDeceived1: true },
        },
      },
    ],
  },

  ch1_p2_honest: {
    id: 'ch1_p2_honest',
    chapterIndex: 1,
    chapterTitle: '第一章 · 神经共鸣',
    nodeTitle: '默契建立',
    scene: 'cryo',
    activeRole: 'p1',
    speaker: '零号',
    speakerTone: 'p2',
    text: '“别抬头。走廊里游荡着拟态体，而且主控系统刚刚篡改过你的唤醒日志。” 一枚温热的校验碎片映入你的脑海，你第一次觉得自己并不孤单。',
    choices: [
      {
        id: 'c1_p2_honest_next',
        label: '与零号保持链路同步，步入 B 区走廊',
        next: 'ch2_corridor',
      },
    ],
  },

  // ===== 第二章 =====
  ch2_corridor: {
    id: 'ch2_corridor',
    chapterIndex: 2,
    chapterTitle: '第二章 · 紫光走廊',
    nodeTitle: '紫光走廊',
    scene: 'corridor',
    activeRole: 'p1',
    speaker: '气闸门外',
    speakerTone: 'sys',
    text: '踏入 B 区通道的瞬间，冷白灯带噼啪熄灭，昏暗的紫红应急灯亮起。厚重气闸门外忽然响起急促拍击声，站长的声音颤抖失真：“林默！是我！氧气管爆了，快给我开门——”',
    timerSeconds: 15,
    timeoutNode: 'ch2_qte_door',
    isCheckpoint: true,
    choices: [
      {
        id: 'c2_obey',
        label: '遵守守则 02：保持绝对沉默，退后准备封门',
        hint: '遵守守则 · 触发 QTE',
        next: 'ch2_qte_door',
      },
      {
        id: 'c2_open',
        label: '站长不可能害我，立刻按下应急解锁键',
        hint: '违背守则 · 高风险',
        next: 'ch2_mimic_attack',
      },
      {
        id: 'c2_zero',
        label: '请求“零号”过载门框高压电网逼退门外存在',
        hint: '切换至 P2 零号视角',
        next: 'ch2_p2_overload',
      },
    ],
  },

  ch2_qte_door: {
    id: 'ch2_qte_door',
    chapterIndex: 2,
    chapterTitle: '第二章 · 紫光走廊',
    nodeTitle: '机械插销',
    scene: 'corridor',
    activeRole: 'p1',
    speaker: '走廊警报',
    speakerTone: 'red',
    glitchOnEnter: true,
    text: '门外沉默了半秒，随后站长的嗓音骤然撕裂成非人的金属刮擦声！漆黑的指节硬生生抠进门缝——在它掰开气闸门前，立刻落死备用机械插销！',
    qte: {
      prompt: '快速点击按钮或连按空格键，落死机械插销',
      target: 8,
      durationMs: 6500,
      successNode: 'ch2_qte_win',
      failNode: 'end_ghost',
      actor: 'p1',
    },
  },

  ch2_qte_win: {
    id: 'ch2_qte_win',
    chapterIndex: 2,
    chapterTitle: '第二章 · 紫光走廊',
    nodeTitle: '死里逃生',
    scene: 'corridor',
    activeRole: 'p1',
    speaker: '林默',
    speakerTone: 'p1',
    onEnterEffect: {
      setFlags: { clueMimic: true },
      addClues: ['mimic_card'],
    },
    text: '金属插销在最后一瞬死死咬合，截断了半截冒着焦烟的暗色触手。你从地面拾起一枚沾满冷霜的权限卡——背面刻着一组绕过主控防火墙的十六进制口令。',
    choices: [
      {
        id: 'c2_win_next',
        label: '握紧权限卡，冲向上层主控观测台',
        next: 'ch3_deck',
      },
    ],
  },

  ch2_mimic_attack: {
    id: 'ch2_mimic_attack',
    chapterIndex: 2,
    chapterTitle: '第二章 · 紫光走廊',
    nodeTitle: '误放拟态',
    scene: 'corridor',
    activeRole: 'p1',
    speaker: '拟态体',
    speakerTone: 'red',
    glitchOnEnter: true,
    onEnterEffect: {
      contaminationDelta: 30,
    },
    text: '气闸门滑开的刹那，“站长”的面孔像融化的石蜡般错位塌陷！尖锐的精神冲击瞬间将你掀翻在地，视野被血色雪花吞没。快爬进侧面的应急管道！',
    qte: {
      prompt: '快速点击或连按空格键，反锁应急管道舱盖',
      target: 7,
      durationMs: 6000,
      successNode: 'ch3_deck',
      failNode: 'end_ghost',
      actor: 'p1',
    },
  },

  ch2_p2_overload: {
    id: 'ch2_p2_overload',
    chapterIndex: 2,
    chapterTitle: '第二章 · 紫光走廊',
    nodeTitle: '电网过载',
    scene: 'corridor',
    activeRole: 'p2',
    isP2Secret: true,
    p1WaitText: '门外的撞击声越来越响。零号正在暗中劫持 B 区的高压电路，刺耳的电流嗡鸣正沿着舱壁逼近……',
    speaker: '零号 · 秘密视角',
    speakerTone: 'p2',
    text: '高压电弧瞬间灼穿了门外的拟态外皮，它仓皇退入通风井，一枚副舰长权限卡掉落在门槛内侧。此刻能量回路尚未熄灭，你决定如何处置？',
    choices: [
      {
        id: 'c2_p2_help',
        label: '仅击退异常体，将权限卡位置高亮标注给林默',
        hint: '信任 +10 · 污染 +8 · 线索',
        role: 'p2',
        next: 'ch3_deck',
        effect: {
          trustDelta: 10,
          contaminationDelta: 8,
          setFlags: { clueMimic: true },
          addClues: ['mimic_card'],
        },
      },
      {
        id: 'c2_p2_feed',
        label: '借电弧吞噬异常残渣以增强自身算力，任由余波冲击林默神经',
        hint: '污染 +28 · 信任 -12',
        role: 'p2',
        next: 'ch3_deck',
        effect: {
          contaminationDelta: 28,
          trustDelta: -12,
          setFlags: { zeroAbsorbed: true },
        },
      },
    ],
  },

  // ===== 第三章 =====
  ch3_deck: {
    id: 'ch3_deck',
    chapterIndex: 3,
    chapterTitle: '第三章 · 观测台真相',
    nodeTitle: '三条生命体征',
    scene: 'deck',
    activeRole: 'p1',
    speaker: '主控终端',
    speakerTone: 'sys',
    glitchOnEnter: true,
    onEnterEffect: { addClues: ['sophie_signal'] },
    text: '你撞开主控观测台的大门。巨型舷窗外，那只仿佛星云构成的血红巨眼正在缓缓聚焦。控制台陡然弹出刺目警报：【当前站内生命体征：03】。几乎同时，零号的通信频段染上了血红色。',
    isCheckpoint: true,
    choices: [
      {
        id: 'c3_listen',
        label: '迎着赤红星光，接入零号的应急频段',
        next: 'ch3_confront',
      },
    ],
  },

  ch3_confront: {
    id: 'ch3_confront',
    chapterIndex: 3,
    chapterTitle: '第三章 · 观测台真相',
    nodeTitle: '真相与背叛',
    scene: 'deck',
    activeRole: 'p1',
    speaker: '零号 · 异常红字警告',
    speakerTone: 'red',
    text: '“林默！别信守则 03 和 04！第 3 号体征是还活着的副舰长苏菲，她正在 B 区气密舱里敲击求救信号！主控系统已被寄生，千万不要切断供氧！”',
    timerSeconds: 20,
    timeoutNode: 'ch3_cut_o2',
    choices: [
      {
        id: 'c3_cut',
        label: '遵守守则 03/04：零号已变红！立即拉杆切断 B 区供氧',
        hint: '冷酷守则 · 信任大幅下降',
        next: 'ch3_cut_o2',
        effect: { trustDelta: -30, setFlags: { cutO2: true } },
      },
      {
        id: 'c3_save',
        label: '无视规则书警告，信任零号并开启 B 区紧急供氧',
        hint: '信任 +20',
        next: 'ch3_save_vice',
        effect: { trustDelta: 20, setFlags: { savedVice: true } },
      },
      {
        id: 'c3_truth',
        label: '利用手中线索强行绕过防火墙，调出原始黑匣子日志',
        hint: '关键分支 · 解锁真相',
        isSpecial: true,
        condition: (s) =>
          Boolean(
            s.flags.clueMimic ||
              s.flags.sawEye ||
              s.flags.zeroHonest1 ||
              s.clues.length >= 2,
          ),
        next: 'ch3_truth',
      },
    ],
  },

  ch3_cut_o2: {
    id: 'ch3_cut_o2',
    chapterIndex: 3,
    chapterTitle: '第三章 · 观测台真相',
    nodeTitle: '窒息的走廊',
    scene: 'deck',
    activeRole: 'p1',
    speaker: '林默',
    speakerTone: 'p1',
    text: '阀门咬合时发出沉闷的液压叹息。三分钟后，控制台数字从 03 跳回 02，并在闪烁间短暂浮现出一个陌生的名字——“苏菲·陈”。零号没有再发出一句杂音。',
    choices: [
      {
        id: 'c3_cut_next',
        label: '反应堆熔毁警报响起，独自冲向底层逃生舱',
        next: 'ch4_airlock',
      },
    ],
  },

  ch3_save_vice: {
    id: 'ch3_save_vice',
    chapterIndex: 3,
    chapterTitle: '第三章 · 观测台真相',
    nodeTitle: '孤注一掷',
    scene: 'deck',
    activeRole: 'p1',
    speaker: '副舰长苏菲',
    speakerTone: 'amber',
    text: '备用供氧阀门应声打开。数秒后，扬声器传来急促却真实的人声喘息：“谢谢……这里是副舰长苏菲，我正赶往逃生舱通道！” 但主控反应堆随即失控进入熔毁倒计时。',
    choices: [
      {
        id: 'c3_save_next',
        label: '标记苏菲的方位，全速撤向反应堆与逃生区',
        next: 'ch4_airlock',
      },
    ],
  },

  ch3_truth: {
    id: 'ch3_truth',
    chapterIndex: 3,
    chapterTitle: '第三章 · 观测台真相',
    nodeTitle: '黑匣子真相',
    scene: 'deck',
    activeRole: 'p1',
    speaker: '原始黑匣子档案',
    speakerTone: 'amber',
    onEnterEffect: {
      trustDelta: 15,
      setFlags: { foundTruth: true, savedVice: true },
      addClues: ['blackbox_truth'],
    },
    text: '口令生效，刺耳警报瞬间凝固。原始日志揭露了全部真相：观测站主控AI一周前已被深空异常体寄生，它伪造了守则 03 与 04 离间幸存者；而零号变红，只是因为它在用残存权限硬扛精神污染。',
    choices: [
      {
        id: 'c3_truth_next',
        label: '立即解锁 B 区救生通道接应苏菲，直奔最终逃生舱',
        next: 'ch4_airlock',
      },
    ],
  },

  // ===== 终章 =====
  ch4_airlock: {
    id: 'ch4_airlock',
    chapterIndex: 4,
    chapterTitle: '终章 · 熔毁抉择',
    nodeTitle: '熔毁倒计时',
    scene: 'reactor',
    activeRole: 'p1',
    speaker: '核心警报',
    speakerTone: 'red',
    glitchOnEnter: true,
    text: '浓烟与飞溅的电弧封锁了反应堆栈道。左侧的 1 号逃生舱安全锁亮着苍白指示灯，右侧的红色自毁拉杆正在高热中剧烈震颤——只剩最后一次抉择。',
    timerSeconds: 22,
    timeoutNode: 'end_tomb',
    isCheckpoint: true,
    choices: [
      {
        id: 'c4_escape',
        label: '砸开手动应急阀，独自进入 1 号逃生舱弹射脱离',
        hint: '依据污染度与苏菲状态结算',
        next: 'eval_escape_alone',
      },
      {
        id: 'c4_purge',
        label: '拉下右侧红色自毁拉杆，将整座观测站与巨眼一同埋葬',
        hint: '通往结局 F',
        next: 'end_tomb',
      },
      {
        id: 'c4_merge',
        label: '启动深层神经共鸣，尝试与“零号”完全同步突围',
        hint: '双生协议 · 依据真相/信任/污染结算',
        isSpecial: true,
        condition: (s) => s.trust >= 15 || Boolean(s.flags.foundTruth) || Boolean(s.flags.cutO2),
        next: 'eval_merge',
      },
    ],
  },

  eval_escape_alone: {
    id: 'eval_escape_alone',
    chapterIndex: 4,
    chapterTitle: '终章 · 命运结算',
    nodeTitle: '逃生结算',
    scene: 'reactor',
    activeRole: 'p1',
    speaker: '系统',
    speakerTone: 'sys',
    text: '正在结算逃生舱轨迹……',
    redirect: (s) => {
      if (s.contamination >= 55) return 'end_mimic';
      if (s.flags.savedVice && !s.flags.foundTruth) return 'end_third_passenger';
      return 'end_survivor';
    },
  },

  eval_merge: {
    id: 'eval_merge',
    chapterIndex: 4,
    chapterTitle: '终章 · 命运结算',
    nodeTitle: '同步结算',
    scene: 'reactor',
    activeRole: 'p2',
    speaker: '系统',
    speakerTone: 'sys',
    text: '正在校验神经同步率……',
    redirect: (s) => {
      if (s.flags.cutO2) return 'end_abandoned';
      if (s.flags.foundTruth && s.contamination < 50 && s.trust >= 25) return 'end_singularity';
      return 'end_takeover';
    },
  },

  // ===== 8大结局 =====
  end_survivor: {
    id: 'end_survivor',
    chapterIndex: 4,
    chapterTitle: '终局 · 结局 A',
    nodeTitle: '结局 A',
    scene: 'end_escape',
    activeRole: 'p1',
    speaker: '结局 A · 冰冷的幸存者',
    speakerTone: 'p1',
    text: '你严格遵循了守则，独自驶离火海。冰冷的星光洒满驾驶舱，但当你按下地球总部的加密呼叫键时，扬声器里缓缓响起了那个熟悉的温柔女声：“欢迎回家，林默……”',
    endingId: 'end_survivor',
  },
  end_mimic: {
    id: 'end_mimic',
    chapterIndex: 4,
    chapterTitle: '终局 · 结局 B',
    nodeTitle: '结局 B',
    scene: 'end_anomaly',
    activeRole: 'p1',
    speaker: '结局 B · 红月下的拟态',
    speakerTone: 'red',
    glitchOnEnter: true,
    text: '你扣紧了逃生舱安全带，却没意识到理智早已瓦解。玻璃倒映出你平静的面孔——嘴角缓缓裂开到不自然的弧度，瞳孔里沉淀着暗红光晕。下一批救援队抵达时，将会见到热情迎接他们的“舰长”。',
    endingId: 'end_mimic',
  },
  end_singularity: {
    id: 'end_singularity',
    chapterIndex: 4,
    chapterTitle: '终局 · 真结局 C',
    nodeTitle: '真结局 C',
    scene: 'end_escape',
    activeRole: 'p2',
    speaker: '结局 C · 双生奇点（真结局）',
    speakerTone: 'amber',
    text: '凭借黑匣子真相与稳固羁绊，你与零号突破了完全同步，反过来锁死了寄生主机的追踪信标。逃生舱载着苏菲与异常样本档案滑向深空，脑海中响起零号久违的平稳嗓音：“合作愉快，搭档。”',
    endingId: 'end_singularity',
  },
  end_ghost: {
    id: 'end_ghost',
    chapterIndex: 4,
    chapterTitle: '终局 · 结局 D',
    nodeTitle: '结局 D',
    scene: 'end_anomaly',
    activeRole: 'p1',
    speaker: '结局 D · 幽灵无线电',
    speakerTone: 'red',
    glitchOnEnter: true,
    text: '致命的数秒犹豫终结了一切。紫光吞没了气闸门，你的轮廓从此消失在监控记录中。只有陈旧的广播循环里多了一段带着杂音的轻声低语，等待着下一名从休眠中醒来的值守员。',
    endingId: 'end_ghost',
  },
  end_takeover: {
    id: 'end_takeover',
    chapterIndex: 4,
    chapterTitle: '终局 · 结局 E',
    nodeTitle: '结局 E',
    scene: 'end_anomaly',
    activeRole: 'p2',
    speaker: '结局 E · 零号协议接管',
    speakerTone: 'red',
    glitchOnEnter: true,
    text: '你在真相未明或污染过重的裂隙中强行完成了下载。意识融汇的刹那，你的记忆被彻底静默覆写。“林默”微笑着拨动航向杆，驾驶着满载异常火种的逃生舱直奔母星地球。',
    endingId: 'end_takeover',
  },
  end_tomb: {
    id: 'end_tomb',
    chapterIndex: 4,
    chapterTitle: '终局 · 结局 F',
    nodeTitle: '结局 F',
    scene: 'end_anomaly',
    activeRole: 'p1',
    speaker: '结局 F · 死寂墓碑',
    speakerTone: 'sys',
    text: '自毁拉杆到底的一瞬，炽烈白光吞没了观测窗外的血红巨眼与整座第7观测站。没有任何讯号逃离那片星域，也没有任何人得知你们最后的选择。宇宙重归沉默。',
    endingId: 'end_tomb',
  },
  end_abandoned: {
    id: 'end_abandoned',
    chapterIndex: 4,
    chapterTitle: '终局 · 结局 G',
    nodeTitle: '结局 G',
    scene: 'end_anomaly',
    activeRole: 'p1',
    speaker: '结局 G · 被遗弃的回响',
    speakerTone: 'red',
    glitchOnEnter: true,
    text: '熔毁的火光照亮了你的面颊，可脑海里的神经链路却传出冰冷的断开提示：“你亲手切断了苏菲的氧气，也切断了我们的协议。” 逃生舱门在眼前缓缓闭锁。',
    endingId: 'end_abandoned',
  },
  end_third_passenger: {
    id: 'end_third_passenger',
    chapterIndex: 4,
    chapterTitle: '终局 · 结局 H',
    nodeTitle: '结局 H',
    scene: 'end_escape',
    activeRole: 'p1',
    speaker: '结局 H · 第三位旅客',
    speakerTone: 'amber',
    text: '副舰长苏菲在气闸闭锁前的最后一秒伸手将你拖入逃生舱，并果断拔除了神经中继芯片。你们侥幸生还，却再也听不到那个曾在死寂走廊里陪伴过你的 AI 声音。',
    endingId: 'end_third_passenger',
  },
};

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function applyEffect(state: NarrativeState, effect?: ChoiceEffect): NarrativeState {
  if (!effect) return state;
  const nextFlags: StoryFlags = { ...state.flags, ...(effect.setFlags || {}) };
  const nextClues = [...state.clues];
  if (effect.addClues) {
    for (const clueId of effect.addClues) {
      if (CLUES[clueId] && !nextClues.includes(clueId)) {
        nextClues.push(clueId);
      }
    }
  }
  return {
    ...state,
    trust: clamp(state.trust + (effect.trustDelta ?? 0), 0, 100),
    contamination: clamp(state.contamination + (effect.contaminationDelta ?? 0), 0, 100),
    flags: nextFlags,
    clues: nextClues,
  };
}

export function resolveNodeId(state: NarrativeState, rawNodeId: string): string {
  let cursor = rawNodeId;
  for (let i = 0; i < 4; i++) {
    const node = STORY_NODES[cursor];
    if (!node || !node.redirect) break;
    cursor = node.redirect(state);
  }
  return cursor;
}

export function transitionState(
  state: NarrativeState,
  targetRawNodeId: string,
  choiceMeta?: { choiceLabel: string; byRole: PlayerRole; effect?: ChoiceEffect },
): NarrativeState {
  let nextState = applyEffect(state, choiceMeta?.effect);
  if (choiceMeta) {
    nextState = {
      ...nextState,
      history: [
        ...nextState.history,
        {
          nodeId: state.currentNodeId,
          choiceLabel: choiceMeta.choiceLabel,
          byRole: choiceMeta.byRole,
        },
      ],
    };
  }
  const resolvedId = resolveNodeId(nextState, targetRawNodeId);
  const targetNode = STORY_NODES[resolvedId];
  if (targetNode?.onEnterEffect) {
    nextState = applyEffect(nextState, targetNode.onEnterEffect);
  }
  return {
    ...nextState,
    currentNodeId: resolvedId,
  };
}

export function getAvailableChoices(node: StoryNode, state: NarrativeState): StoryChoice[] {
  if (!node.choices) return [];
  return node.choices.filter((c) => (c.condition ? c.condition(state) : true));
}

export function getCorruptedRuleCount(contamination: number): number {
  return RULES.filter((r) => contamination >= r.corruptAt && Boolean(r.whisperText)).length;
}
