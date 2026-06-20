let THREE = null;

try {
  THREE = await import("./three.module.js");
} catch (error) {
  console.warn("Three.js 载入失败，改用 Canvas 备援球体。", error);
}

if (!THREE) {
  initCanvasFallback();
}

if (THREE) {

const canvas = document.querySelector("#modelCanvas");
const stage = document.querySelector(".stage");
const functionPanel = document.querySelector("#functionPanel");
const functionName = document.querySelector("#functionName");
const functionAxis = document.querySelector("#functionAxis");
const functionDescription = document.querySelector("#functionDescription");
const functionDetails = document.querySelector("#functionDetails");
const functionDirection = document.querySelector("#functionDirection");
const functionQuadrant = document.querySelector("#functionQuadrant");
const personalityPanel = document.querySelector("#personalityPanel");
const conceptPanel = document.querySelector("#conceptPanel");
const perspectivePanel = document.querySelector("#perspectivePanel");
const theoryGrid = document.querySelector("#theoryGrid");
const typeGrid = document.querySelector("#typeGrid");
const typePathText = document.querySelector("#typePathText");
const functionQuickNav = document.querySelector("#functionQuickNav");
const perspectiveSvg = document.querySelector('#perspectiveSvg');
const perspectiveText = document.querySelector('#perspectiveText');
// move perspective elements into fixed overlay so visualization floats above UI
const perspectiveOverlay = document.querySelector('#perspectiveOverlay');
if (perspectiveOverlay && perspectiveSvg && perspectiveText) {
  perspectiveOverlay.appendChild(perspectiveSvg);
  perspectiveOverlay.appendChild(perspectiveText);
}
const defaultFunctionOrder = ["Ne", "Ni", "Se", "Si", "Te", "Ti", "Fe", "Fi"];
const stackWeights = [
  { intensity: 1, opacity: 1, scale: 1.18, pulse: 1, renderOrder: 40 },
  { intensity: 0.62, opacity: 0.58, scale: 0.72, pulse: 0.82, renderOrder: 30 },
  { intensity: 0.34, opacity: 0.36, scale: 0.56, pulse: 1.25, renderOrder: 20 },
  { intensity: 0.2, opacity: 0.26, scale: 0.58, pulse: 1.55, renderOrder: 10 },
];

function playButtonFeedback(button, mode = "press") {
  if (!button || button.disabled) return;
  const className = mode === "retract" ? "is-ui-retract" : "is-ui-press";
  button.classList.remove("is-ui-press", "is-ui-retract");
  void button.offsetWidth;
  button.classList.add(className);
  window.setTimeout(() => button.classList.remove(className), mode === "retract" ? 520 : 620);
}

function spawnButtonEcho(button, mode = "press") {
  const rect = button.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const style = window.getComputedStyle(button);
  const echo = document.createElement("div");
  echo.className = `ui-button-echo ${mode === "retract" ? "is-retract" : "is-press"}`;
  echo.textContent = button.textContent.trim();
  echo.style.left = `${rect.left}px`;
  echo.style.top = `${rect.top}px`;
  echo.style.width = `${rect.width}px`;
  echo.style.height = `${rect.height}px`;
  echo.style.borderRadius = style.borderRadius;
  echo.style.borderColor = style.borderColor;
  echo.style.color = style.color;
  echo.style.background = style.background;
  echo.style.font = style.font;
  echo.style.letterSpacing = style.letterSpacing;
  document.body.appendChild(echo);
  window.setTimeout(() => echo.remove(), mode === "retract" ? 560 : 620);
}

document.addEventListener(
  "click",
  (event) => {
    const button = event.target?.closest?.("button");
    if (!button) return;
    const mode = button.classList.contains("is-active") ? "retract" : "press";
    playButtonFeedback(button, mode);
    spawnButtonEcho(button, mode);
  },
  true,
);

function releaseActiveButtons(selector, exceptButton = null) {
  document.querySelectorAll(selector).forEach((button) => {
    if (button === exceptButton || !button.classList.contains("is-active")) return;
    playButtonFeedback(button, "retract");
    spawnButtonEcho(button, "retract");
  });
}

const sphereMap = {
  T: "T 是球体表面的竖线：站在观测物外围认知事物，会拉开距离、寻找解释、标记与判定。Te 是整根竖线，Ti 是竖线上的小分段。",
  F: "F 是球体表面的横线：站在观测物位置与它合一，用熟悉感、关系与情感流快速完成认知。Fe 是整根横线，Fi 是横线小分段。",
  S: "S 是球体表面的心理过程：T/F 的不同坐标配比在表面形成可感受到的面元、点与局域片段。Se 偏向直接捕捉表面当下片段，Si 偏向把表面片段聚合成更稳定的经验刻度。",
  N: "N 是感受背后的指向、原因或本質。Ni 更像向核心聚焦，从表面现象回到内在中心；Ne 则更像沿表面移动，从局域趋势跳到周围事物，而不是完美指向核心。",
  ORTHO:
    "S/N、T/F 的互斥性可以用几何正交來理解：S 像表面面元与局域感受，N 像面元背后的法向/指向；T/F 则像表面上的縱横坐标轴。它們分属不同方向的心理操作。",
  IE:
    "I/E 是流动方向，也会改变注意力落点。P 型较容易把注意力放在观测物本身，所以能看见外界或脑中浮现物；J 型较容易从观测物撤回本体反应，所以看到的是观测物带来的自身感觉、模板或总结。J 型的“不看观测物”指注意力不把它当成孤立物件拆开看；观测物更像触发器，触发关系、规则、经验或身体反应。",
  NE:
    "Ne 不宜簡单畫成从表面直指核心的法向矢量。它更像捕捉 S 的局域趋势后，在表面上跳躍与搜寻周围事物：先看到局部性質，再发散连接，不一定回到 Ni 的中心点。",
  PROCESS:
    "T 和 F 是两種判斷位置：T 在观测物外围标定「这是什么」，F 与观测物合一并快速理解。S/N 是观察位置：S 近距离连接观测物内部或局部，N 从外围或背后抓整体、方向与路线。",
};

const typePaths = {
  INTJ: "Ni 远距离观测自身本体反应，用 Te 把模糊反应标记成逻辑线；Fi 是内在价值感的暗流，Se 是容易把推演误当现实的补偿位。",
  ENTJ: "Te 先在外界建立可执行标记与整线，Ni 再把线收成趋势路径；Se 对齐现场，Fi 是较深的自我欲望与情感缺口。",
  INTP: "Ti 竖线小分段主导，用 Ne 在表面跳接；感情横线难以用 T 连成，Si 细节也容易成为卡点。",
  ENTP: "Ne 球体表面主导，用 Ti 小分段找路径；Fe 是情绪卡点，Si 是想补上的稳定细节。",
  ESTJ: "Te 先标定外界规则与任务线，Si 用既有经验刻度对齐细节；Ne 是容易跳出的可能性雜讯，Fi 是较弱的内在感受。",
  ISTJ: "Si 先回到本体内的稳定经验刻度，Te 再把它输出成步驟与规则；Fi 是个人感受点，Ne 是不稳定的大视角可能。",
  ISFJ: "Si 先把观测物收成身体记憶与经验刻度，Fe 再输出成照顾与关系秩序；Ti 是想标清楚的卡点，Ne 是外围可能性。",
  ESFJ: "Fe 先读取场面关系与情感流，Si 再把它落到熟悉经验与照顾细节；Ne 会带來不確定想像，Ti 是较弱的外围解释。",
  INFP: "Fi 主导贴合观测物带來的感受能量，Ne 让类似场景与联想浮现；相较 ISFP 不会再近距离拆出 C，而更像 A 触发 B 后完成理解。",
  ENFP: "Ne 先在外界表面跳出多条可能，Fi 再与其中一段价值/感受合一；Te 是想补的外围标记，Si 是较弱的稳定经验。",
  INFJ: "Ni 先远距离收束自身本体反应与整体意義，Fe 再把它输出成关系方向；Ti 是想标定的理性点，Se 是较弱的近距离现实。",
  ENFJ: "Fe 主导把外界认识直接涌入体感并更新狀态，用 Ni 把抽象体感整合成可回应的方向；Se 带來现场刺激与行动速度，Ti 是想补上的清晰标定。",
  ISTP: "Ti 先站在观测物外围切出可解释的小段，Se 再近距离拿现实点验证；Ni 是难停住的远路线，Fe 是较弱的关系流。",
  ESTP: "Se 先贴着外界现象与身体现场看，Ti 再在现实点外围切出可用标记；Fe 是场面情绪点，Ni 是较弱的长路线。",
  ISFP: "Fi 站在观测物位置快速认知，Se 近距离贴着观测物内部看；Ni 是抓不住中间路线的盲区，Te 是想补上的外围标记。",
  ESFP: "Se 先近距离看外界现象与当下刺激，Fi 再把其中的感受/狀态合一；Te 是想补的外围标记，Ni 是较弱的长路线与稳定方向。",
};

const typeStacks = {
  ENFP: ["Ne", "Fi", "Te", "Si"],
  ENTP: ["Ne", "Ti", "Fe", "Si"],
  INFJ: ["Ni", "Fe", "Ti", "Se"],
  INTJ: ["Ni", "Te", "Fi", "Se"],
  ESFP: ["Se", "Fi", "Te", "Ni"],
  ESTP: ["Se", "Ti", "Fe", "Ni"],
  ISFJ: ["Si", "Fe", "Ti", "Ne"],
  ISTJ: ["Si", "Te", "Fi", "Ne"],
  ENFJ: ["Fe", "Ni", "Se", "Ti"],
  ESFJ: ["Fe", "Si", "Ne", "Ti"],
  INFP: ["Fi", "Ne", "Si", "Te"],
  ISFP: ["Fi", "Se", "Ni", "Te"],
  ENTJ: ["Te", "Ni", "Se", "Fi"],
  ESTJ: ["Te", "Si", "Ne", "Fi"],
  INTP: ["Ti", "Ne", "Si", "Fe"],
  ISTP: ["Ti", "Se", "Ni", "Fe"],
};

const oppositeFunction = {
  Ne: "Ni",
  Ni: "Ne",
  Se: "Si",
  Si: "Se",
  Te: "Ti",
  Ti: "Te",
  Fe: "Fi",
  Fi: "Fe",
};

const getShadowStack = (type) => (typeStacks[type] ?? []).map((key) => oppositeFunction[key]).filter(Boolean);

const getTypeTone = (type) => {
  if (["ENTJ", "ENTP", "INTJ", "INTP"].includes(type)) return "T";
  if (["ENFJ", "ENFP", "INFP", "INFJ"].includes(type)) return "F";
  if (["ESTP", "ESFP", "ISFP", "ISTP"].includes(type)) return "S";
  return "N";
};

const conceptNotes = [
  { section: "MBTI 四字母解释" },
  ["E 外向偏好 / I 内向偏好", "E/I 表示心理能量与注意力的流动方向。E 偏向外界、人群、场面、事件与可见互动；I 偏向本体反应、内在整理、个人节奏与内部参照。\n\n这里的 E/I 属于 MBTI 字母层，不等同于八维功能里的外倾功能或内倾功能。例：INTJ 是 I 型，但它的第二功能 Te 仍然是外倾思考功能。"],
  ["S 感觉偏好 / N 直觉偏好", "S/N 表示收集资讯时偏重的材料。S 偏向具体经验、现场细节、身体感、当下刺激与可确认事实；N 偏向可能性、趋势、模式、意义、关系与尚未成形的方向。\n\nMBTI 的 N 是「直觉偏好」这个字母；荣格八维里的 Ni/Ne 是更具体的直觉功能位置：Ni 是内倾直觉功能，Ne 是外倾直觉功能。"],
  ["T 思考偏好 / F 情感偏好", "T/F 表示判断时偏重的准则。T 偏向结构、原则、逻辑、效率、任务与可说明的判断；F 偏向价值、关系、感受、界线、协调与人际影响。\n\nMBTI 的 T/F 是判断偏好；八维里的 Te/Ti/Fe/Fi 才是具体功能：Te 外倾思考功能、Ti 内倾思考功能、Fe 外倾情感功能、Fi 内倾情感功能。"],
  ["J 判断偏好 / P 感知偏好", "J/P 表示外显生活方式与注意力收束方式。J 偏向先定向、先整理、先闭合；P 偏向保留观察、等待材料、持续接收变化。\n\nJ/P 不直接等于某一个功能。它影响人格主序的外显方式，也影响注意力更容易停在观测物上，或撤回本体反应里整理。"],

  { section: "荣格八维功能" },
  ["本体三层", "人格注意力图里的「本体」是一个有远近的内部空间。\n\n外缘：像站在本体边上看自己的反应，适合表示 Ni 这类远距离收束、趋势感、背景板式观看。\n\n外缘—处理层之间：属于观察后的初步整理区。注意力已经从单纯旁观转向加工，但还没有完全进入判断或经验框架；常见于 Ni 开始形成方向、Ti 准备切分、Si 准备对照经验的过渡状态。\n\n处理层：资讯被切分、标记、比对、理解的位置，Ti/Fi 的判断点与 Si 的经验加工常落在这里。\n\n处理层—核心之间：属于半稳定的内化区。这里的内容已经开始靠近个人经验、价值、身体感或长期记忆；Fi 的深层评价、Si 的熟悉感、Ni 的核心意象常会经过这一段。\n\n核心：更靠近身体感、稳定记忆、深层自我或本体反应。Fi 的价值贴合、Si 的熟悉刻度、Ni 收束出的核心感都可能靠近这里。\n\n功能点落在本体框内时，它的位置受这些层次约束；Se/Ne 这类外界或表面路线不放入本体核心。"],
  ["Te 外倾思考功能 / Ti 内倾思考功能", `${sphereMap.T}\n\nTe 外倾思考功能：对应球体表面的整根竖线，强调外部秩序、目标、步骤、执行方向与结果落地。\n\nTi 内倾思考功能：对应竖线上的小分段，强调内部定义、逻辑切片、概念标记与局部自洽。`],
  ["Fe 外倾情感功能 / Fi 内倾情感功能", `${sphereMap.F}\n\nFe 外倾情感功能：对应球体表面的整根横线，强调场面关系、集体情绪、互动秩序与外部协调。\n\nFi 内倾情感功能：对应横线上的小分段，强调个人价值、真实感受、深层界线与单点贴合。`],
  ["Se 外倾感觉功能 / Si 内倾感觉功能", `${sphereMap.S}\n\nSe 外倾感觉功能：对应外界表面、现场刺激、当下片段与区域散点。以 ISFP 的认知路线來看，观测物 A 被 Fi 理解成 B 后，Se 会站在 B 本身近距离看内部，於是 B 又变化出 C。\n\nSi 内倾感觉功能：对应经验刻度、熟悉细节、身体记忆与稳定参照。它把散点收束成较能重复、比较、照顾或执行的条框。`],
  ["Ne 外倾直觉功能 / Ni 内倾直觉功能", `${sphereMap.N}\n\nNe 外倾直觉功能：对应球体表面发散，强调可能性、分支、外界联络与多路径扫描。\n\nNi 内倾直觉功能：对应中心、本体外缘与核心收束，强调趋势、整体意象、方向感与未成形的结论。Ni 对 ISFP 则像抓不住 B 的停留路线，因为 B 一出现就继续变化。`],
  ["念頭世界", "外界观测物进入大脑后，对 P 型來说仍然像可看的观测物，所以 P 型能看见脑中浮现物，并把它当成下一个观测物处理。对 J 型來说，脑中浮现物也会被拉成外界位置，注意力仍回到「我看见它后，本体有什么反应」。\n\n这是为什么同样说「脑中出现畫面」，不同人格看的不是同一件事：有的人在看畫面本身，有的人在看畫面造成的本体反应。"],
  ["盲区", "盲区并非完全沒有某个功能；重点是注意力路线不会自然走到那里。以 ISFP 为例，Fi/Se 会让 A 很快变 B，再由 B 变 C；它很难停在 B 的外围做 T 式标记，也很难停住 B 去形成稳定 Ni 路线。\n\n所以 ISFP 容易把「脑中突然出现新现象」当成想通了。更精准地说，它是看到了新现象，尚未完成外围标定或自我整合。"],
  ["阴影功能", "阴影功能是主序四功能的反向内外倾形式。它较不稳定、较暗、较容易在压力、防卫、误判或补偿时出现。\n\n显示规则为：第一功能的阴影是同一功能轴的反向态度，第二、第三、第四功能同理。例如 ENTJ 的主序是 Te → Ni → Se → Fi，对应阴影为 Ti → Ne → Si → Fe。\n\n在人格路径中，阴影顺序以较低明度显示，表示它属于潜在结构：可以被触发，也可能影响判断，但通常不如主序清晰、稳定、可自主调度。"],
  ["球体符號", "球体是用來把注意力位置视觉化：Te 是整根竖线，Ti 是竖线小分段；Fe 是整根横线，Fi 是横线小分段；Se 是区域散点，Si 是分段上的点；Ne 是球体表面发散，Ni 是中心或本体反应的收束。\n\n这些符號用来观察人格此刻的位置：外围标记、观测物合一、近距离看内部，或在本体反应里收束。"],
  ["人格顺序", "每个人格都可理解为主导功能与辅助功能在球体上的连线方式。第一功能决定主要认知位置；第二功能决定材料怎么进來或怎么被观察；第三、第四功能则常是较弱、较容易卡住、或被拿來补偿的位置。\n\n主序显示稳定的功能路径；阴影序列显示反向态度的潜在路径。球体、线、点与视角位置用来呈现认知落点、观察距离、功能强弱与阴影明暗。"],
];

const functions = [
  {
    key: "Ni",
    name: "Ni 内倾直觉",
    axis: "收束未來图像，寻找底层趋势",
    direction: "内倾",
    quadrant: "直觉",
    color: 0x8fd3ff,
    rotation: [0, 0, 0],
    description:
      "Ni 像一条从外界资讯穿入核心的经线，把分散事件压縮成单一洞察。它关心方向、结局、命运感与看不见的结構。",
  },
  {
    key: "Ne",
    name: "Ne 外倾直觉",
    axis: "向外发散可能性，连接新路径",
    direction: "外倾",
    quadrant: "直觉",
    color: 0xb8e8ff,
    rotation: [0, Math.PI / 4, 0],
    description:
      "Ne 像球面上不斷分叉的轨道，从一个点跳到另一个点。它擅长联想、创意、变体、机会感与多重可能。",
  },
  {
    key: "Si",
    name: "Si 内倾感觉",
    axis: "回收经验细节，建立稳定参照",
    direction: "内倾",
    quadrant: "感觉",
    color: 0xc49a22,
    rotation: [0, Math.PI / 2, 0],
    description:
      "Si 保存已知经验与身体记憶，像球内稳定的刻度。它让人比较现在与过去，重视熟悉、秩序、可靠与细节一致。",
  },
  {
    key: "Se",
    name: "Se 外倾感觉",
    axis: "捕捉当下刺激，直接进入现场",
    direction: "外倾",
    quadrant: "感觉",
    color: 0xffd54a,
    rotation: [0, (Math.PI * 3) / 4, 0],
    description:
      "Se 是贴近球面最外层的即时感知，重视可见、可碰、可行动的现实。它推动反应力、临场感、速度与感官存在。",
  },
  {
    key: "Ti",
    name: "Ti 内倾思考",
    axis: "拆解概念逻辑，追求内部自洽",
    direction: "内倾",
    quadrant: "思考",
    color: 0x7a4edb,
    rotation: [Math.PI / 2, 0, 0],
    description:
      "Ti 像穿过核心的分析轴，会把概念拆到能自洽为止。它关心定義、分类、因果、精准与逻辑是否干淨。",
  },
  {
    key: "Te",
    name: "Te 外倾思考",
    axis: "組織资源流程，追求外部有效",
    direction: "外倾",
    quadrant: "思考",
    color: 0xb78cff,
    rotation: [Math.PI / 2, Math.PI / 4, 0],
    description:
      "Te 把想法转成可衡量的成果，像球体外部的工程线。它关心效率、目标、规则、权责、流程与现实回饋。",
  },
  {
    key: "Fi",
    name: "Fi 内倾情感",
    axis: "辨认内在价值，守住真实偏好",
    direction: "内倾",
    quadrant: "情感",
    color: 0x2f9f5b,
    rotation: [Math.PI / 2, Math.PI / 2, 0],
    description:
      "Fi 是价值与真诚感的内部座标，会问：这是不是我真正认同的？它处理喜惡、界线、意義、尊嚴与个人信念。",
  },
  {
    key: "Fe",
    name: "Fe 外倾情感",
    axis: "读取群体气氛，维持关系流动",
    direction: "外倾",
    quadrant: "情感",
    color: 0x70d98b,
    rotation: [Math.PI / 2, (Math.PI * 3) / 4, 0],
    description:
      "Fe 像连接众人的情绪网格，感知场域里的气氛与期待。它关心共鳴、照顾、表達、社交节奏与关系协调。",
  },
];

const modelLayers = [
  {
    key: "Te",
    name: "Te 外倾思考",
    axis: "外界之外：把外界规则转成可执行策略",
    direction: "外倾",
    quadrant: "思考 / 判斷",
    color: 0xb78cff,
    description:
      "Te 是球体表面整根竖线的趋势。它把一整条执行方向拉起來，让能量沿着竖线稳定运作、推进、落地。",
    details: [
      ["位置", "球体表面的整根竖线"],
      ["焦点", "这条方向怎么连成可执行的趋势、流程、规则与结果"],
      ["图解", "亮紫色整根竖线：一整条做事方向"],
      ["模型定位", "Te 对应球体表面的整根竖线，呈现外部执行方向、趋势联络与可操作秩序"],
      ["心理学对应", "Jung/MBTI 里 Te 偏向外部标准、客观秩序、效率与可操作结果"],
    ],
  },
  {
    key: "Ti",
    name: "Ti 内倾思考",
    axis: "我在世界之外：用标记、结構、定義理解事物",
    direction: "内倾",
    quadrant: "思考 / 判斷",
    color: 0x7a4edb,
    description:
      "Ti 是竖线上的小分段。它一段一段地切开、标记、檢查局部逻辑，想把某个理想通、想透、闭合。",
    details: [
      ["位置", "竖线上的局部分段"],
      ["焦点", "这一段的定義、因果、结構、漏洞是否自洽"],
      ["图解", "深紫色分段：在原本竖线上标出一段段逻辑切片"],
      ["模型定位", "Ti 对应竖线上的小分段，呈现局部切分、概念标记与内部逻辑闭合"],
      ["心理学对应", "Jung/MBTI 里 Ti 偏向内部逻辑、概念精確、自洽与分类"],
    ],
  },
  {
    key: "Fe",
    name: "Fe 外倾情感",
    axis: "关系在我之外：读取外界情绪、气氛、社会回饋",
    direction: "外倾",
    quadrant: "情感 / 判斷",
    color: 0x70d98b,
    description:
      "Fe 是球体表面整根横线的趋势。它在乎整体情感场、关系流动与外部回饋，像把同一条横线上的人、气氛、互动连成一个方向。",
    details: [
      ["位置", "球体表面的整根横线"],
      ["焦点", "这条关系线上的整体情感、气氛、社会回饋怎么流动"],
      ["图解", "亮綠色整根横线：整个场域的情感趋势"],
      ["模型定位", "Fe 对应球体表面的整根横线，呈现场域情感、关系流动与整体气氛趋势"],
      ["心理学对应", "Jung/MBTI 里 Fe 偏向外部情境、集体价值、关系协调与情感调节"],
    ],
  },
  {
    key: "Fi",
    name: "Fi 内倾情感",
    axis: "价值在我之内：辨认真实感受、立场与界线",
    direction: "内倾",
    quadrant: "情感 / 判斷",
    color: 0x2f9f5b,
    description:
      "Fi 是横线上的小分段。它扎进某一段关系、某一段价值与感受里，把那一段分辨得很深。",
    details: [
      ["位置", "横线上的局部分段"],
      ["焦点", "这一段感受、价值、界线、喜惡到底扎在哪里"],
      ["图解", "深綠色分段：在原本横线上标出某段个人价值与深层感受"],
      ["模型定位", "Fi 对应横线上的局部分段，呈现个人价值、深层感受与界线位置"],
      ["心理学对应", "Jung/MBTI 里 Fi 偏向主观价值、个人界线、深层评价与内在忠诚"],
    ],
  },
  {
    key: "Ni",
    name: "Ni 内倾直觉",
    axis: "世界在我心里：外界资讯压縮成内部整体意象",
    direction: "内倾",
    quadrant: "直觉 / 观察",
    color: 0x8fd3ff,
    description:
      "Ni 是中心点与核心收束。它以一个内在核心为起点，从全貌里找真相、找趋势、找未來稳定的中心。",
    details: [
      ["位置", "球体中心点"],
      ["焦点", "这些全貌背后的核心、真相、趋势或未來走向是什么"],
      ["球体狀态", "中心核心点亮起：外界表面资讯被压縮成内在核心与趋势"],
      ["模型定位", "Ni 对应中心点与本体外缘的收束路线，呈现全貌压縮、核心寻找与趋势预感"],
      ["心理学对应", "Jung/MBTI 里 Ni 偏向主体内部意象、收束模式与未來輪廓"],
    ],
  },
  {
    key: "Ne",
    name: "Ne 外倾直觉",
    axis: "世界在我眼前展开：从外界变化生成可能性",
    direction: "外倾",
    quadrant: "直觉 / 观察",
    color: 0xb8e8ff,
    description:
      "Ne 是整个球体表面与外表联络。它把万物、可能性、路径连成一个表面，所以快、跳、能看到很多连法，但也容易照顾不到细节。",
    details: [
      ["位置", "球体表面 / 外表"],
      ["焦点", "这个片段能连到哪些周围事物、可能性、分支与大视角"],
      ["球体狀态", "球体表面场亮起：注意力沿外部客体与表面格线搜寻连法"],
      ["模型定位", "Ne 对应球体表面与外部联络，呈现可能性扩散、多路径扫描与快速连结"],
      ["心理学对应", "Jung/MBTI 里 Ne 偏向外部客体中的可能、发散联想与多路径扫描"],
    ],
  },
  {
    key: "Si",
    name: "Si 内倾感觉",
    axis: "世界曾经这样发生过：用既有经验对齐当下",
    direction: "内倾",
    quadrant: "感觉 / 观察",
    color: 0xc49a22,
    description:
      "Si 是把表面散点聚集到小分段里的细节感。它把部分经验点收束成较稳的条条框框、步驟、刻度与熟悉参照。",
    details: [
      ["位置", "表面分段上的点，不是整片区域的散点"],
      ["焦点", "这些点能不能被收进稳定细节、流程、规则或熟悉参照里"],
      ["图解", "沿一小段线聚集的黃点：比 Se 更集中、更慢、更稳"],
      ["模型定位", "Si 对应一部分散点收束到细节刻度，形成条框、流程与稳定经验参照"],
      ["输出", "確认细节、稳定步驟、对照过去经验，而不一定直接外放行动"],
    ],
  },
  {
    key: "Se",
    name: "Se 外倾感觉",
    axis: "世界正在发生：注意力黏在当下外界刺激",
    direction: "外倾",
    quadrant: "感觉 / 观察",
    color: 0xffd54a,
    description:
      "Se 是球体表面某个区域里分散閃现的点。它像照片式捕捉当下现实：先看见一片区域大概怎么回事，但不一定立刻钻到深层细节与稳定框架。",
    details: [
      ["位置", "球体表面一个区域内的分散閃点"],
      ["焦点", "现场这一片正在发生什么？形狀、动作、位置、刺激和节奏是什么"],
      ["图解", "一片快速閃现的黃点：比 Si 更分散、更快、更照片式"],
      ["模型定位", "Se 对应区域表面的闪点，呈现照片式捕捉、现场刺激与当下片段"],
      ["输出", "即时捕捉、临场反应、吸收现实刺激，而不一定细分成稳定条框"],
    ],
  },
];

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
camera.position.set(0, 0.6, 7.2);

const root = new THREE.Group();
scene.add(root);

const raycaster = new THREE.Raycaster();
raycaster.params.Line.threshold = 0.16;
const pointer = new THREE.Vector2();
const clickable = [];
const neuralLines = [];
const referenceLines = [];
const surfacePoints = [];
const neuralSignals = [];
let hoveredLine = null;
let selectedKey = null;
let selectedType = null;
let selectedTypeFunctionKey = null;
let cameraTargetZ = 7.0;
const clock = new THREE.Clock();
const labels = [];

const typeFocus = {
  INTJ: { key: "Ni", rotation: [0.12, -0.58, 0], z: 6.1 },
  ENTJ: { key: "Te", rotation: [0.04, 0.52, 0], z: 5.9 },
  INTP: { key: "Ti", rotation: [0.2, -0.34, 0], z: 6.0 },
  ENTP: { key: "Ne", rotation: [-0.08, -0.72, 0], z: 6.2 },
  ESTJ: { key: "Te", rotation: [0.18, 0.76, 0], z: 6.0 },
  ISTJ: { key: "Si", rotation: [0.16, -0.2, 0], z: 6.2 },
  ISFJ: { key: "Si", rotation: [0.22, 0.18, 0], z: 6.2 },
  ESFJ: { key: "Fe", rotation: [0.04, 0.86, 0], z: 6.0 },
  INFP: { key: "Fi", rotation: [0.08, -0.1, 0], z: 5.9 },
  ENFP: { key: "Ne", rotation: [-0.1, -0.86, 0], z: 6.0 },
  INFJ: { key: "Ni", rotation: [0.02, -0.48, 0], z: 5.9 },
  ENFJ: { key: "Fe", rotation: [0.12, 0.72, 0], z: 6.0 },
  ISTP: { key: "Ti", rotation: [0.26, -0.28, 0], z: 6.1 },
  ESTP: { key: "Se", rotation: [-0.12, 0.42, 0], z: 6.1 },
  ISFP: { key: "Fi", rotation: [0.16, -0.06, 0], z: 6.0 },
  ESFP: { key: "Se", rotation: [-0.08, 0.58, 0], z: 6.1 },
};

scene.add(new THREE.AmbientLight(0xffffff, 1.45));

const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
keyLight.position.set(3, 5, 4);
scene.add(keyLight);

const backLight = new THREE.PointLight(0xffffff, 4.5, 12);
backLight.position.set(-3.5, -2, -2);
scene.add(backLight);

const sphereRadius = 2.18;
drawReferenceSphere();

const core = new THREE.Mesh(
  new THREE.SphereGeometry(0.056, 24, 12),
  new THREE.MeshBasicMaterial({
    color: 0xf4f1e8,
    transparent: true,
    opacity: 0.92,
  }),
);
root.add(core);

const signalGeometry = new THREE.SphereGeometry(0.018, 10, 8);
const signalMaterial = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.72,
});
const signalMesh = new THREE.InstancedMesh(signalGeometry, signalMaterial, 96);
signalMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(signalMesh);

