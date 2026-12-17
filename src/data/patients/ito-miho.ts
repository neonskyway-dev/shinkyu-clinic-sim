import type { Patient } from '../../types/patient';

/** 頭痛・寝不足（不規則な勤務）の患者。登場人物・内容はすべて架空のものです。 */
export const itoMiho: Patient = {
  id: 'ito-miho',
  name: '伊藤 美帆',
  kana: 'いとう みほ',
  age: 28,
  gender: '女性',
  appearance: { skin: '#f1d3bb', hair: '#5a3b2a', hairStyle: 'bun', clothes: '#d7b6b0' },
  occupation: '看護師（夜勤あり）',
  personality: '責任感が強く、人の世話は得意だが、自分の不調は後回しにする。',
  careEvents: ['sleep', 'cold'],
  symptom: '頭痛（夜勤の後半〜夕方）、寝不足、首の張り',
  visitReason: '夜勤のある勤務で頭痛と寝不足が続き、同僚に勧められて来院した。',
  greeting: [
    { text: 'よろしくお願いします……。夜勤明けなので、顔色が悪くてすみません。', manner: 'あくびをこらえて' },
    { text: '頭が痛い日が増えて、寝ても疲れが取れないんです。' },
  ],
  farewell: [
    { text: '患者さんに言うようなことを、自分にはできてなかったんですね。', manner: '小さく笑って' },
    { text: 'できることから、やってみます。ありがとうございました。' },
  ],
  initialFacts: ['f_chief'],
  requiredFacts: ['f_onset', 'f_pattern', 'f_daily'],
  facts: [
    { id: 'f_chief', field: 'chiefComplaint', text: '頭痛（締めつけられる感じ）と寝不足' },
    { id: 'f_onset', field: 'onset', text: '約4か月前から。夜勤が増えた時期から悪化' },
    { id: 'f_location', field: 'location', text: '後頭部〜こめかみ。首から肩の張りを伴う' },
    { id: 'f_pattern', field: 'pattern', text: '夜勤の後半〜夕方に強まる。休みの日は軽い。ズキズキではなく締めつけ感' },
    { id: 'f_red', field: 'accompanying', text: '突然の激しい頭痛、手足のしびれ、ろれつの乱れ、物が二重に見えることはない' },
    { id: 'f_daily', field: 'dailyImpact', text: '勤務中に集中が切れる。勤務明けに眠れず、寝つきも悪い' },
    { id: 'f_eye', field: 'lifestyle', text: '電子カルテなど画面を見る時間が長く、目が疲れる' },
    { id: 'f_rhythm', field: 'lifestyle', text: '夜勤と日勤が不規則。睡眠は日によって3〜6時間' },
    { id: 'f_caffeine', field: 'lifestyle', text: 'コーヒーやエナジードリンクを1日4杯ほど。食事の時間も不規則' },
    { id: 'f_history', field: 'history', text: '頭痛薬を週に3〜4回飲んでいる。病院は未受診' },
    { id: 'f_hope', field: 'expectation', text: '夜勤を続けながら、頭痛薬に頼りすぎない生活にしたい' },
  ],
  questions: [
    {
      id: 'q_onset',
      prompt: 'いつから症状がありますか？',
      answer: [
        { text: '4か月くらい前からです。' },
        { text: '人が足りなくて夜勤が増えてから、急にひどくなりました。' },
      ],
      reveals: ['f_onset'],
    },
    {
      id: 'q_pattern',
      prompt: 'どのようなときに違和感がありますか？',
      answer: [
        { text: '夜勤の後半、明け方が近づくと頭が締めつけられるみたいになります。' },
        { text: '休みの日は、わりと平気なんです。ズキズキじゃなくて、帽子をきつくかぶったような感じですね。' },
      ],
      reveals: ['f_pattern'],
    },
    {
      id: 'q_daily',
      prompt: '日常生活で困っていることはありますか？',
      answer: [
        { text: '仕事中に集中が切れるのが、一番怖いです。患者さんに関わる仕事なので。', manner: '真剣な顔で' },
        { text: '夜勤明けは、疲れてるのに眠れなくて。寝つきも悪いです。' },
      ],
      reveals: ['f_daily'],
    },
    {
      id: 'q_location',
      prompt: '頭痛は、頭のどのあたりに出ますか？',
      answer: [
        { text: '後ろのほうから、こめかみにかけてです。', manner: '後頭部に手を当てて' },
        { text: '首と肩もガチガチで、頭痛と一緒にひどくなります。' },
      ],
      reveals: ['f_location'],
    },
    {
      id: 'q_history',
      prompt: 'これまでに病院を受診したり、何か対処したりしましたか？',
      answer: [
        { text: '病院には行ってないです。仕事柄、市販の頭痛薬で何とかしてました。' },
        { text: '週に3、4回は飲んでるかもしれません。……多いですよね。', manner: '目をそらして' },
      ],
      reveals: ['f_history'],
    },
    {
      id: 'q_red',
      prompt: '突然の激しい頭痛や、手足のしびれ、ろれつが回らない、ものが二重に見えるなどはありませんか？',
      requiresFacts: ['f_location'],
      answer: [
        { text: 'それはないです。いつも似たような頭痛で、急にガツンと来たことはありません。', manner: '看護師の顔になって' },
        { text: '手足のしびれや、言葉が出にくいとかもないです。' },
      ],
      reveals: ['f_red'],
    },
    {
      id: 'q_rhythm',
      prompt: '勤務の時間帯や、睡眠のとり方を教えてください。',
      requiresFacts: ['f_daily'],
      answer: [
        { text: '夜勤と日勤が入り混じってて、リズムがバラバラです。' },
        { text: '寝られても3時間とか。日によって、6時間のときもありますけど。' },
      ],
      reveals: ['f_rhythm'],
    },
    {
      id: 'q_eye',
      prompt: 'パソコンや画面を見る時間は長いですか？',
      requiresFacts: ['f_pattern'],
      answer: [
        { text: '電子カルテをずっと見てますし、休憩中もスマホを見ちゃいます。' },
        { text: '目も疲れて、画面を見たあとに頭がズーンとなる日もあります。' },
      ],
      reveals: ['f_eye'],
    },
    {
      id: 'q_caffeine',
      prompt: '飲み物や食事の習慣を教えてください。',
      requiresFacts: ['f_rhythm'],
      answer: [
        { text: '眠気覚ましに、コーヒーやエナジードリンクを1日4杯くらい飲んでます。', manner: '少し気まずそうに' },
        { text: '食事も、時間が取れなくて、バラバラですね。' },
      ],
      reveals: ['f_caffeine'],
    },
    {
      id: 'q_hope',
      prompt: '当院に通われて、どのような状態になれたら嬉しいですか？',
      requiresFacts: ['f_onset', 'f_daily'],
      answer: [
        { text: '夜勤は続けないといけないので……薬に頼りすぎずに、過ごせるようになりたいです。' },
      ],
      reveals: ['f_hope'],
    },
  ],
  analysis: {
    maxFindings: 3,
    keyFindings: ['f_pattern', 'f_rhythm', 'f_history'],
    hypotheses: [
      {
        id: 'h_rhythm',
        label: '不規則な生活リズムと、首・肩の緊張が重なって起きている頭痛',
        description: '睡眠や勤務のリズムと、痛みの出方に注目した見立て。',
        verdict: 'best',
        feedback:
          '夜勤の後半に強まり、休みの日は軽いという経過と、不規則な睡眠、首や肩の張りがよく合います。頭痛薬を頻繁に使っている点は、医療機関での相談が望まれます。',
      },
      {
        id: 'h_neck',
        label: '画面を見続ける姿勢による、首・肩の疲れが中心',
        description: '画面を見る時間の長さに注目した見立て。',
        verdict: 'plausible',
        feedback:
          '画面を見る姿勢は一因として考えられます。ただ、夜勤の時間帯や睡眠の乱れという、より大きな要因が説明されていません。',
      },
      {
        id: 'h_urgent',
        label: '脳の病気が隠れていて、緊急に検査が必要',
        description: '重い病気の可能性を最優先に考える見立て。',
        verdict: 'unsupported',
        feedback:
          '突然の激しい頭痛や、しびれ、言葉の乱れなどはなく、いつもと似た頭痛です。今の情報からは根拠が乏しい見立てです。ただし、そうした症状が出たらすぐに受診を勧める準備は必要です。',
      },
      {
        id: 'h_cold',
        label: '体質的な冷えが、おもな原因',
        description: '冷えを中心に考える見立て。',
        verdict: 'unsupported',
        feedback: '冷えに関する情報は出ておらず、勤務リズムと痛みが強く結びついています。根拠が乏しい見立てです。',
      },
    ],
  },
  treatment: {
    maxAdvice: 2,
    plans: [
      {
        id: 'p_rhythm',
        label: '首・肩まわりを整えながら、睡眠や生活リズムも含めて全体を見る',
        description: '勤務の不規則さを踏まえた方針。',
        points: 40,
        feedback: '痛みの場所だけでなく、睡眠や勤務のリズムまで見ているので、今回の見立てによく合っています。',
      },
      {
        id: 'p_relax',
        label: '刺激をおさえ、リラックスを優先して眠れる状態を目指す',
        description: '休息を中心にした穏やかな方針。',
        points: 30,
        feedback: '眠りの面には良い方針ですが、首や肩の緊張へのアプローチがやや足りませんでした。',
      },
      {
        id: 'p_neck',
        label: '首・肩・頭まわりに絞って施術する',
        description: '痛む部位に絞った方針。',
        points: 25,
        feedback: '張りには応えられますが、勤務リズムという原因には触れていません。',
      },
      {
        id: 'p_strong',
        label: '頭痛が強い日に合わせて、すぐ効くように強めに行う',
        description: '即効性を優先する方針。',
        points: 5,
        feedback: '疲れている体に強い刺激は負担です。かえって夜勤に響くおそれがあります。',
      },
    ],
    communications: [
      {
        id: 'c_empathy',
        label: '夜勤の大変さに共感し、できそうなことを一緒に考える',
        description: '現場の事情を理解する声かけ。',
        points: 30,
        feedback: '人の世話ばかりで自分を後回しにしがちな方には、まず大変さを認めてもらえることが大切です。',
      },
      {
        id: 'c_explain',
        label: '頭痛の仕組みを、医学的に整理して詳しく説明する',
        description: '理論的に説明する声かけ。',
        points: 20,
        feedback: '看護師である本人は理解できますが、気持ちを受け止める時間が足りませんでした。',
      },
      {
        id: 'c_order',
        label: '「夜勤を減らしなさい」と、生活を変えるよう強く勧める',
        description: '生活の変更を強く求める声かけ。',
        points: 10,
        feedback: '夜勤は人手不足で本人の意思だけでは変えられないため、追い詰めてしまいます。',
      },
      {
        id: 'c_brief',
        label: '勤務の合間に来たようなので、手短に済ませる',
        description: '時間を優先する声かけ。',
        points: 10,
        feedback: '話す時間が短いと、薬の量のような大切なことを聞き逃してしまいます。',
      },
    ],
    advices: [
      {
        id: 'a_doctor',
        label: '頭痛薬を頻繁に使っているので、一度医療機関で相談する',
        description: '薬の使用頻度を踏まえた、安全面の助言。',
        points: 15,
        feedback: '頭痛薬を週に何度も使っている方に、医療機関での相談を勧めるのは大切です。',
      },
      {
        id: 'a_sleep',
        label: '夜勤の前後に仮眠をとり、眠る環境（暗さ・静けさ）を整える',
        description: '睡眠の質を高める助言。',
        points: 15,
        feedback: '勤務リズムを変えられなくても取り組める、原因に直接つながる助言です。',
      },
      {
        id: 'a_caffeine',
        label: 'カフェインは勤務の後半を避けて、量を減らす',
        description: '飲み物の習慣への助言。',
        points: 10,
        feedback: '睡眠の質に関わる大切な点ですが、まずは受診の相談と睡眠環境の改善を伝えたいところです。',
      },
      {
        id: 'a_screen',
        label: '画面を見る合間に、目を休めて首を回す',
        description: '画面作業の合間の助言。',
        points: 10,
        feedback: '取り組みやすい助言ですが、中心的な原因（生活リズム）への対策を先に伝えたいところです。',
      },
      {
        id: 'a_pill',
        label: '頭痛が出る前に、予防のため頭痛薬を多めに飲んでおく',
        description: '薬を増やす助言。',
        points: -10,
        feedback: '薬をすでに頻繁に使っている方に、薬を増やすよう勧めるのは危険です。',
      },
    ],
    reactions: {
      high: [
        { text: '頭が、すごく軽いです……。', manner: 'ゆっくり首を回して' },
        { text: '先生に言われた通り、一度ちゃんと病院でも相談してみます。' },
      ],
      mid: [
        { text: '少し楽になりました。', manner: '首をさすりながら' },
        { text: 'また、夜勤明けにでも来ますね。' },
      ],
      low: [
        { text: 'うーん、あんまり変わらないかも……。', manner: '申し訳なさそうに' },
        { text: '今日はありがとうございました。' },
      ],
    },
    followUp: {
      high: '1週間後に再診。睡眠の工夫の実践状況と、医療機関での相談の有無を確認する。',
      mid: '次回は、頭痛薬の使用頻度を再確認し、受診の相談をもう一度勧める。',
      low: '施術の方針と声かけを見直す。薬の使用頻度が高いため、受診の勧めを最優先にする。',
    },
    reviews: {
      high: '夜勤の大変さをわかってくれて、すごく話しやすかったです。頭痛も楽になり、病院にも相談するつもりです。',
      mid: '丁寧に診てくれました。夜勤明けにまた来ようと思います。',
      low: '時間が合わず、あまり変化を感じられませんでした。',
    },
  },
  checkupLines: {
    better: [
      [{ text: '頭痛の日が、だいぶ減りました。', manner: '前より明るい顔で' }, { text: '夜勤明けも、前より眠れるようになってきて。' }],
      [{ text: '教えてもらった寝る前の過ごし方、続けてます。', manner: 'うれしそうに' }, { text: '同僚にも、顔色がいいねって言われました。' }],
    ],
    same: [
      [{ text: 'よくなったり、戻ったりの繰り返しですね。', manner: '首をさすりながら' }],
      [{ text: '相変わらず、という感じです。', manner: 'あくびをこらえて' }, { text: '悪くなってはいないと思います。' }],
    ],
    worse: [
      [{ text: '実は、いつもと違う頭痛があって……。', manner: '不安そうに' }, { text: '急に強く痛んで、吐き気もしたんです。' }],
      [{ text: 'このところ、頭痛が毎日になってきて。', manner: '力なく' }, { text: '物が二重に見えることもあって、ちょっと怖いんです。' }],
    ],
    masked: [
      [{ text: '大丈夫です、慣れてますから。', manner: '笑顔をつくって' }],
      [{ text: '私より、もっとつらい患者さんがいますし……。', manner: '少しうつむいて' }, { text: 'まあまあです。' }],
    ],
  },
  checkupAnswers: {
    kept: [{ text: 'はい、夜勤明けは寝る前にスマホを見ないようにしています。', manner: 'うなずいて' }],
    notKept: [{ text: 'それが……帰ると、ついスマホを見ちゃって。', manner: '気まずそうに' }],
    load: [{ text: 'シフトが詰まっていて、夜勤が続いているんです。', manner: 'あくびをこらえて' }],
  },

};
