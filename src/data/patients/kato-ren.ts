import type { Patient } from '../../types/patient';

/** 繰り返す足首の捻挫（高校生）の患者。登場人物・内容はすべて架空のものです。 */
export const katoRen: Patient = {
  id: 'kato-ren',
  name: '加藤 蓮',
  kana: 'かとう れん',
  age: 17,
  gender: '男性',
  appearance: { skin: '#e8c3a0', hair: '#231c19', hairStyle: 'short', clothes: '#8aa0b8' },
  occupation: '高校2年生（バスケットボール部）',
  personality: '負けず嫌いで明るい。痛みを隠して練習を続けてしまい、休むのが苦手。',
  careEvents: ['nervous', 'time'],
  symptom: '右足首の痛みと、ぐらつく感じ（捻挫を繰り返している）',
  visitReason: '部活で足首を何度も捻挫し、大会前にどうしても良くしたいと、母親に付き添われて来院した。',
  greeting: [
    { text: 'お願いします！大会が来月なんで、早く治したくて！', manner: '足をかばいながら、元気よく' },
    { text: '（付き添いの母）この子、痛いって言わないんですよ。無理ばかりして……。' },
  ],
  farewell: [
    { text: 'ちゃんと休むのも練習のうち、か……わかりました。', manner: '少し照れながら' },
    { text: 'ありがとうございました！' },
  ],
  initialFacts: ['f_chief'],
  requiredFacts: ['f_onset', 'f_pattern', 'f_daily'],
  facts: [
    { id: 'f_chief', field: 'chiefComplaint', text: '右足首の痛みと、ぐらつく感じ' },
    { id: 'f_onset', field: 'onset', text: '約2か月前の試合で捻挫。その後も練習を続け、3回目の捻挫' },
    { id: 'f_location', field: 'location', text: '右足首の外側' },
    { id: 'f_pattern', field: 'pattern', text: 'ジャンプの着地、切り返し、走り始め。練習後に強まる' },
    { id: 'f_swell', field: 'accompanying', text: '足首の外側に軽い腫れ。体重をかけられないほどの痛み・強い変色はない' },
    { id: 'f_daily', field: 'dailyImpact', text: '階段でも不安がある。練習に集中できない' },
    { id: 'f_train', field: 'lifestyle', text: '週6日の練習。休みの日も自主練' },
    { id: 'f_shoes', field: 'lifestyle', text: 'シューズは1年以上同じ。足首のテーピングは自己流' },
    { id: 'f_history', field: 'history', text: '最初の捻挫のあと、病院には行かず、湿布と自己流のテーピングで練習を続けた' },
    { id: 'f_hope', field: 'expectation', text: '来月の大会に出たい。ただ、また捻挫するのは怖い' },
  ],
  questions: [
    {
      id: 'q_onset',
      prompt: 'いつから症状がありますか？',
      answer: [
        { text: '2か月前の試合で、最初にひねりました。' },
        { text: 'でも休まずに練習してたら、もう3回目です。', manner: '頭をかいて' },
      ],
      reveals: ['f_onset'],
    },
    {
      id: 'q_pattern',
      prompt: 'どのようなときに違和感がありますか？',
      answer: [
        { text: 'ジャンプして着地するときと、方向を切り返すときですね。' },
        { text: '走り出しもちょっと不安です。練習のあとは、ズキズキします。' },
      ],
      reveals: ['f_pattern'],
    },
    {
      id: 'q_daily',
      prompt: '日常生活で困っていることはありますか？',
      answer: [
        { text: '階段とかでも、またひねりそうで怖いです。' },
        { text: '練習中も、足首が気になって集中できなくて……。', manner: '悔しそうに' },
      ],
      reveals: ['f_daily'],
    },
    {
      id: 'q_location',
      prompt: '痛むのは、足首のどのあたりですか？',
      answer: [
        { text: '右の足首の、外側です。', manner: '足首を指さして' },
      ],
      reveals: ['f_location'],
    },
    {
      id: 'q_history',
      prompt: 'これまでに病院を受診したり、何か対処したりしましたか？',
      answer: [
        { text: '病院は行ってないです。湿布を貼って、テーピングして練習してました。' },
        { text: '（母）最初に行かせればよかったんですけど……。' },
      ],
      reveals: ['f_history'],
    },
    {
      id: 'q_swell',
      prompt: '腫れや、体重をかけられないほどの痛みはありませんか？',
      requiresFacts: ['f_location'],
      answer: [
        { text: '少し腫れてます。でも、歩けないほどじゃないです。' },
        { text: '色が変わってるとか、体重をかけられないとかは、ないです。' },
      ],
      reveals: ['f_swell'],
    },
    {
      id: 'q_train',
      prompt: '練習の頻度や、休みの日の過ごし方を教えてください。',
      requiresFacts: ['f_pattern'],
      answer: [
        { text: '部活は週6日です。休みの日も、自主練でシュート打ってます。', manner: '胸を張って' },
        { text: '休んだら、レギュラーを取られちゃうんで。' },
      ],
      reveals: ['f_train'],
    },
    {
      id: 'q_shoes',
      prompt: 'シューズやテーピングは、どうしていますか？',
      requiresFacts: ['f_pattern'],
      answer: [
        { text: 'シューズは、1年以上同じのを履いてます。' },
        { text: 'テーピングは、動画を見て自己流でやってます。' },
      ],
      reveals: ['f_shoes'],
    },
    {
      id: 'q_hope',
      prompt: '当院に通われて、どのような状態になれたら嬉しいですか？',
      requiresFacts: ['f_onset', 'f_daily'],
      answer: [
        { text: '来月の大会に、ちゃんと出たいです！', manner: '力強く' },
        { text: 'でも……また捻挫するのが怖いのも、本当です。' },
      ],
      reveals: ['f_hope'],
    },
  ],
  analysis: {
    maxFindings: 3,
    keyFindings: ['f_onset', 'f_history', 'f_train'],
    hypotheses: [
      {
        id: 'h_repeat',
        label: '捻挫のあとに十分休めず、不安定な足首で練習を続けたことによる、繰り返しの負担',
        description: '経過と、練習の続け方に注目した見立て。',
        verdict: 'best',
        feedback:
          '最初の捻挫のあとに、診てもらわず練習を続けたことで、足首が不安定なまま負担が重なったと考えられます。経過と練習の頻度が、よく合います。',
      },
      {
        id: 'h_shoes',
        label: '古いシューズや自己流のテーピングなど、道具の問題がおもな原因',
        description: '道具の状態に注目した見立て。',
        verdict: 'plausible',
        feedback:
          '道具の状態も影響する可能性があります。ただ、最初の捻挫のあとに十分な対応をしなかったという、より大きな要因が説明されていません。',
      },
      {
        id: 'h_ok',
        label: 'もう治っているので、気にしすぎ',
        description: '問題ないと考える見立て。',
        verdict: 'unsupported',
        feedback: '腫れが残り、3回も繰り返しています。「気にしすぎ」とするのは根拠が乏しく、危険な判断です。',
      },
      {
        id: 'h_urgent',
        label: '骨折など大きなけがが確実にあり、緊急に手術が必要',
        description: '重いけがを前提にする見立て。',
        verdict: 'unsupported',
        feedback:
          '体重をかけられない痛みや強い変色はなく、今の情報からは根拠が乏しい見立てです。ただし、画像で確認していないので、整形外科での確認を勧めることは大切です。',
      },
    ],
  },
  treatment: {
    maxAdvice: 2,
    plans: [
      {
        id: 'p_support',
        label: '足首まわりと、足全体・体幹のバランスを整え、無理のない範囲で行う',
        description: '繰り返しやすい状態への根本的な対応を意識した方針。',
        points: 40,
        feedback: '痛む場所だけでなく、足首が不安定になりやすい全体のバランスを見ている、適切な方針です。',
      },
      {
        id: 'p_rest',
        label: '練習を休む前提で、足首をいたわる施術を中心に行う',
        description: '休養を前提にした方針。',
        points: 20,
        feedback: '安全面には良い方針ですが、大会に出たい本人の気持ちを置き去りにすると、守ってもらえない可能性があります。',
      },
      {
        id: 'p_local',
        label: '痛む右足首に集中して施術する',
        description: '部位に絞った方針。',
        points: 25,
        feedback: '痛みには応えられますが、不安定になりやすい理由（全体のバランスや練習の仕方）には触れていません。',
      },
      {
        id: 'p_strong',
        label: '大会に間に合わせるため、毎日でも通ってもらい強めに行う',
        description: '短期間での回復を最優先にする方針。',
        points: 5,
        feedback: '若い人は無理をしがちです。回数や強さで急ぐより、安全に進めることを優先しましょう。',
      },
    ],
    communications: [
      {
        id: 'c_peer',
        label: '大会に出たい気持ちを尊重しつつ、本人が納得できるよう一緒に計画を立てる',
        description: '本人の目標に寄り添う声かけ。',
        points: 30,
        feedback: '負けず嫌いの本人には、目標を認めたうえで一緒に考えるほうが、無理をやめる気持ちにつながります。',
      },
      {
        id: 'c_parent',
        label: '付き添いの母親にだけ説明して進める',
        description: '保護者を中心にした声かけ。',
        points: 15,
        feedback: '保護者への説明も大切ですが、本人が置いていかれると、助言が自分ごとになりません。',
      },
      {
        id: 'c_scold',
        label: '無理して練習を続けたことを、強く叱る',
        description: '反省を促す声かけ。',
        points: 5,
        feedback: '叱ると、痛みを隠すようになってしまいます。痛みを話しやすい雰囲気が大切です。',
      },
      {
        id: 'c_brief',
        label: '元気なので、手短に済ませる',
        description: '時間を優先する声かけ。',
        points: 10,
        feedback: '元気に見えても、本人は不安を抱えています。話を聞く時間が必要でした。',
      },
    ],
    advices: [
      {
        id: 'a_medcheck',
        label: '一度、整形外科で足首の状態（骨や靱帯）を確認してもらう',
        description: '未受診で繰り返していることを踏まえた、安全面の助言。',
        points: 15,
        feedback: '画像などで確認していない繰り返す足首のけがには、必ず伝えたい大切な助言です。',
      },
      {
        id: 'a_plan',
        label: '大会までの練習量を調整し、痛い日は休む計画を立てる',
        description: '練習の仕方への助言。',
        points: 15,
        feedback: '大会に出たいという気持ちを活かしながら、無理を減らせる、本人に合った助言です。',
      },
      {
        id: 'a_tape',
        label: '足首の固定や靴を見直し、正しい使い方を相談する',
        description: '道具への助言。',
        points: 10,
        feedback: '役立つ助言ですが、まず受診と練習量の調整を伝えたいところです。',
      },
      {
        id: 'a_stop',
        label: '大会はあきらめて、バスケを続けるのをやめる',
        description: '競技をやめることを勧める助言。',
        points: -5,
        feedback: '本人の希望を無視した助言です。安全に続ける道を一緒に探しましょう。',
      },
      {
        id: 'a_push',
        label: '痛くても大会まで、今まで通り練習を続ける',
        description: '今のやり方を変えない助言。',
        points: -10,
        feedback: '繰り返す原因を放置する助言で、大きなけがにつながるおそれがあります。',
      },
    ],
    reactions: {
      high: [
        { text: 'ちゃんと病院にも行って、調整しながらやってみます！', manner: 'うなずいて' },
        { text: '先生、大会前にまた来てもいいですか。' },
      ],
      mid: [
        { text: '少し足首が楽になりました。', manner: '足首を回して' },
        { text: 'でも、練習は休みたくないなあ……。' },
      ],
      low: [
        { text: 'うーん……やっぱり大会には出たいです。', manner: '不満そうに' },
        { text: 'また来ます。' },
      ],
    },
    followUp: {
      high: '2週間後に再診。整形外科の受診状況と、練習量の調整を確認する。',
      mid: '次回は、受診を再度勧め、本人と一緒に大会までの計画を立てる。',
      low: '施術の方針と声かけを見直す。本人の目標を尊重しつつ、安全を最優先にする。',
    },
    reviews: {
      high: '大会に出たい気持ちをわかってくれて、無理しない方法を一緒に考えてもらえました。足首も安定しました！',
      mid: '足首は少し楽になりました。もう少し通ってみます。',
      low: '練習を休むように言われた気がして、ちょっと不満でした。',
    },
  },
  checkupLines: {
    better: [
      [{ text: '足首、だいぶ安定してきました！', manner: '元気よく' }, { text: '練習の量、ちゃんと守ってます。たぶん！' }],
      [{ text: '着地のときの、ぐらっとする感じが減りました！', manner: 'うれしそうに' }, { text: '大会、出られそうな気がします！' }],
    ],
    same: [
      [{ text: 'うーん、そんなに変わらないっすね。', manner: '少し不満そうに' }],
      [{ text: 'よくはなってると思うんですけど……。', manner: '目をそらして' }],
    ],
    worse: [
      [{ text: '実は、練習でまたひねっちゃって……。', manner: 'しゅんとして' }, { text: '今回は腫れがひかなくて、体重をかけると痛いんです。' }],
      [{ text: '足首が、前より腫れてる気がして。', manner: '足をかばいながら' }, { text: '（付き添いの母）歩き方もおかしいんです。' }],
    ],
    masked: [
      [{ text: '全然平気っす！ もう走れます！', manner: '元気よく' }, { text: '（付き添いの母）……本当に？' }],
      [{ text: '大丈夫です！ 大会、出られます！', manner: '胸を張って' }],
    ],
  },
  checkupAnswers: {
    kept: [{ text: '練習の量、ちゃんと守ってます！ テーピングもしてます！', manner: '元気よく' }],
    notKept: [{ text: '……正直、練習はけっこうやっちゃってます。', manner: '目をそらして' }],
    load: [{ text: '大会前で、練習試合が毎週あるんです。休めなくて。', manner: '悔しそうに' }],
  },

};