const ringMaterial = new THREE.LineBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.12,
});

drawThinkingAndFeelingStructure();
drawPerceptionAnchors();
labels.forEach((label) => {
  label.visible = false;
  label.material.opacity = 0;
  label.children.forEach((child) => {
    if (child.material) child.material.opacity = 0;
  });
});
surfacePoints.forEach((point) => {
  point.visible = false;
});

let isDragging = false;
let dragMoved = false;
let lastX = 0;
let lastY = 0;
let velocityX = 0;
let velocityY = 0;
const activePointers = new Map();
let pinchStartDistance = 0;
let pinchStartZ = camera.position.z;

canvas.addEventListener("pointerdown", (event) => {
  activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  isDragging = true;
  dragMoved = false;
  lastX = event.clientX;
  lastY = event.clientY;
  if (activePointers.size === 2) {
    pinchStartDistance = getPointerDistance();
    pinchStartZ = camera.position.z;
  }
  cameraTargetZ = camera.position.z;
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  if (activePointers.has(event.pointerId)) {
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }
  if (activePointers.size >= 2) {
    const distance = getPointerDistance();
    if (pinchStartDistance > 0) {
      const scale = pinchStartDistance / distance;
      camera.position.z = THREE.MathUtils.clamp(pinchStartZ * scale, 4.2, 9.6);
      cameraTargetZ = camera.position.z;
      dragMoved = true;
    }
    return;
  }
  if (!isDragging) return;
  const dx = event.clientX - lastX;
  const dy = event.clientY - lastY;
  if (Math.abs(dx) + Math.abs(dy) > 4) dragMoved = true;
  root.rotation.y += dx * 0.006;
  root.rotation.x += dy * 0.006;
  root.rotation.x = THREE.MathUtils.clamp(root.rotation.x, -1.3, 1.3);
  velocityX = dx * 0.0009;
  velocityY = dy * 0.0009;
  lastX = event.clientX;
  lastY = event.clientY;
});

