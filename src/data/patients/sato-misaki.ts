import type { Patient } from '../../types/patient';

/** 最初の患者。登場人物・内容はすべて架空のものです。 */
export const satoMisaki: Patient = {
  id: 'sato-misaki',
  name: '佐藤 美咲',
  kana: 'さとう みさき',
  age: 34,
  gender: '女性',
  appearance: { skin: '#f3d9c3', hair: '#3b2a22', hairStyle: 'bob', clothes: '#9fb3a5' },
  occupation: '会社員（経理事務）',
  personality: '几帳面で真面目。遠慮がちで、自分のつらさを控えめに話す傾向がある。',
  careEvents: ['nervous', 'cold'],
  symptom: '首から肩にかけてのこわばり、重だるさ',
  visitReason: '繁忙期に入って肩の重さが増し、同僚に勧められて初めて鍼灸院に来た。',
  greeting: [
    { text: '失礼します……佐藤です。今日はよろしくお願いします。', manner: '少し緊張した様子で' },
    { text: '鍼灸院って初めてで。肩がずっと重くて、同僚に勧められて来ました。' },
  ],
  farewell: [
    { text: 'こんなに詳しく聞いてもらえたの、初めてかもしれません。', manner: '少し表情がやわらいで' },
    { text: 'ありがとうございました。' },
  ],
  initialFacts: ['f_chief'],
  requiredFacts: ['f_onset', 'f_pattern', 'f_daily'],
  facts: [
    { id: 'f_chief', field: 'chiefComplaint', text: '首から肩にかけてのこわばり・重だるさ' },
    { id: 'f_onset', field: 'onset', text: '約半年前から。決算期（3か月前）以降に悪化' },
    { id: 'f_location', field: 'location', text: '首の付け根〜右肩。右側が強い' },
    { id: 'f_pattern', field: 'pattern', text: '夕方、長時間のパソコン作業の後に強まる。朝や休日は軽い' },
    { id: 'f_daily', field: 'dailyImpact', text: '寝つきが悪い。仕事中に集中が途切れやすい' },
    { id: 'f_sleep', field: 'dailyImpact', text: '夜中に一度目が覚めることが多い' },
    { id: 'f_head', field: 'accompanying', text: '夕方に頭が重くなる。めまい・しびれはなし' },
    { id: 'f_desk', field: 'lifestyle', text: 'ノートPCで1日8時間以上作業。昼休みも席で過ごしがち' },
    { id: 'f_exercise', field: 'lifestyle', text: '運動習慣はほぼない。通勤は電車で片道40分' },
    { id: 'f_history', field: 'history', text: '整形外科を受診し画像検査で異常なし。湿布で様子見' },
    { id: 'f_hope', field: 'expectation', text: '繁忙期でも仕事に集中できる状態になりたい' },
  ],
  questions: [
    {
      id: 'q_onset',
      prompt: 'いつから症状がありますか？',
      answer: [
        { text: '半年くらい前からです。', manner: '少し考えて' },
        { text: 'でも、ひどくなったのは決算の時期に入ってから……3か月くらい前ですね。' },
      ],
      reveals: ['f_onset'],
    },
    {
      id: 'q_pattern',
      prompt: 'どのようなときに違和感がありますか？',
      answer: [
        { text: '夕方になると一番つらいです。パソコンを何時間も見ていると、肩に石が乗ってるみたいで。' },
        { text: '朝とか、休みの日はわりと平気なんですけど。' },
      ],
      reveals: ['f_pattern'],
    },
    {
      id: 'q_daily',
      prompt: '日常生活で困っていることはありますか？',
      answer: [
        { text: '夜、なかなか寝つけないことが増えました。', manner: '言いにくそうに' },
        { text: '仕事中も肩が気になって、集中が切れちゃうんです。数字を見る仕事なので、ちょっと困ってて。' },
      ],
      reveals: ['f_daily'],
    },
    {
      id: 'q_location',
      prompt: 'つらいのは、具体的にどのあたりですか？',
      answer: [
        { text: 'このへん……首の付け根から、右の肩にかけてです。', manner: '右肩に手を当てながら' },
        { text: '左より右のほうが重い気がします。' },
      ],
      reveals: ['f_location'],
    },
    {
      id: 'q_history',
      prompt: 'これまでに病院を受診したり、何か対処したりしましたか？',
      answer: [
        { text: '一度、整形外科で診てもらいました。検査では特に異常はないと言われて。' },
        { text: 'それからは湿布を貼って様子を見てます。' },
      ],
      reveals: ['f_history'],
    },
    {
      id: 'q_sleep',
      prompt: '眠りについて、もう少し詳しく教えてください。',
      requiresFacts: ['f_daily'],
      answer: [
        { text: '寝つくまでに時間がかかって、夜中にも一回は目が覚めちゃいます。' },
        { text: '朝起きても、疲れが抜けてない感じがあって。' },
      ],
      reveals: ['f_sleep'],
    },
    {
      id: 'q_desk',
      prompt: '普段はどのような環境でお仕事をされていますか？',
      requiresFacts: ['f_pattern'],
      answer: [
        { text: 'ノートパソコンで、1日8時間以上は画面を見てます。' },
        { text: 'お昼も席で食べながら作業しちゃうことが多くて……よくないですよね。', manner: '苦笑いして' },
      ],
      reveals: ['f_desk'],
    },
    {
      id: 'q_head',
      prompt: '頭痛やめまい、手のしびれなど、ほかに気になる不調はありますか？',
      requiresFacts: ['f_location'],
      answer: [
        { text: 'しびれやめまいはないです。' },
        { text: 'あ、でも夕方になると頭が重くなることはあります。肩がつらい日ほど、そうかも。' },
      ],
      reveals: ['f_head'],
    },
    {
      id: 'q_exercise',
      prompt: '運動や、体を動かす習慣はありますか？',
      requiresFacts: ['f_desk'],
      answer: [
        { text: 'ほとんどしてないです……。通勤で電車に40分乗るくらいで。' },
      ],
      reveals: ['f_exercise'],
    },
    {
      id: 'q_hope',
      prompt: '当院に通われて、どのような状態になれたら嬉しいですか？',
      requiresFacts: ['f_onset', 'f_daily'],
      answer: [
        { text: 'まだ繁忙期が続くので、せめて仕事中は肩を気にせず集中できたらいいなって。', manner: '少し間を置いて' },
      ],
      reveals: ['f_hope'],
    },
  ],
  analysis: {
    maxFindings: 3,
    keyFindings: ['f_onset', 'f_pattern', 'f_desk'],
    hypotheses: [
      {
        id: 'h_posture',
        label: '長時間の同じ姿勢による、首・肩まわりの疲れの蓄積',
        description: 'パソコン作業の多さと、夕方に強まる経過に合う見立て。',
        verdict: 'best',
        feedback:
          '夕方・パソコン作業の後に強まり、休日は軽いという経過が、作業姿勢による負担とよく合います。繁忙期で作業時間が延びた時期に悪化している点も一致します。',
      },
      {
        id: 'h_stress',
        label: '繁忙期のストレスと睡眠不足が、おもな原因',
        description: '寝つきの悪さと、忙しい時期の悪化に注目した見立て。',
        verdict: 'plausible',
        feedback:
          '睡眠やストレスは症状を長引かせる一因として考えられます。ただ、「夕方・作業後に強まる」という特徴までは説明しきれません。作業環境の面も合わせて見る必要があります。',
      },
      {
        id: 'h_serious',
        label: '神経や内臓の病気が隠れていて、緊急に受診が必要',
        description: '重い病気の可能性を最優先に考える見立て。',
        verdict: 'unsupported',
        feedback:
          '整形外科で画像検査に異常がなく、しびれやめまいもありません。今の情報からは根拠が乏しい見立てです。ただし、症状が変わったときは医療機関への受診を勧める姿勢は大切です。',
      },
      {
        id: 'h_age',
        label: '年齢による体の変化が、おもな原因',
        description: '加齢に伴う変化を中心に考える見立て。',
        verdict: 'unsupported',
        feedback:
          '34歳で、経過も作業の忙しさと強く結びついています。年齢を主な原因とするには根拠が足りません。',
      },
    ],
  },
  treatment: {
    maxAdvice: 2,
    plans: [
      {
        id: 'p_balance',
        label: '首・肩まわりを中心に、全身のバランスも見ながら整える',
        description: '座り作業の負担が体全体にかかっていることを踏まえた方針。',
        points: 40,
        feedback: 'つらい部位だけでなく、作業姿勢による全身の負担も見ている点が、今回の見立てに合っています。',
      },
      {
        id: 'p_light',
        label: '刺激をおさえた軽めの内容で、初回は様子を見る',
        description: '初めての来院であることを重視した、慎重な方針。',
        points: 30,
        feedback: '初めての患者さんには安心感のある進め方です。ただ、症状の程度に対しては少し控えめでした。',
      },
      {
        id: 'p_local',
        label: 'つらい右肩に絞って、短時間で集中的に行う',
        description: '時間をかけず、部位を絞る方針。',
        points: 20,
        feedback: '目の前のつらさには応えられますが、原因になっている作業環境や全身の状態には触れていません。',
      },
      {
        id: 'p_strong',
        label: '早く良くなるよう、強めの刺激で一気に行う',
        description: '短期間での改善を優先する方針。',
        points: 5,
        feedback: '初めての来院で緊張している患者さんには負担が大きい方針です。安全と安心を優先しましょう。',
      },
    ],
    communications: [
      {
        id: 'c_polite',
        label: '流れを先に説明し、途中で様子を確認しながら進める',
        description: '初めてで不安な患者さんに合わせた声かけ。',
        points: 30,
        feedback: '几帳面で遠慮がちな佐藤さんには、見通しを伝えて確認しながら進めるのが最も安心できます。',
      },
      {
        id: 'c_listen',
        label: 'もう一度悩みを聞き、共感してから説明する',
        description: '気持ちに寄り添う声かけ。',
        points: 20,
        feedback: '話を聞いてもらえた安心感はありましたが、施術の流れの説明がやや不足していました。',
      },
      {
        id: 'c_brief',
        label: '時間を節約するため、手短に進める',
        description: '説明を最小限にする声かけ。',
        points: 10,
        feedback: '遠慮がちな患者さんは不安を口にしにくく、「聞けないまま終わった」と感じさせてしまいます。',
      },
      {
        id: 'c_jargon',
        label: '専門用語を使って、正確に詳しく説明する',
        description: '用語を中心にした説明。',
        points: 10,
        feedback: '正確でも、初めての患者さんには伝わりにくく、かえって緊張させてしまいました。',
      },
    ],
    advices: [
      {
        id: 'a_break',
        label: '1時間に1回は席を立って、体を動かす',
        description: '長時間の同じ姿勢を区切る助言。',
        points: 15,
        feedback: '夕方に強まる症状の原因（同じ姿勢の長さ）に直接つながる、実行しやすい助言です。',
      },
      {
        id: 'a_lunch',
        label: 'お昼休みは席を離れて、外の空気を吸う',
        description: '昼休みも席で過ごしがちな生活への助言。',
        points: 15,
        feedback: '昼休みも席で過ごしているという情報を活かした助言で、無理なく始められます。',
      },
      {
        id: 'a_medcheck',
        label: 'しびれや強い痛みなど変化があれば、早めに医療機関へ相談する',
        description: '症状が変わったときの安全面の助言。',
        points: 15,
        feedback: '施術の範囲を超える変化があったときの行動を伝えておくのは、安全のためにとても大切です。',
      },
      {
        id: 'a_sleep',
        label: '寝る前の画面を控え、就寝時刻をそろえる',
        description: '寝つきの悪さに向けた助言。',
        points: 10,
        feedback: '睡眠の面には良い助言ですが、肩の症状の中心的な原因には直接つながりません。',
      },
      {
        id: 'a_endure',
        label: '繁忙期のあいだは、つらくても我慢して作業を続ける',
        description: '今の働き方を変えない助言。',
        points: -10,
        feedback: '症状の原因となっている働き方を続けるよう勧めてしまい、改善を妨げる助言でした。',
      },
    ],
    reactions: {
      high: [
        { text: 'あ、軽い……。こんなに違うんですね。', manner: '肩をゆっくり回して' },
        { text: '説明してもらえたから、安心して受けられました。また来たいです。' },
      ],
      mid: [
        { text: '少し楽になった気がします。', manner: '首をかしげながら' },
        { text: 'もう少し様子を見て、また来るか決めますね。' },
      ],
      low: [
        { text: 'うーん……あまり変わらないかもしれません。', manner: '申し訳なさそうに' },
        { text: '今日はありがとうございました。' },
      ],
    },
    followUp: {
      high: '1週間後に再診。経過を確認しつつ、生活面の助言の実践状況を聞く。',
      mid: '次回は、説明の仕方と助言の内容を見直して臨む。',
      low: '施術の方針と声かけを、見立てと患者さんの性格に合わせて見直す必要がある。',
    },
    reviews: {
      high: '初めてで緊張していましたが、流れを説明してくれて安心できました。肩がとても軽くなりました。',
      mid: '丁寧な院でした。もう少し通って様子を見たいです。',
      low: '期待していたほどの変化は感じられませんでした。',
    },
  },
  checkupLines: {
    better: [
      [{ text: '前回のあと、肩がずいぶん軽くなりました。', manner: 'ほっとした表情で' }, { text: '教えてもらった休憩も、なるべく取るようにしています。' }],
      [{ text: '最近は、夕方になってもあまり重くならないんです。', manner: '少しうれしそうに' }, { text: '夜も前より寝つけるようになりました。' }],
    ],
    same: [
      [{ text: 'よくなったような、変わらないような……。', manner: '少し考えて' }, { text: '悪くはなっていないと思うんですけど。' }],
      [{ text: '楽なのはその日だけで、また重くなってしまって……。', manner: '申し訳なさそうに' }],
    ],
    worse: [
      [{ text: '実は、前より肩がつらくなってしまって……。', manner: '言いにくそうに' }, { text: '最近は右手の指先が、ときどきしびれるんです。' }],
      [{ text: 'このところ頭痛もするようになってきて。', manner: '不安そうに' }, { text: '夜中に痛みで目が覚めることもあって、心配なんです。' }],
    ],
    masked: [
      [{ text: 'おかげさまで、まあまあです。', manner: '控えめに' }, { text: '……たぶん、大丈夫だと思います。' }],
      [{ text: 'はい、なんとか……。', manner: '小さくうなずいて' }, { text: '先生にお任せします。' }],
    ],
  },
  checkupAnswers: {
    kept: [{ text: 'はい、1時間に1回は立つようにしています。', manner: 'まじめな顔で' }],
    notKept: [{ text: 'それが……決算の資料に追われて、すっかり忘れてしまって。', manner: '申し訳なさそうに' }],
    load: [{ text: '決算の時期がまだ続いていて、残業が増えているんです。', manner: 'ため息まじりに' }],
  },

};