canvas.addEventListener("pointermove", (event) => {
  if (isDragging || activePointers.size > 0) return;
  updateHover(event);
});

canvas.addEventListener("pointerleave", () => {
  setHoveredLine(null);
});

canvas.addEventListener("pointerup", (event) => {
  isDragging = false;
  activePointers.delete(event.pointerId);
  canvas.releasePointerCapture(event.pointerId);
  if (!dragMoved) selectFromPointer(event);
});

canvas.addEventListener("pointercancel", (event) => {
  activePointers.delete(event.pointerId);
  isDragging = activePointers.size > 0;
});

canvas.addEventListener(
  "wheel",
  (event) => {
    event.preventDefault();
    camera.position.z = THREE.MathUtils.clamp(camera.position.z + event.deltaY * 0.004, 4.2, 9.6);
    cameraTargetZ = camera.position.z;
  },
  { passive: false },
);

window.addEventListener("resize", resize);
document.querySelectorAll("[data-side-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    setSidePanel(button.dataset.sideTab);
  });
});

conceptNotes.forEach((entry) => {
  if (entry.section) {
    const section = document.createElement("h3");
    section.className = "theory-section-title";
    section.textContent = entry.section;
    theoryGrid.appendChild(section);
    return;
  }
  const [title, text] = entry;
  const note = document.createElement("article");
  note.className = "theory-note";
  note.innerHTML = `<h4>${title}</h4><p>${text}</p>`;
  theoryGrid.appendChild(note);
});

function setSidePanel(tab) {
  const showConcept = tab === "concept";
  if (personalityPanel) personalityPanel.hidden = showConcept;
  if (conceptPanel) conceptPanel.hidden = !showConcept;
  releaseActiveButtons("[data-side-tab]", document.querySelector(`[data-side-tab="${tab}"]`));
  document.querySelectorAll("[data-side-tab]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.sideTab === tab);
  });
}

function bounceReveal(element) {
  if (!element) return;
  element.classList.add("is-pre-reveal");
  window.setTimeout(() => {
    element.classList.remove("is-pre-reveal");
    element.classList.remove("is-revealing");
    void element.offsetWidth;
  element.classList.add("is-revealing");
  }, 40);
}

function flowHide(element, afterHide) {
  if (!element || element.hidden) {
    afterHide?.();
    return;
  }
  element.classList.remove("is-pre-reveal", "is-revealing");
  element.classList.add("is-hiding");
  window.setTimeout(() => {
    element.classList.remove("is-hiding");
    afterHide?.();
  }, 620);
}

function clearTypeResult({ animated = false } = {}) {
  const clearText = () => {
    typePathText.classList.remove("is-result");
    typePathText.textContent = "";
  };
  const clearPerspective = () => {
    if (perspectivePanel) perspectivePanel.hidden = true;
    if (perspectiveSvg) perspectiveSvg.innerHTML = "";
    if (perspectiveText) perspectiveText.textContent = "";
  };

  if (animated) {
    if (typePathText.classList.contains("is-result")) flowHide(typePathText, clearText);
    else clearText();
    if (perspectivePanel && !perspectivePanel.hidden) flowHide(perspectivePanel, clearPerspective);
    else clearPerspective();
    return;
  }

  clearText();
  clearPerspective();
}

function scrollPerspectiveIntoView() {
  if (!perspectivePanel || window.matchMedia("(min-width: 981px)").matches) return;
  window.setTimeout(() => {
    perspectivePanel.scrollIntoView({
      behavior: "smooth",
      block: "center",
      inline: "nearest",
    });
  }, 360);
}

Object.entries(typePaths).forEach(([type, text]) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = type;
  button.dataset.tone = getTypeTone(type);
  button.addEventListener("click", () => {
    if (selectedType === type) {
      resetSelection({ animated: true });
      return;
    }
    setActiveButton(button, ".type-grid button");
    const stack = typeStacks[type].join(" → ");
    const shadowStack = getShadowStack(type).join(" → ");
    typePathText.innerHTML = `<strong>${type}：${stack}</strong><em>阴影：${shadowStack}</em><span>${text}</span>`;
    typePathText.classList.add("is-result");
    bounceReveal(typePathText);
    setSidePanel("personality");
    focusType(type);
    renderPerspective(type);
    if (perspectivePanel) {
      perspectivePanel.hidden = false;
      bounceReveal(perspectivePanel);
      scrollPerspectiveIntoView();
    }
  });
  typeGrid.appendChild(button);
});

function renderFunctionQuickNav(order, weighted = false) {
  functionQuickNav.innerHTML = "";
  order.forEach((key, index) => {
  const item = modelLayers.find((layer) => layer.key === key);
  if (!item) return;
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.functionKey = key;
  button.textContent = key;
  if (weighted) {
    button.dataset.rank = String(index + 1);
  }
  button.style.setProperty("--function-color", `#${item.color.toString(16).padStart(6, "0")}`);
  button.addEventListener("click", () => {
    handleFunctionPick(item);
  });
  functionQuickNav.appendChild(button);
  });
}

renderFunctionQuickNav(defaultFunctionOrder);

resize();
animate();

function resize() {
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  camera.aspect = width / height;
  camera.position.z = width < 560 ? 9.25 : width < 900 ? 7.7 : 7.0;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

function setActiveButton(activeButton, selector) {
  releaseActiveButtons(selector, activeButton);
  document.querySelectorAll(selector).forEach((button) => {
    button.classList.toggle("is-active", button === activeButton);
  });
}

function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();
  if (!isDragging) {
    root.rotation.y += velocityX;
    root.rotation.x += velocityY;
    velocityX *= 0.92;
    velocityY *= 0.92;
  }
  camera.position.z += (cameraTargetZ - camera.position.z) * 0.035;
  updateNeuralLines(elapsed);
  updateSurfacePoints(elapsed);
  updateSignals(elapsed);
  renderer.render(scene, camera);
}

function selectFromPointer(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(clickable, true)[0];
  if (!hit) return;
  const target = resolveInteractiveTarget(hit.object);
  if (!target?.userData?.key) return;
  handleFunctionPick(target.userData);
}

function handleFunctionPick(item) {
  if (!item?.key) return;
  if (selectedType && (typeStacks[selectedType] ?? []).includes(item.key)) {
    if (selectedTypeFunctionKey === item.key) {
      selectedTypeFunctionKey = null;
      focusType(selectedType);
      renderPerspective(selectedType);
      return;
    }
    selectedTypeFunctionKey = item.key;
    if (setActiveFunction(item, { preserveType: true })) triggerFunctionSignals(item.key);
    return;
  }
  if (setActiveFunction(item)) triggerFunctionSignals(item.key);
}

function updateHover(event) {
  return;
}

function resolveInteractiveTarget(object) {
  let current = object;
  while (current && !current.userData?.key) current = current.parent;
  return current;
}

function getPrimaryLineForKey(key) {
  return neuralLines.find((line) => line.userData.key === key) ?? null;
}

function triggerFunctionSignals(key) {
  neuralLines.forEach((line) => {
    line.userData.targetIntensity = line.userData.key === key ? 0.78 : 0;
  });
}

function setHoveredLine(line) {
  if (hoveredLine === line) return;
  if (hoveredLine && hoveredLine !== line) {
    hoveredLine.userData.targetIntensity = selectedKey && hoveredLine.userData.key === selectedKey ? 0.85 : 0;
  }
  hoveredLine = line;
  labels.forEach((label) => {
    const active = selectedKey && label.userData.key === selectedKey;
    label.material.opacity = active ? 1 : 0.06;
    label.material.color.setHex(active ? label.userData.color : 0xffffff);
    label.children.forEach((child) => {
      if (!child.material) return;
      child.material.opacity = label.material.opacity;
      const lit = active || label.userData.key === line?.userData?.key;
      if (child.material.color) child.material.color.setHex(lit ? label.userData.color : 0xffffff);
    });
  });
  if (!line) return;
  line.userData.targetIntensity = selectedKey ? line.userData.targetIntensity : 0.22;
  labels.forEach((label) => {
    if (label.userData.key === line.userData.key) {
      label.material.opacity = 0.9;
      label.material.color.setHex(label.userData.color);
      label.children.forEach((child) => {
        if (!child.material) return;
        child.material.opacity = child.type === "Sprite" ? 0.95 : 1;
        if (child.material.color) child.material.color.setHex(label.userData.color);
      });
    }
  });
}

function getPointerDistance() {
  const points = [...activePointers.values()];
  if (points.length < 2) return 0;
  return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
}

function setActiveFunction(item, options = {}) {
  if (!item?.key) return;
  if (!options.transient && !options.preserveType && selectedKey === item.key) {
    resetSelection();
    return false;
  }
  if (!options.transient) {
    selectedKey = item.key;
    if (!options.preserveType) {
      selectedType = null;
      document.querySelectorAll(".type-grid button").forEach((button) => {
        button.classList.remove("is-active");
      });
      selectedTypeFunctionKey = null;
      clearTypeResult();
      renderFunctionQuickNav(defaultFunctionOrder);
    }
  }
  if (!options.transient) setSidePanel("personality");
  if (functionPanel) functionPanel.hidden = false;
  typeText(functionName, item.name);
  typeText(functionAxis, item.axis);
  typeText(functionDescription, item.description);
  functionDirection.textContent = item.direction;
  functionQuadrant.textContent = item.quadrant;
  functionDetails.innerHTML = (item.details ?? [])
    .map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`)
    .join("");

  referenceLines.forEach((line) => setLineDim(line, 0.05));
  applyIntuitionState(new Set([item.key]));
  clickable.forEach((object) => {
    const isActive = object.userData.key === item.key;
    if (object.userData.targetIntensity !== undefined && !options.transient) {
      object.userData.targetIntensity = isActive ? 1 : 0;
    }
    if (object.material?.uniforms?.uColor) {
      object.material.uniforms.uColor.value.setHex(isActive ? object.userData.color : 0xffffff);
    }
    if (object.userData.glowMaterial?.uniforms?.uColor) {
      object.userData.glowMaterial.uniforms.uColor.value.setHex(object.userData.color);
    }
    if (object.material?.uniforms?.uDim) object.material.uniforms.uDim.value = selectedKey && !isActive ? 0.05 : 1;
    if (object.type === "Sprite") object.scale.setScalar(isActive ? 1.08 : 1);
  });
  labels.forEach((label) => {
    const isActive = label.userData.key === item.key;
    label.visible = isActive;
    label.material.color.setHex(isActive ? label.userData.color : 0xffffff);
    label.material.opacity = isActive ? 1 : 0;
    label.children.forEach((child) => {
      if (!child.material) return;
      child.material.opacity = isActive ? (child.type === "Sprite" ? 1 : 0.96) : 0;
      if (child.material.color) child.material.color.setHex(isActive ? label.userData.color : 0xffffff);
    });
  });
  surfacePoints.forEach((point) => {
    point.visible = point.userData.key === item.key;
    point.userData.dim = point.visible ? 1 : 0;
    point.userData.rankScale = point.visible ? 1.18 : 1;
    point.userData.rankPulse = 1;
    point.renderOrder = point.visible ? 40 : 0;
    point.material.depthTest = !point.visible;
  });
  document.querySelectorAll(".function-quick-nav button").forEach((button) => {
    functionQuickNav.classList.add("has-selection");
    if (button.dataset.functionKey !== item.key && button.classList.contains("is-active")) {
      playButtonFeedback(button, "retract");
      spawnButtonEcho(button, "retract");
    }
    button.classList.toggle("is-active", button.dataset.functionKey === item.key);
  });
  return true;
}

function resetSelection(options = {}) {
  selectedKey = null;
  selectedType = null;
  selectedTypeFunctionKey = null;
  if (functionPanel) {
    if (options.animated && !functionPanel.hidden) flowHide(functionPanel, () => { functionPanel.hidden = true; });
    else functionPanel.hidden = true;
  }
  functionName.textContent = "";
  functionAxis.textContent = "";
  functionDescription.textContent = "";
  functionDirection.textContent = "未选取";
  functionQuadrant.textContent = "未选取";
  functionDetails.innerHTML = "";
  clearTypeResult({ animated: options.animated });
  referenceLines.forEach((line) => setLineDim(line, 1));
  applyIntuitionState(new Set());
  neuralLines.forEach((line) => {
    line.userData.targetIntensity = 0;
    setLineDim(line, 1);
    if (line.material?.uniforms?.uColor) line.material.uniforms.uColor.value.setHex(0xffffff);
  });
  labels.forEach((label) => {
    label.visible = false;
    label.material.opacity = 0;
    label.children.forEach((child) => {
      if (child.material) child.material.opacity = 0;
    });
  });
  surfacePoints.forEach((point) => {
    point.visible = false;
    point.userData.dim = 0;
    point.userData.rankScale = 1;
    point.userData.rankPulse = 1;
    point.renderOrder = 0;
    point.material.depthTest = true;
  });
  functionQuickNav.classList.remove("has-selection");
  releaseActiveButtons(".function-quick-nav button, .type-grid button");
  renderFunctionQuickNav(defaultFunctionOrder);
  document.querySelectorAll(".function-quick-nav button, .type-grid button").forEach((button) => {
    button.classList.remove("is-active");
  });
}

function typeText(element, text) {
  element.style.opacity = "0";
  window.setTimeout(() => {
    element.textContent = text;
    element.style.opacity = "1";
  }, 90);
}

function focusType(type) {
  const focus = typeFocus[type];
  if (!focus) return;
  selectedType = type;
  selectedTypeFunctionKey = null;
  renderFunctionQuickNav(typeStacks[type] ?? defaultFunctionOrder, true);
  const layer = modelLayers.find((item) => item.key === focus.key);
  if (layer) setActiveFunction(layer, { preserveType: true });
  cameraTargetZ = focus.z;
  const relatedKeys = new Set(typeStacks[type] ?? []);
  const rankByKey = new Map((typeStacks[type] ?? []).map((key, index) => [key, stackWeights[index] ?? stackWeights.at(-1)]));
  referenceLines.forEach((line) => setLineDim(line, 0.05));
  applyIntuitionState(relatedKeys);
  neuralLines.forEach((line) => {
    const isRelated = relatedKeys.has(line.userData.key);
    const weight = rankByKey.get(line.userData.key);
    line.userData.targetIntensity = isRelated ? weight.intensity : 0;
    if (line.material?.uniforms?.uColor) {
      line.material.uniforms.uColor.value.setHex(isRelated ? line.userData.color : 0xffffff);
    }
    setLineDim(line, isRelated ? weight.opacity : 0.05);
  });
  functionQuickNav.classList.add("has-selection");
  document.querySelectorAll(".function-quick-nav button").forEach((button) => {
    if (!relatedKeys.has(button.dataset.functionKey) && button.classList.contains("is-active")) {
      playButtonFeedback(button, "retract");
      spawnButtonEcho(button, "retract");
    }
    button.classList.toggle("is-active", relatedKeys.has(button.dataset.functionKey));
  });
  labels.forEach((label) => {
    const isRelated = relatedKeys.has(label.userData.key);
    const weight = rankByKey.get(label.userData.key);
    label.visible = isRelated;
    const opacity = isRelated ? weight.opacity : 0;
    label.scale.setScalar(isRelated ? weight.scale : 1);
    label.renderOrder = isRelated ? weight.renderOrder : 0;
    label.children.forEach((child) => {
      child.renderOrder = isRelated ? weight.renderOrder : 0;
    });
    label.material.color.setHex(isRelated ? label.userData.color : 0xffffff);
    label.material.opacity = opacity;
    label.children.forEach((child) => {
      if (!child.material) return;
      child.material.opacity = child.type === "Sprite" ? opacity : opacity;
      if (child.material.color) child.material.color.setHex(isRelated ? label.userData.color : 0xffffff);
    });
  });
  surfacePoints.forEach((point) => {
    const weight = rankByKey.get(point.userData.key);
    point.visible = Boolean(weight);
    point.userData.dim = weight ? weight.opacity : 0;
    point.userData.rankScale = weight ? weight.scale : 1;
    point.userData.rankPulse = weight ? weight.pulse : 1;
    point.renderOrder = weight ? weight.renderOrder : 0;
    point.material.depthTest = !weight || weight.renderOrder < 40;
  });
}

function setLineDim(line, dim) {
  if (line.material?.uniforms?.uDim) line.material.uniforms.uDim.value = dim;
  if (line.userData.glowMaterial?.uniforms?.uDim) {
    line.userData.glowMaterial.uniforms.uDim.value = dim;
  }
}

function renderPerspective(type) {
  if (!perspectiveSvg || !type) return;
  const svgNS = "http://www.w3.org/2000/svg";
  const stack = typeStacks[type] ?? [];
  const model = getPerspectiveModel(type);
  perspectiveSvg.innerHTML = "";
  perspectiveSvg.setAttribute("viewBox", "0 0 380 170");

  const add = (tag, attrs = {}, text = "") => {
    const node = document.createElementNS(svgNS, tag);
    Object.entries(attrs).forEach(([name, value]) => node.setAttribute(name, String(value)));
    if (text) node.textContent = text;
    perspectiveSvg.appendChild(node);
    return node;
  };
  const colorOf = (key) => `#${(modelLayers.find((layer) => layer.key === key)?.color ?? 0xf4f1e8).toString(16).padStart(6, "0")}`;
  const text = (x, y, value, attrs = {}) =>
    add("text", {
      x,
      y,
      fill: attrs.fill ?? "#f4f1e8",
      "font-size": attrs.size ?? 10,
      "font-weight": attrs.weight ?? 700,
      "text-anchor": attrs.anchor ?? "middle",
      opacity: attrs.opacity ?? 1,
    }, value);
  const line = (x1, y1, x2, y2, attrs = {}) =>
    add("line", {
      x1,
      y1,
      x2,
      y2,
      stroke: attrs.stroke ?? "#f4f1e8",
      "stroke-width": attrs.width ?? 2,
      "stroke-opacity": attrs.opacity ?? 0.82,
      "stroke-linecap": "round",
      "marker-end": attrs.arrow ? "url(#perspectiveArrow)" : "",
      "stroke-dasharray": attrs.dash ?? "",
    });
  const circle = (cx, cy, r, attrs = {}) =>
    add("circle", {
      cx,
      cy,
      r,
      fill: attrs.fill ?? "#111",
      stroke: attrs.stroke ?? "#f4f1e8",
      "stroke-width": attrs.width ?? 2,
      opacity: attrs.opacity ?? 1,
    });
  const rect = (x, y, width, height, attrs = {}) =>
    add("rect", {
      x,
      y,
      width,
      height,
      rx: attrs.rx ?? 8,
      fill: attrs.fill ?? "rgba(244,241,232,0.08)",
      stroke: attrs.stroke ?? "#3a3a3a",
      "stroke-width": attrs.width ?? 1,
      opacity: attrs.opacity ?? 1,
    });
  const drawSelfDepthGuide = () => {
    rect(42, 76, 112, 64, { fill: "rgba(244,241,232,0.025)", stroke: "rgba(244,241,232,0.24)" });
    [
      { x: 52, y: 84, w: 92, h: 48, label: "外缘", lx: 132, ly: 92, opacity: 0.34 },
      { x: 65, y: 92, w: 66, h: 32, label: "处理层", lx: 116, ly: 103, opacity: 0.28 },
      { x: 80, y: 100, w: 36, h: 16, label: "核心", lx: 98, ly: 113, opacity: 0.22 },
    ].forEach((layer) => {
      add("rect", {
        x: layer.x,
        y: layer.y,
        width: layer.w,
        height: layer.h,
        rx: 7,
        fill: "transparent",
        stroke: "rgba(244,241,232,0.34)",
        "stroke-width": 1,
        "stroke-opacity": layer.opacity,
        "stroke-dasharray": "3 5",
      });
      text(layer.lx, layer.ly, layer.label, { fill: "#aaa79d", size: 7, opacity: 0.68 });
    });
    text(98, 156, "本体：外缘 → 核心", { fill: "#aaa79d", size: 8, opacity: 0.85 });
  };

  add("defs").innerHTML = `
    <marker id="perspectiveArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M0,0 L8,4 L0,8 Z" fill="#f4f1e8" opacity="0.86"></path>
    </marker>
  `;
  rect(0, 0, 380, 170, { fill: "transparent", stroke: "rgba(244,241,232,0.08)", rx: 10 });
  text(190, 14, `${type} 视角`, { size: 11, opacity: 0.95 });
  rect(148, 24, 84, 27, { fill: "rgba(244,241,232,0.14)", stroke: "rgba(244,241,232,0.42)", opacity: model.objectOpacity });
  text(190, 41, "观测物", { size: 10, opacity: model.objectOpacity });
  drawSelfDepthGuide();

  if (model.variant === "intj") {
    line(190, 51, 70, 88, { arrow: true, dash: "4 5", opacity: 0.48 });
    circle(70, 92, 13, { fill: colorOf(stack[0]), stroke: "#f4f1e8", opacity: 0.95 });
    circle(100, 108, 17, { fill: colorOf(stack[0]), stroke: colorOf(stack[0]), width: 2, opacity: 0.18 });
    circle(100, 108, 7, { fill: colorOf(stack[0]), stroke: "#f4f1e8", width: 1, opacity: 0.54 });
    text(70, 96, "Ni", { fill: "#111", size: 10 });
    text(76, 78, "Ni 外缘看核心", { anchor: "start", fill: colorOf(stack[0]), size: 8 });
    text(68, 132, "模糊本体反应", { anchor: "start", fill: "#aaa79d", size: 9 });
    rect(142, 90, 52, 22, { fill: "rgba(244,241,232,0.05)", stroke: colorOf(stack[1]), opacity: 0.86 });
    text(168, 105, "Te 标记", { fill: colorOf(stack[1]), size: 9 });
    line(84, 94, 141, 100, { arrow: true, stroke: colorOf(stack[1]), width: 2 });
    add("path", {
      d: "M194 100 C222 88,244 84,270 92 C292 99,306 115,324 126",
      fill: "none",
      stroke: colorOf(stack[1]),
      "stroke-width": 2,
      "stroke-opacity": 0.78,
      "stroke-linecap": "round",
      "marker-end": "url(#perspectiveArrow)",
    });
    text(250, 82, "逻辑推演", { fill: colorOf(stack[1]), size: 9 });
    circle(326, 128, 8, { fill: colorOf(stack[3]), stroke: "#f4f1e8", width: 1, opacity: 0.72 });
    text(338, 132, "以为看见现实", { anchor: "start", fill: colorOf(stack[3]), size: 9 });
    text(210, 143, "外围看自身，不是直接钻进事物内部", { anchor: "middle", fill: "#aaa79d", size: 9 });
  } else if (model.variant === "intp") {
    line(190, 51, 98, 88, { arrow: true });
    circle(96, 94, 12, { fill: colorOf(stack[0]), stroke: "#f4f1e8" });
    text(96, 98, "1", { fill: "#111", size: 10 });
    line(111, 94, 146, 94, { arrow: true, stroke: colorOf(stack[1]) });
    text(128, 85, "变化", { fill: colorOf(stack[1]), size: 9 });
    circle(158, 94, 12, { fill: colorOf(stack[1]), stroke: "#f4f1e8" });
    text(158, 98, "2", { fill: "#111", size: 10 });
    circle(225, 118, 7, { fill: colorOf(stack[0]), stroke: "#f4f1e8" });
    line(158, 104, 222, 116, { arrow: true, stroke: colorOf(stack[0]) });
    text(240, 121, "认知点", { anchor: "start", fill: colorOf(stack[0]), size: 9 });
    circle(66, 118, 6, { fill: "#111", stroke: colorOf(stack[0]) });
    text(64, 133, "Ti 外侧看 2", { anchor: "start", fill: "#aaa79d", size: 9 });
  } else if (model.variant === "entp") {
    line(190, 51, 190, 70, { arrow: true });
    add("path", {
      d: "M190 72 C228 66,258 82,286 104 M190 72 C226 92,250 111,300 126 M190 72 C230 56,264 58,312 70",
      fill: "none",
      stroke: colorOf(stack[0]),
      "stroke-width": 2,
      "stroke-opacity": 0.85,
      "stroke-linecap": "round",
    });
    [[286, 104], [300, 126], [312, 70]].forEach(([x, y]) => circle(x, y, 5, { fill: colorOf(stack[0]), stroke: "#f4f1e8", width: 1 }));
    circle(120, 116, 8, { fill: colorOf(stack[1]), stroke: "#f4f1e8" });
    line(190, 76, 123, 113, { arrow: true, stroke: colorOf(stack[1]) });
    text(280, 55, "Ne 表面发散", { fill: colorOf(stack[0]), size: 9 });
    text(136, 132, "Ti 标记一段", { fill: colorOf(stack[1]), size: 9 });
  } else if (model.variant === "infp") {
    add("path", {
      d: "M190 52 C170 68,138 70,112 88 C94 101,82 112,68 124",
      fill: "none",
      stroke: colorOf(stack[0]),
      "stroke-width": 3,
      "stroke-opacity": 0.72,
      "stroke-linecap": "round",
      "marker-end": "url(#perspectiveArrow)",
    });
    text(126, 77, "能量涌入", { fill: colorOf(stack[0]), size: 9 });
    circle(68, 124, 12, { fill: colorOf(stack[0]), stroke: "#f4f1e8" });
    text(68, 128, "A", { fill: "#111", size: 10 });
    add("path", {
      d: "M82 122 C126 104,173 98,226 112",
      fill: "none",
      stroke: colorOf(stack[1]),
      "stroke-width": 2,
      "stroke-opacity": 0.78,
      "stroke-linecap": "round",
      "stroke-dasharray": "4 5",
      "marker-end": "url(#perspectiveArrow)",
    });
    circle(238, 114, 12, { fill: colorOf(stack[1]), stroke: "#f4f1e8" });
    text(238, 118, "B", { fill: "#111", size: 10 });
    text(254, 118, "类似场景", { anchor: "start", fill: colorOf(stack[1]), size: 9 });
    circle(122, 120, 5, { fill: colorOf(stack[2]), stroke: "rgba(244,241,232,0.62)", width: 1, opacity: 0.7 });
    circle(148, 110, 4, { fill: colorOf(stack[2]), stroke: "rgba(244,241,232,0.48)", width: 1, opacity: 0.55 });
    text(64, 144, "无审判贴合", { anchor: "start", fill: "#aaa79d", size: 9 });
  } else if (model.variant === "isfp") {
    rect(178, 62, 130, 72, { fill: "rgba(244,241,232,0.018)", stroke: "rgba(244,241,232,0.13)", opacity: 0.78 });
    text(244, 148, "外界 / 观测物位置", { fill: "#aaa79d", size: 8, opacity: 0.86 });
    text(70, 130, "本体外缘", { anchor: "start", fill: "#aaa79d", size: 8 });
    line(190, 51, 190, 68, { arrow: true, stroke: colorOf(stack[0]), width: 2, opacity: 0.72 });
    circle(190, 78, 13, { fill: colorOf(stack[0]), stroke: "#f4f1e8" });
    text(190, 82, "A", { fill: "#111", size: 10 });
    text(207, 78, "Fi 贴物理解", { anchor: "start", fill: colorOf(stack[0]), size: 9 });
    line(203, 82, 236, 96, { arrow: true, stroke: colorOf(stack[0]), width: 2 });
    circle(248, 100, 13, { fill: colorOf(stack[0]), stroke: "#f4f1e8", opacity: 0.88 });
    text(248, 104, "B", { fill: "#111", size: 10 });
    add("path", {
      d: "M260 92 C286 74,322 78,338 102 C352 124,334 144,302 132",
      fill: "none",
      stroke: colorOf(stack[1]),
      "stroke-width": 2,
      "stroke-opacity": 0.82,
      "stroke-linecap": "round",
      "marker-end": "url(#perspectiveArrow)",
    });
    circle(302, 132, 12, { fill: colorOf(stack[1]), stroke: "#f4f1e8" });
    text(302, 136, "C", { fill: "#111", size: 10 });
    text(302, 113, "Se 近看内部", { anchor: "middle", fill: colorOf(stack[1]), size: 8 });
    add("path", {
      d: "M248 100 C264 110,280 120,302 132",
      fill: "none",
      stroke: colorOf(stack[2]),
      "stroke-width": 2,
      "stroke-opacity": 0.38,
      "stroke-dasharray": "2 6",
      "stroke-linecap": "round",
    });
    text(216, 126, "B 继续变成 C", { anchor: "middle", fill: "#aaa79d", size: 8 });
    rect(54, 82, 52, 22, { fill: "rgba(244,241,232,0.025)", stroke: colorOf(stack[3]), opacity: 0.45 });
    text(80, 96, "Te 标记", { fill: colorOf(stack[3]), size: 7, opacity: 0.62 });
    line(248, 100, 106, 94, { arrow: true, stroke: colorOf(stack[3]), opacity: 0.32, dash: "4 6" });
  } else if (model.variant === "enfj") {
    line(190, 51, 190, 76, { arrow: true, stroke: colorOf(stack[0]), width: 2 });
    text(204, 66, "认识涌入", { anchor: "start", fill: colorOf(stack[0]), size: 9 });
    circle(190, 92, 15, { fill: colorOf(stack[0]), stroke: "#f4f1e8" });
    text(190, 96, "体", { fill: "#111", size: 10 });
    add("path", {
      d: "M170 94 C154 80,134 82,122 96 C110 112,126 130,148 124 C169 119,177 103,190 92 C205 79,227 81,240 96 C252 111,240 128,218 124 C202 121,196 104,190 92",
      fill: "none",
      stroke: colorOf(stack[1]),
      "stroke-width": 2,
      "stroke-opacity": 0.78,
      "stroke-linecap": "round",
    });
    circle(122, 96, 6, { fill: colorOf(stack[1]), stroke: "#f4f1e8", width: 1 });
    circle(240, 96, 6, { fill: colorOf(stack[1]), stroke: "#f4f1e8", width: 1 });
    text(136, 78, "狀态波", { fill: colorOf(stack[1]), size: 9 });
    line(205, 104, 286, 124, { arrow: true, stroke: colorOf(stack[2]), width: 2 });
    circle(296, 126, 8, { fill: colorOf(stack[2]), stroke: "#f4f1e8" });
    text(312, 130, "直接反应", { anchor: "start", fill: colorOf(stack[2]), size: 9 });
    text(66, 132, "不先逻辑标定", { anchor: "start", fill: "#aaa79d", size: 9 });
  } else if (model.variant === "enfp") {
    line(190, 51, 190, 70, { arrow: true, stroke: colorOf(stack[0]), width: 2 });
    add("path", {
      d: "M190 72 C152 70,126 86,100 106 M190 72 C225 70,255 86,286 108 M190 72 C222 58,270 58,320 72",
      fill: "none",
      stroke: colorOf(stack[0]),
      "stroke-width": 2,
      "stroke-opacity": 0.78,
      "stroke-linecap": "round",
    });
    [[100, 106], [286, 108], [320, 72]].forEach(([x, y]) => circle(x, y, 6, { fill: colorOf(stack[0]), stroke: "#f4f1e8", width: 1 }));
    circle(146, 124, 13, { fill: colorOf(stack[1]), stroke: "#f4f1e8" });
    line(100, 106, 138, 120, { arrow: true, stroke: colorOf(stack[1]) });
    text(254, 54, "Ne 可能性散开", { fill: colorOf(stack[0]), size: 9 });
    text(164, 128, "Fi 选中一段", { anchor: "start", fill: colorOf(stack[1]), size: 9 });
  } else if (model.variant === "esfp") {
    line(190, 51, 190, 78, { arrow: true, stroke: colorOf(stack[0]), width: 2 });
    circle(190, 92, 12, { fill: colorOf(stack[0]), stroke: "#f4f1e8" });
    [[236, 84], [258, 118], [148, 114]].forEach(([x, y]) => {
      line(190, 92, x, y, { stroke: colorOf(stack[0]), opacity: 0.72 });
      circle(x, y, 6, { fill: colorOf(stack[0]), stroke: "#f4f1e8", width: 1 });
    });
    circle(88, 126, 12, { fill: colorOf(stack[1]), stroke: "#f4f1e8" });
    line(190, 92, 100, 122, { arrow: true, stroke: colorOf(stack[1]), width: 2 });
    text(218, 76, "Se 现象/刺激", { fill: colorOf(stack[0]), size: 9 });
    text(104, 130, "Fi 狀态合一", { anchor: "start", fill: colorOf(stack[1]), size: 9 });
  } else if (model.variant === "estp") {
    line(190, 51, 190, 78, { arrow: true, stroke: colorOf(stack[0]), width: 2 });
    [[162, 88], [206, 94], [244, 116], [130, 124]].forEach(([x, y]) => circle(x, y, 7, { fill: colorOf(stack[0]), stroke: "#f4f1e8", width: 1 }));
    add("path", {
      d: "M162 88 L206 94 L244 116",
      fill: "none",
      stroke: colorOf(stack[1]),
      "stroke-width": 2,
      "stroke-opacity": 0.82,
      "stroke-linecap": "round",
      "marker-end": "url(#perspectiveArrow)",
    });
    text(234, 82, "Se 现场点", { fill: colorOf(stack[0]), size: 9 });
    text(198, 132, "Ti 切出可用路径", { fill: colorOf(stack[1]), size: 9 });
  } else if (model.variant === "infj") {
    rect(164, 76, 92, 44, { fill: "rgba(244,241,232,0.025)", stroke: "rgba(244,241,232,0.14)", opacity: 0.65 });
    text(210, 102, "整体意義", { fill: "#777", size: 10, opacity: 0.76 });
    line(190, 51, 72, 90, { arrow: true, dash: "4 5", opacity: 0.46 });
    circle(72, 94, 13, { fill: colorOf(stack[0]), stroke: "#f4f1e8" });
    circle(104, 108, 14, { fill: colorOf(stack[0]), stroke: colorOf(stack[0]), width: 2, opacity: 0.18 });
    text(72, 98, "Ni", { fill: "#111", size: 10 });
    text(76, 80, "Ni 外缘收束", { anchor: "start", fill: colorOf(stack[0]), size: 8 });
    line(86, 96, 260, 106, { arrow: true, stroke: colorOf(stack[1]), width: 2 });
    text(272, 110, "Fe 关系输出", { anchor: "start", fill: colorOf(stack[1]), size: 9 });
    circle(160, 128, 6, { fill: colorOf(stack[2]), stroke: "#f4f1e8", opacity: 0.7 });
    text(170, 145, "Ti 想标清楚；Se 现实点较弱", { anchor: "middle", fill: "#aaa79d", size: 9 });
  } else if (model.variant === "si-fe" || model.variant === "si-te") {
    line(190, 51, 112, 92, { arrow: true, dash: "4 5", opacity: 0.5 });
    [[88, 96], [110, 112], [132, 96]].forEach(([x, y], index) => circle(x, y, 8 - index, { fill: colorOf(stack[0]), stroke: "#f4f1e8", width: 1 }));
    text(110, 78, "Si 处理层/核心刻度", { fill: colorOf(stack[0]), size: 8 });
    line(138, 104, 260, 104, { arrow: true, stroke: colorOf(stack[1]), width: 2 });
    text(272, 108, `${stack[1]} 输出`, { anchor: "start", fill: colorOf(stack[1]), size: 9 });
    text(174, 136, model.variant === "si-fe" ? "关系/照顾秩序" : "步驟/规则秩序", { fill: "#aaa79d", size: 9 });
  } else if (model.variant === "te-ni" || model.variant === "te-si") {
    line(190, 51, 190, 132, { arrow: true, stroke: colorOf(stack[0]), width: 3 });
    text(206, 90, "Te 外界整线", { anchor: "start", fill: colorOf(stack[0]), size: 9 });
    if (model.variant === "te-ni") {
      add("path", { d: "M190 132 C150 114,112 98,70 90", fill: "none", stroke: colorOf(stack[1]), "stroke-width": 2, "stroke-opacity": 0.76, "stroke-linecap": "round", "marker-end": "url(#perspectiveArrow)" });
      circle(70, 90, 6, { fill: colorOf(stack[1]), stroke: "#f4f1e8", width: 1, opacity: 0.82 });
      text(90, 72, "Ni 外缘趋势", { fill: colorOf(stack[1]), size: 8 });
    } else {
      [[90, 94], [112, 110], [136, 126]].forEach(([x, y]) => circle(x, y, 6, { fill: colorOf(stack[1]), stroke: "#f4f1e8", width: 1 }));
      line(190, 106, 138, 122, { arrow: true, stroke: colorOf(stack[1]) });
      text(112, 78, "Si 经验对齐", { fill: colorOf(stack[1]), size: 9 });
    }
  } else if (model.variant === "fe-si") {
    line(82, 104, 294, 104, { arrow: true, stroke: colorOf(stack[0]), width: 3 });
    text(188, 88, "Fe 场面情感流", { fill: colorOf(stack[0]), size: 9 });
    [[86, 104], [106, 114], [128, 104]].forEach(([x, y]) => circle(x, y, 6, { fill: colorOf(stack[1]), stroke: "#f4f1e8", width: 1 }));
    text(108, 134, "Si 熟悉细节", { fill: colorOf(stack[1]), size: 8 });
  } else if (model.variant === "istp") {
    line(190, 51, 106, 94, { arrow: true, opacity: 0.75 });
    rect(86, 84, 64, 28, { fill: "rgba(244,241,232,0.04)", stroke: colorOf(stack[0]), opacity: 0.9 });
    text(118, 102, "Ti 标记", { fill: colorOf(stack[0]), size: 9 });
    circle(226, 118, 10, { fill: colorOf(stack[1]), stroke: "#f4f1e8" });
    line(150, 100, 216, 116, { arrow: true, stroke: colorOf(stack[1]) });
    text(242, 122, "Se 验证", { anchor: "start", fill: colorOf(stack[1]), size: 9 });
  } else if (model.variant === "ip") {
    line(190, 51, 96, 92, { arrow: true });
    circle(94, 96, 11, { fill: colorOf(stack[0]), stroke: "#f4f1e8" });
    text(94, 100, "1", { fill: "#111", size: 10 });
    line(108, 96, 148, 108, { arrow: true, stroke: colorOf(stack[1]) });
    circle(160, 112, 10, { fill: colorOf(stack[1]), stroke: "#f4f1e8" });
    text(160, 116, "2", { fill: "#111", size: 10 });
    circle(218, 108, 7, { fill: colorOf(stack[0]), stroke: "#f4f1e8" });
    text(232, 111, "内部标记", { anchor: "start", fill: "#aaa79d", size: 9 });
  } else if (model.variant === "ep") {
    line(190, 51, 190, 72, { arrow: true, stroke: colorOf(stack[0]) });
    [[138, 88], [198, 80], [258, 96], [224, 128]].forEach(([x, y], index) => {
      line(190, 74, x, y, { stroke: colorOf(stack[0]), opacity: 0.58 });
      circle(x, y, index === 1 ? 8 : 5, { fill: colorOf(stack[0]), stroke: "#f4f1e8", width: 1 });
    });
    circle(86, 118, 8, { fill: colorOf(stack[1]), stroke: "#f4f1e8" });
    text(100, 134, `${stack[1]} 定点`, { anchor: "start", fill: colorOf(stack[1]), size: 9 });
  } else if (model.variant === "ij") {
    rect(160, 76, 96, 45, { fill: "rgba(244,241,232,0.025)", stroke: "rgba(244,241,232,0.14)", opacity: 0.7 });
    text(208, 102, "背景板", { fill: "#777", size: 10, opacity: 0.75 });
    line(190, 51, 72, 90, { arrow: true, dash: "3 5", opacity: 0.46 });
    circle(72, 94, 13, { fill: colorOf(stack[0]), stroke: "#f4f1e8" });
    circle(104, 108, 13, { fill: colorOf(stack[0]), stroke: colorOf(stack[0]), width: 2, opacity: 0.16 });
    text(72, 98, stack[0], { fill: "#111", size: 10 });
    text(76, 80, `${stack[0]} 外缘`, { anchor: "start", fill: colorOf(stack[0]), size: 8 });
    line(86, 96, 230, 106, { arrow: true, stroke: colorOf(stack[1]) });
    text(244, 109, `${stack[1]} 输出`, { anchor: "start", fill: colorOf(stack[1]), size: 9 });
  } else {
    line(190, 51, 190, 130, { arrow: true, stroke: colorOf(stack[0]), width: 3 });
    text(206, 90, `${stack[0]} 整线`, { anchor: "start", fill: colorOf(stack[0]), size: 9 });
    circle(96, 106, 12, { fill: colorOf(stack[1]), stroke: "#f4f1e8" });
    line(190, 106, 110, 106, { arrow: true, stroke: colorOf(stack[1]) });
    text(112, 130, `${stack[1]} 对齐`, { anchor: "start", fill: colorOf(stack[1]), size: 9 });
  }

  stack.forEach((key, index) => {
    const x = 18 + index * 38;
    circle(x, 24, 9 - index, { fill: colorOf(key), stroke: "rgba(244,241,232,0.75)", width: 1, opacity: stackWeights[index]?.opacity ?? 0.4 });
    text(x, 28, String(index + 1), { fill: "#111", size: 8, opacity: stackWeights[index]?.opacity ?? 0.4 });
    text(x, 43, key, { fill: colorOf(key), size: 8, opacity: 0.95 });
  });

  perspectiveText.textContent = model.text;
}

function getPerspectiveModel(type) {
  const stack = typeStacks[type] ?? [];
  const dominant = stack[0] ?? "";
  const auxiliary = stack[1] ?? "";
  const isIP = type[0] === "I" && type[3] === "P";
  const isEP = type[0] === "E" && type[3] === "P";
  const isIJ = type[0] === "I" && type[3] === "J";
  if (type === "INTP") {
    return {
      variant: "intp",
      objectOpacity: 1,
      text: "INTP：Ti → Ne。观测物进入脑内后先变成 2；Ti 站在外侧檢查这个 2，必須找到一个认知点/标记，才完成一个思维单位。\n\n这里的重点是把外界观测物转化成自己的理解，再由 Ti 进行命名、切分、檢查与标记。找不到标记时，认知会停在不清楚；找到标记后，这一段思维才算闭合。",
    };
  }
  if (type === "ENTP") {
    return {
      variant: "entp",
      objectOpacity: 1,
      text: "ENTP：Ne → Ti。注意力先贴外界表面发散出多个可能，再由 Ti 切出一段可标记的认知点；它是先发散，再定義。\n\n和 INTP 相比，ENTP 较少强调把观测物吸进脑内后转化成 2，更像站在外界/表面看外界，先让观测物周围的可能性展开。Ti 隨后介入，把其中一条可能性切成可討论、可辯论、可命名的段落。",
    };
  }
  if (type === "INFP") {
    return {
      variant: "infp",
      objectOpacity: 1,
      text: "INFP：Fi → Ne。注意力贴合外界观测物或脑中浮现物；观测物先像能量一样涌入自身，自己通常不审判、不改写、不立刻拆解。\n\n在 INFP 的视角里，真正能被意识到的是脑内出现一个类似观测物的场景或思维单位：看到 A，浮现 B。Fi 保留那段感受能量，Ne 让类似场景、联想与模式自然冒出來。\n\n和 ISFP 的差异是：INFP 比较像 A 转成 B 后就完成理解，沒有 Se 那種站在 B 内部近距离再拆出 C 的第二步创造；所以 INFP 会更像当下浮现、当下合一，ISFP 则更像内部还会继续变化一下。\n\n这里的重点是「无审判的注意力」与「内隱学习」：资讯繞过意识审核而被完整吸收，进入模式庫；下次遇到相似场景时，身体与情绪反应会自然释放，所以外人会看到一種流暢、冷靜、甚至戲劇化的表现。",
    };
  }
  if (type === "ISFP") {
    return {
      variant: "isfp",
      objectOpacity: 1,
      text: "ISFP：Fi → Se。这里的注意力贴在观测物位置：观测物 A 被 Fi 直接加入自己的理解，立刻变成 B；接着 Se 站在这个 B 的位置近距离看内部，B 又很快延伸成 C。看到 C 的瞬间，认知就完成，脑中会有短暂空白，然后注意力继续回到外界或下一个观测物。\n\nISFP 的认知很快：看到、转化、再看到新的现象。它的理解力比较像发现力：外界或脑中浮现出新东西，就会觉得「我懂了」「我想到了」。\n\nS 人不一定都在本体里看；Se 相关路线常常是贴着外界现象或观测物位置看。差别在于：ESFP/ESTP 更直接贴现场刺激；ISFP 是先由 Fi 把观测物理解成 B，再由 Se 近距离看 B 的内部变化。Ni 在这里较难形成稳定预测路线，容易抓不住中间 B 的停留点；Te/Ti 这类外围标记也不是本能。",
    };
  }
  if (type === "ENFJ") {
    return {
      variant: "enfj",
      objectOpacity: 1,
      text: "ENFJ：Fe → Ni。外界事物带來一个抽象认识，这个认识会非常快地涌入自身，转成真实体感，让狀态立即更新；体感再直接带出说話、行动与场面反应。\n\nENFJ 的认知不一定先形成清楚畫面，也不一定先经过逻辑标定。它更像整体场面直接给出一種体感，体感一浪接一浪更新，所以反应速度很快、很会应对场面，也容易显得自然、体面、有精力。\n\n和 ENTJ 的差异：ENTJ 会用逻辑标定认识，再由逻辑带出反应；ENFJ 则较少先标定，体感怎么來就怎么涌入。和 INFJ 的差异：INFJ 更像站在认识外围看这个认识，ENFJ 则把认识结合自身并直接反应、直接作用於现场。",
    };
  }
  if (type === "INTJ") {
    return {
      variant: "intj",
      objectOpacity: 0.62,
      text: "INTJ：Ni → Te。观测物先触发自身的一团本体反应；Ni 站在外围、远距离观测这团反应，所以常知道大概方向，却不一定看清每个内部零件。\n\nTe 会把这团模糊反应标记成一个逻辑、名称或判斷，再顺着这个标记快速推演出后续路径。其链式反应是：看见事物 → 内在反应 → Te 标定 → 逻辑延伸 → 反推出可能的现实结果。\n\nSe 在 INTJ 这里常像「以为的近距离看外界」：它可能把脑中标记与推演出的模糊现实，误当成已经直接看见现实本身。和 INFJ 相比，INTJ 多了一步 Te 标定；和 ISFJ/ESFJ 相比，INTJ 倾向停在外围抓整体、大概与趋势，不钻进本体反应内部细看。",
    };
  }
  if (type === "ENFP") {
    return {
      variant: "enfp",
      objectOpacity: 1,
      text: "ENFP：Ne → Fi。注意力先贴外界表面与可能性，看到的是观测物周围可延伸的路线、类似场景与变体；Fi 再从这些可能里选中一段，与那段价值或感受合一。\n\n它和 ESFP 的差异不只在 N/S：ENFP 先让外界表面散出許多可能，再用 Fi 判斷哪一段有感、哪一段像自己。Te 是想补上的外围标记，Si 是让可能性落回稳定经验的弱位。",
    };
  }
  if (type === "ESFP") {
    return {
      variant: "esfp",
      objectOpacity: 1,
      text: "ESFP：Se → Fi。注意力先贴着外界现象、身体现场与当下刺激，看见的是具体片段、狀态和变化；Fi 再把其中一段感受合一，形成「我觉得这个好/不好、喜歡/不喜歡」的即时判斷。\n\n它和 ENFP 的差异在於：ESFP 先看现象本身，不先展开抽象可能；Fi 对当下刺激与狀态直接合一。Te 是想补上的外围标记，Ni 是较弱的长路线与稳定方向。",
    };
  }
  if (type === "ESTP") {
    return {
      variant: "estp",
      objectOpacity: 1,
      text: "ESTP：Se → Ti。注意力先贴现场与外界刺激，快速抓到可操作的现实点；Ti 再在这些点外围切出一段可解释、可使用的路径。\n\n和 ESFP 相比，ESTP 的第二步用 Ti 把现象切成工具、规则或技巧。Fe 是对场面情绪的补充，Ni 是较弱的长期路线。",
    };
  }
  if (type === "INFJ") {
    return {
      variant: "infj",
      objectOpacity: 0.52,
      text: "INFJ：Ni → Fe。观测物像背景板，真正被处理的是它引发的本体反应、整体意義与方向感；Ni 站在外围收束这个内在整体，Fe 再把它输出成关系方向、语气与对人的回应。\n\n它和 INTJ 同是 Ni 主导，但 INTJ 会用 Te 标记成逻辑线；INFJ 则用 Fe 让内在意義变成关系讯號。Se 是较弱的近距离现实点，所以容易知道整体感，却不一定願意贴近具体现象细看。",
    };
  }
  if (type === "ISFJ") {
    return {
      variant: "si-fe",
      objectOpacity: 0.6,
      text: "ISFJ：Si → Fe。观测物会先被收进本体内的经验刻度、身体记憶与熟悉感；Si 把片段变成可辨认、可照顾、可稳定重複的内在经验。\n\nFe 会把这些经验输出成关系秩序、照顾方式与场面维持。和 INFJ 相比，ISFJ 收的是具体经验刻度，方向较少抽象化；和 ISTJ 相比，第二步走向 Fe 关系。",
    };
  }
  if (type === "ISTJ") {
    return {
      variant: "si-te",
      objectOpacity: 0.6,
      text: "ISTJ：Si → Te。观测物先进入 Si 的经验刻度与细节记憶，形成「这件事照过去经验应该怎么歸类」的稳定感；Te 再把它输出成步驟、规则与可执行安排。\n\n和 ISFJ 相比，ISTJ 的第二步更偏外部标记与任务线；和 INTJ 相比，它用 Si 对齐已知经验与稳定细节，较少走 Ni 的抽象趋势路线。",
    };
  }
  if (type === "ENTJ") {
    return {
      variant: "te-ni",
      objectOpacity: 0.82,
      text: "ENTJ：Te → Ni。Te 先在外界建立一条可执行的整线：目标、规则、资源、责任与结果先被标定；Ni 再把这条线收成趋势与后续路径。\n\n它和 ENFJ 一样是 EJ，但 ENFJ 先读取场面情感与体感，ENTJ 先标定外部结構与可执行逻辑。Se 负责对齐现场，Fi 是深层但较不容易直接处理的自我欲望与情感。",
    };
  }
  if (type === "ESTJ") {
    return {
      variant: "te-si",
      objectOpacity: 0.82,
      text: "ESTJ：Te → Si。Te 先建立外界规则、任务线与可执行标记；Si 再用过去经验、细节刻度与稳定流程对齐它。\n\n和 ENTJ 相比，ESTJ 的第二步走向 Si 经验对齐，较少走 Ni 趋势路线；和 ESFJ 相比，它先立外部规则与任务秩序，情感场读取较靠后。",
    };
  }
  if (type === "ESFJ") {
    return {
      variant: "fe-si",
      objectOpacity: 0.82,
      text: "ESFJ：Fe → Si。Fe 先读取场面关系、情绪流与人际秩序，像横线一样把人与人之间的状态连起来；Si 再把这些关系落到熟悉细节、照顾方式与稳定流程。\n\nESFJ 的「不看观测物」指注意力不把物件当成孤立主角。观测物在这里属于场面线索：一个人的表情、语气、座位、动作、事件本身，都会立刻被 Fe 读成「关系现在怎样」「气氛是否顺」「谁需要被照顾」「场面要不要调整」。\n\nSi 的作用是把这些关系线索落到熟悉经验里：过去类似场面怎么处理、哪种细节让人安心、流程怎样比较稳定。所以 ESFJ 会很自然地记住礼貌、照顾、秩序、习惯与具体安排。\n\n和 ENFJ 相比，ESFJ 的第二步走向 Si 经验化与细节化；和 ESTJ 相比，它先读场面与关系，规则建立较靠后。",
    };
  }
  if (type === "ISTP") {
    return {
      variant: "istp",
      objectOpacity: 1,
      text: "ISTP：Ti → Se。观测物先被 Ti 从外围切出一个可解释的小段，像拆工具一样先问「这里怎么运作」；Se 再用现实点、手感与现场结果去验证。\n\n和 INTP 相比，ISTP 的材料更贴近现实与动作，不是先靠 Ne 展开可能；和 ESTP 相比，ISTP 先内部标记，再用 Se 验证，而 ESTP 先看现场点，再用 Ti 切路径。",
    };
  }
  if (isIP) {
    return {
      variant: "ip",
      objectOpacity: 1,
      text: `${type}：${stack.join(" → ")}。观测物先进入脑内，被 ${dominant} 切成内部标记；${auxiliary} 提供材料，所以视角像先转化、再確认一个小点。\n\nIP 型的主导功能偏向内部判斷，注意力多半还在观测物或脑中浮现物上，所以能看见那个东西，只是很快被自己的判斷功能处理掉。辅助功能负责把外界材料带进來，让这个内部判斷有可处理的内容。`,
    };
  }
  if (isEP) {
    return {
      variant: "ep",
      objectOpacity: 1,
      text: `${type}：${stack.join(" → ")}。注意力先落在外界表面，由 ${dominant} 抓到当下变化或可能性；${auxiliary} 再把其中一段变成可用路径。\n\nEP 型的主导功能偏向外部感知，会先让注意力贴近环境本身。它先接收变化、刺激、可能性或现场片段，再用第二功能把其中一段整理成行动或判斷。`,
    };
  }
  if (isIJ) {
    return {
      variant: "ij",
      objectOpacity: 0.48,
    text: `${type}：${stack.join(" → ")}。观测物比较像背景板，主导 ${dominant} 先在本体内收束成核心/模板，再用 ${auxiliary} 对外整理与输出。\n\nIJ 型常在看到观测物后撤回自身本体反应：它知道那个东西带來什么意思、模板或总结，但不一定看清观测物本身。第二功能再把这个内部反应整理成可表達、可执行或可关系化的输出。`,
    };
  }
  return {
    variant: "ej",
    objectOpacity: 0.82,
    text: `${type}：${stack.join(" → ")}。主导 ${dominant} 先在外界建立一条可执行的整线；${auxiliary} 再对齐全貌、细节或本体反应的位置。\n\nEJ 型屬於 J 的外显版本：观测物既是可被标定的对象，也是触发外部秩序、关系、规範或方向的背景。第二功能提供感知对齐，让这条外部线对准趋势、经验、现实或人際场域。`,
  };
}

function setLineColor(line, color) {
  if (line.material?.uniforms?.uColor) {
    line.material.uniforms.uColor.value.setHex(color);
  }
}

function applyIntuitionState(activeKeys) {
  const hasNi = activeKeys.has("Ni");
  const hasNe = activeKeys.has("Ne");
  core.material.color.setHex(hasNi ? 0x8fd3ff : 0xf4f1e8);
  core.material.opacity = hasNi ? 1 : 0.92;
  core.scale.setScalar(hasNi ? 2.4 : 1);

  if (hasNe) {
    referenceLines.forEach((line) => {
      setLineColor(line, 0xb8e8ff);
      setLineDim(line, 1);
    });
  } else {
    referenceLines.forEach((line) => {
      setLineColor(line, 0xffffff);
    });
  }
}

function updateNeuralLines(elapsed) {
  neuralLines.forEach((line) => {
    const current = line.userData.intensity ?? 0;
    const target = line.userData.targetIntensity ?? 0;
    const easing = target > current ? 0.085 : 0.028;
    line.userData.intensity = THREE.MathUtils.lerp(current, target, easing);
    if (line.material?.uniforms) {
    line.material.uniforms.uIntensity.value = line.userData.intensity * 0.9;
      line.material.uniforms.uTime.value = elapsed;
    }
    if (line.userData.glowMaterial?.uniforms) {
      line.userData.glowMaterial.uniforms.uIntensity.value = line.userData.intensity * 0.38;
      line.userData.glowMaterial.uniforms.uBaseOpacity.value = 0;
      line.userData.glowMaterial.uniforms.uTime.value = elapsed;
    }
    if (target > 0 && !selectedKey && line !== hoveredLine && line.userData.intensity > 0.08) {
      line.userData.targetIntensity *= 0.985;
    }
  });
}

function updateSurfacePoints(elapsed) {
  surfacePoints.forEach((point, index) => {
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * point.userData.speed * point.userData.rankPulse + point.userData.phase);
    const flicker = pulse > 0.62 ? THREE.MathUtils.smoothstep(pulse, 0.62, 1) : 0;
    point.material.opacity = point.userData.dim * (0.12 + flicker * 0.72);
    point.scale.setScalar(point.userData.baseScale * point.userData.rankScale * (0.75 + flicker * 0.5));
  });
}

function triggerSignal(line, count = 2) {
  return;
}

function updateSignals(deltaTime) {
  const temp = new THREE.Object3D();
  let instanceIndex = 0;
  for (let i = neuralSignals.length - 1; i >= 0; i -= 1) {
    const signal = neuralSignals[i];
    signal.age += 0.016;
    if (signal.age < signal.delay) continue;
    signal.t += signal.speed * 0.016 * 60;
    if (signal.t >= 1 || signal.age > signal.life) {
      neuralSignals.splice(i, 1);
      continue;
    }
    if (instanceIndex >= signalMesh.count) break;
    const points = signal.line.userData.curvePoints;
    const pointIndex = Math.min(points.length - 1, Math.floor(signal.t * (points.length - 1)));
    const point = points[pointIndex].clone();
    signal.line.localToWorld(point);
    const breath = 0.55 + Math.sin(deltaTime * 4 + signal.t * 12) * 0.18;
    const fade = Math.sin(Math.PI * signal.t) * Math.max(0, 1 - signal.age / signal.life);
    temp.position.copy(point);
    temp.scale.setScalar(signal.size * breath * fade);
    temp.updateMatrix();
    signalMesh.setMatrixAt(instanceIndex, temp.matrix);
    instanceIndex += 1;
  }
  for (let i = instanceIndex; i < signalMesh.count; i += 1) {
    temp.scale.setScalar(0);
    temp.updateMatrix();
    signalMesh.setMatrixAt(i, temp.matrix);
  }
  signalMesh.instanceMatrix.needsUpdate = true;
}

function makeCircle(radius, y, plane) {
  const points = [];
  for (let i = 0; i <= 128; i += 1) {
    const angle = (i / 128) * Math.PI * 2;
    if (plane === "xz") points.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
  }
  return points;
}

function makeMeridianPoints(radius, segments, offset) {
  const points = [];
  const wave = offset % 2 === 0 ? 0.1 : -0.1;
  for (let i = 0; i <= segments; i += 1) {
    const theta = (i / segments) * Math.PI * 2;
    const x = Math.sin(theta) * radius * (1 + Math.sin(theta * 2) * wave);
    const y = Math.cos(theta) * radius;
    const z = Math.sin(theta * 2 + offset) * 0.06;
    points.push(new THREE.Vector3(x, y, z));
  }
  return points;
}

function drawReferenceSphere() {
  const material = makeNeuralMaterial(0xffffff, 0.82);

  const meridianCount = 12;
  for (let i = 0; i < meridianCount; i += 1) {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(makePerfectMeridian(sphereRadius, 160)),
      material.clone(),
    );
    line.rotation.y = (i / meridianCount) * Math.PI;
    line.userData = { targetIntensity: 0, intensity: 0, baseOpacity: 0.82, color: 0xffffff };
    line.material.uniforms.uBaseOpacity.value = 0.82;
    root.add(line);
    referenceLines.push(line);
  }

  const latitudeSteps = [-0.82, -0.58, -0.34, 0, 0.34, 0.58, 0.82];
  latitudeSteps.forEach((ratio) => {
    const y = ratio * sphereRadius;
    const radius = Math.sqrt(sphereRadius * sphereRadius - y * y);
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(makeCircle(radius, y, "xz")),
      material.clone(),
    );
    line.userData = { targetIntensity: 0, intensity: 0, baseOpacity: 0.82, color: 0xffffff };
    line.material.uniforms.uBaseOpacity.value = 0.82;
    root.add(line);
    referenceLines.push(line);
  });
}

function makePerfectMeridian(radius, segments) {
  const points = [];
  for (let i = 0; i <= segments; i += 1) {
    const theta = (i / segments) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.sin(theta) * radius, Math.cos(theta) * radius, 0));
  }
  return points;
}

function drawThinkingAndFeelingStructure() {
  const te = modelLayers.find((item) => item.key === "Te");
  const ti = modelLayers.find((item) => item.key === "Ti");
  const fe = modelLayers.find((item) => item.key === "Fe");
  const fi = modelLayers.find((item) => item.key === "Fi");

  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI;
    const meridian = makeLineObject(makePerfectMeridian(sphereRadius, 160), te, 0.08);
    meridian.rotation.y = angle;
    root.add(meridian);
    clickable.push(meridian);

    const segmentCount = 8;
    for (let s = 0; s < segmentCount; s += 2) {
      const segmentPoints = makeMeridianSegment(sphereRadius, s, segmentCount);
      const segment = makeLineObject(segmentPoints, ti, 0.12);
      segment.rotation.y = angle;
      root.add(segment);
      clickable.push(segment);
    }
  }

  const latitudeSteps = [-0.82, -0.58, -0.34, 0, 0.34, 0.58, 0.82];
  latitudeSteps.forEach((ratio) => {
    const y = ratio * sphereRadius;
    const radius = Math.sqrt(sphereRadius * sphereRadius - y * y);
    const horizontal = makeLineObject(makeCircle(radius, y, "xz"), fe, ratio === 0 ? 0.1 : 0.08);
    root.add(horizontal);
    clickable.push(horizontal);

    for (let s = 0; s < 12; s += 2) {
      const arcPoints = makeHorizontalSegment(radius, y, s, 12);
      const arc = makeLineObject(arcPoints, fi, 0.1);
      root.add(arc);
      clickable.push(arc);
    }
  });

  [
    { item: te, position: [-2.0, 1.7, 1.2] },
    { item: ti, position: [-1.65, 0.75, 1.8] },
    { item: fe, position: [1.68, -0.65, 1.7] },
    { item: fi, position: [0.0, 0.0, 2.25] },
  ].forEach(({ item, position }) => {
    const label = makeFunctionPoint(item, position);
    labels.push(label);
    clickable.push(label);
    root.add(label);
  });
}

function drawPerceptionAnchors() {
  const anchors = modelLayers.filter((item) => ["Ni", "Ne", "Si", "Se"].includes(item.key));
  anchors.forEach((item, index) => {
    const angle = (index / anchors.length) * Math.PI * 2 + Math.PI / 5;
    if (item.key === "Si" || item.key === "Se") {
      drawSurfaceSensePoints(item);
    }

    const label = makeFunctionPoint(item, [
      Math.cos(angle) * 2.25,
      Math.sin(angle * 0.7) * 1.05,
      Math.sin(angle) * 2.25,
    ]);
    labels.push(label);
    clickable.push(label);
    root.add(label);
  });
}

function drawSurfaceSensePoints(item) {
  const positions =
    item.key === "Se"
      ? [
          [0.34, 0.72],
          [0.18, 1.08],
          [0.42, 1.52],
          [0.02, 1.86],
          [0.26, 2.24],
          [-0.12, 2.62],
          [0.14, 3.02],
          [0.48, 3.38],
          [-0.28, 3.72],
          [0.06, 4.12],
        ]
      : [
          [-0.22, 1.82],
          [-0.22, 2.02],
          [-0.22, 2.22],
          [-0.22, 2.42],
          [-0.22, 2.62],
          [-0.22, 2.82],
        ];

  const geometry = new THREE.SphereGeometry(0.04, 10, 8);
  positions.forEach(([latitudeRatio, theta], index) => {
    const y = latitudeRatio * sphereRadius;
    const radius = Math.sqrt(sphereRadius * sphereRadius - y * y) + 0.035;
    const dot = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        color: item.color,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    );
    dot.position.set(Math.cos(theta) * radius, y, Math.sin(theta) * radius);
    dot.userData = {
      ...item,
      dim: 1,
      phase: index * 1.73 + (item.key === "Se" ? 0.4 : 1.2),
      speed: item.key === "Se" ? 2.7 : 1.8,
      baseScale: item.key === "Se" ? 1.1 : 0.76,
    };
    surfacePoints.push(dot);
    clickable.push(dot);
    root.add(dot);
  });
}

function makeLineObject(points, item, opacity) {
  const baseOpacity = Math.min(opacity, 0.025);
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    makeNeuralMaterial(item.color, baseOpacity),
  );
  line.userData = {
    ...item,
    baseOpacity,
    color: item.color,
    curvePoints: points,
    intensity: 0,
    targetIntensity: 0,
    glowMaterial: null,
  };
  neuralLines.push(line);
  return line;
}

function makeNeuralMaterial(color, opacity) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uBaseOpacity: { value: opacity },
      uIntensity: { value: 0 },
      uDim: { value: 1 },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying float vPulse;
      uniform float uTime;
      uniform float uIntensity;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vPulse = 0.5 + 0.5 * sin(uTime * 2.4 + position.y * 5.0 + position.x * 2.0);
        mvPosition.xyz *= 1.0 + uIntensity * 0.012 * vPulse;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uBaseOpacity;
      uniform float uIntensity;
      uniform float uDim;
      varying float vPulse;
      void main() {
        float glow = smoothstep(0.0, 1.0, uIntensity);
        float alpha = (uBaseOpacity * uDim) + glow * 0.58;
        gl_FragColor = vec4(mix(vec3(1.0), uColor, glow), alpha);
      }
    `,
  });
}

function makeMeridianSegment(radius, segmentIndex, segmentCount) {
  const start = (segmentIndex / segmentCount) * Math.PI * 2;
  const end = ((segmentIndex + 1) / segmentCount) * Math.PI * 2;
  const points = [];
  for (let i = 0; i <= 16; i += 1) {
    const theta = start + ((end - start) * i) / 16;
    points.push(new THREE.Vector3(Math.sin(theta) * radius, Math.cos(theta) * radius, 0));
  }
  return points;
}

function makeHorizontalSegment(radius, y, segmentIndex, segmentCount) {
  const start = (segmentIndex / segmentCount) * Math.PI * 2;
  const end = ((segmentIndex + 0.72) / segmentCount) * Math.PI * 2;
  const points = [];
  for (let i = 0; i <= 16; i += 1) {
    const theta = start + ((end - start) * i) / 16;
    points.push(new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius));
  }
  return points;
}

function makeFunctionPoint(item, position) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.userData = item;

  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.076, 18, 12),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
    }),
  );
  dot.userData = item;
  group.add(dot);

  const label = makeLabel(item.key);
  label.position.set(0.22, 0.05, 0);
  label.userData = item;
  group.add(label);

  group.material = dot.material;
  return group;
}

function makeLabel(text, color) {
  const canvas2d = document.createElement("canvas");
  canvas2d.width = 160;
  canvas2d.height = 80;
  const context = canvas2d.getContext("2d");
  context.clearRect(0, 0, canvas2d.width, canvas2d.height);
  context.fillStyle = "rgba(244, 241, 232, 0.95)";
  context.font = "900 28px sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 80, 42);

  const texture = new THREE.CanvasTexture(canvas2d);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      opacity: 0.78,
    }),
  );
  sprite.scale.set(0.38, 0.19, 1);
  return sprite;
}

}

function initCanvasFallback() {
  const canvas = document.querySelector("#modelCanvas");
  const stage = document.querySelector(".stage");
  const functionPanel = document.querySelector("#functionPanel");
  const functionName = document.querySelector("#functionName");
  const functionAxis = document.querySelector("#functionAxis");
  const functionDescription = document.querySelector("#functionDescription");
  const functionDetails = document.querySelector("#functionDetails");
  const functionDirection = document.querySelector("#functionDirection");
  const functionQuadrant = document.querySelector("#functionQuadrant");
  const typeGrid = document.querySelector("#typeGrid");
  const typePathText = document.querySelector("#typePathText");
  const typeStackGroups = document.querySelector("#typeStackGroups");

  const stacks = {
    ENFP: ["Ne", "Fi", "Te", "Si"],
    ENTP: ["Ne", "Ti", "Fe", "Si"],
    INFJ: ["Ni", "Fe", "Ti", "Se"],
    INTJ: ["Ni", "Te", "Fi", "Se"],
    ESFP: ["Se", "Fi", "Te", "Ni"],
    ESTP: ["Se", "Ti", "Fe", "Ni"],
    ISFJ: ["Si", "Fe", "Ti", "Ne"],
    ISTJ: ["Si", "Te", "Fi", "Ne"],
    ENFJ: ["Fe", "Ni", "Se", "Ti"],
    ESFJ: ["Fe", "Si", "Ne", "Ti"],
    INFP: ["Fi", "Ne", "Si", "Te"],
    ISFP: ["Fi", "Se", "Ni", "Te"],
    ENTJ: ["Te", "Ni", "Se", "Fi"],
    ESTJ: ["Te", "Si", "Ne", "Fi"],
    INTP: ["Ti", "Ne", "Si", "Fe"],
    ISTP: ["Ti", "Se", "Ni", "Fe"],
  };

  const groups = [
    ["直觉型（N）", ["ENFP", "ENTP", "INFJ", "INTJ"]],
    ["感觉型（S）", ["ESFP", "ESTP", "ISFJ", "ISTJ"]],
    ["情感主导（F）", ["ENFJ", "ESFJ", "INFP", "ISFP"]],
    ["思维主导（T）", ["ENTJ", "ESTJ", "INTP", "ISTP"]],
  ];

  const functions = {
    Ni: ["内倾直觉", "向内聚焦", "中心点"],
    Ne: ["外倾直觉", "向外发散", "表面跳躍"],
    Si: ["内倾感觉", "经验刻度", "稳定片段"],
    Se: ["外倾感觉", "当下刺激", "表面散点"],
    Ti: ["内倾思考", "逻辑切片", "竖线小分段"],
    Te: ["外倾思考", "外部秩序", "整根竖线"],
    Fi: ["内倾情感", "内在价值", "横线小分段"],
    Fe: ["外倾情感", "关系场域", "整根横线"],
  };

  let selectedType = null;
  let angle = 0;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const rect = stage.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width * ratio));
    canvas.height = Math.max(1, Math.floor(rect.height * ratio));
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    draw();
  }

  function project(point, radius, centerX, centerY) {
    const [x, y, z] = point;
    const spinX = x * Math.cos(angle) - z * Math.sin(angle);
    const spinZ = x * Math.sin(angle) + z * Math.cos(angle);
    const scale = 0.78 + spinZ * 0.14;
    return {
      x: centerX + spinX * radius * scale,
      y: centerY + y * radius * scale,
      alpha: 0.35 + scale * 0.45,
    };
  }

  function draw() {
    const context = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const centerX = width / 2;
    const centerY = height / 2 + 18 * ratio;
    const radius = Math.min(width, height) * 0.28;

    context.clearRect(0, 0, width, height);
    context.save();
    context.lineWidth = 1.2 * ratio;
    context.strokeStyle = "rgba(244, 241, 232, 0.34)";

    context.beginPath();
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    context.stroke();

    for (let i = -2; i <= 2; i += 1) {
      context.beginPath();
      context.ellipse(centerX, centerY, radius, Math.abs(radius * i * 0.18), 0, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.ellipse(centerX, centerY, Math.abs(radius * i * 0.18), radius, 0, 0, Math.PI * 2);
      context.stroke();
    }

    const points = {
      Ni: [0, -0.82, 0.1],
      Ne: [0.78, -0.28, 0.18],
      Si: [-0.72, -0.1, -0.16],
      Se: [0.66, 0.14, -0.2],
      Ti: [-0.4, 0.56, 0.14],
      Te: [0.42, 0.56, -0.08],
      Fi: [-0.62, 0.3, 0.22],
      Fe: [0.2, 0.78, 0.08],
    };

    Object.entries(points).forEach(([key, point]) => {
      const projected = project(point, radius, centerX, centerY);
      const isActive = selectedType && stacks[selectedType].includes(key);
      context.globalAlpha = isActive ? 1 : projected.alpha;
      context.fillStyle = isActive ? "#f4f1e8" : "rgba(244, 241, 232, 0.78)";
      context.beginPath();
      context.arc(projected.x, projected.y, (isActive ? 8 : 5) * ratio, 0, Math.PI * 2);
      context.fill();
      context.font = `900 ${14 * ratio}px sans-serif`;
      context.fillText(key, projected.x + 12 * ratio, projected.y + 4 * ratio);
    });

    if (selectedType) {
      context.globalAlpha = 0.92;
      context.strokeStyle = "#f4f1e8";
      context.lineWidth = 2 * ratio;
      context.beginPath();
      stacks[selectedType].forEach((key, index) => {
        const pointMap = {
          Ni: [0, -0.82, 0.1],
          Ne: [0.78, -0.28, 0.18],
          Si: [-0.72, -0.1, -0.16],
          Se: [0.66, 0.14, -0.2],
          Ti: [-0.4, 0.56, 0.14],
          Te: [0.42, 0.56, -0.08],
          Fi: [-0.62, 0.3, 0.22],
          Fe: [0.2, 0.78, 0.08],
        };
        const point = project(pointMap[key], radius, centerX, centerY);
        if (index === 0) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
      });
      context.stroke();
    }

    context.restore();
  }

  function selectType(type) {
    selectedType = type;
    const stack = stacks[type];
    const [dominant] = stack;
    const [name, axis, quadrant] = functions[dominant];

    if (functionPanel) functionPanel.hidden = false;
    functionName.textContent = `${type}：${dominant} ${name}`;
    functionAxis.textContent = stack.join(" → ");
    functionDescription.textContent = `${type} 的荣格八维顺序是 ${stack.join(" → ")}。`;
    functionDirection.textContent = axis;
    functionQuadrant.textContent = quadrant;
    functionDetails.innerHTML = stack
      .map((key, index) => `<div><span>第 ${index + 1} 功能</span><strong>${key}</strong></div>`)
      .join("");
    typePathText.innerHTML = `<strong>${type}：${stack.join(" → ")}</strong><em>阴影：${stack.map((key) => ({ Ne: "Ni", Ni: "Ne", Se: "Si", Si: "Se", Te: "Ti", Ti: "Te", Fe: "Fi", Fi: "Fe" })[key]).join(" → ")}</em><span>这是目前选中的 MBTI 八维顺序。</span>`;

    document.querySelectorAll(".type-grid button").forEach((button) => {
      button.classList.toggle("is-active", button.textContent === type);
    });
    document.querySelectorAll("[data-type-stack]").forEach((row) => {
      row.classList.toggle("is-active", row.dataset.typeStack === type);
    });
    draw();
  }

  Object.keys(stacks).forEach((type) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = type;
    button.addEventListener("click", () => selectType(type));
    typeGrid.appendChild(button);
  });

  groups.forEach(([title, types]) => {
    const group = document.createElement("section");
    group.className = "type-stack-group";
    const heading = document.createElement("h4");
    heading.textContent = title;
    group.appendChild(heading);
    types.forEach((type) => {
      const row = document.createElement("button");
      row.type = "button";
      row.dataset.typeStack = type;
      row.innerHTML = `<span>${type}</span><strong>${stacks[type].join(" → ")}</strong>`;
      row.addEventListener("click", () => selectType(type));
      group.appendChild(row);
    });
    typeStackGroups.appendChild(group);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (event.buttons !== 1) return;
    angle += event.movementX * 0.008;
    draw();
  });

  window.addEventListener("resize", resize);
  resize();
  selectType("INTP");
}

