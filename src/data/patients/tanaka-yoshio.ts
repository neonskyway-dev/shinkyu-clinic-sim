import type { Patient } from '../../types/patient';

/** 2人目の患者。登場人物・内容はすべて架空のものです。 */
export const tanakaYoshio: Patient = {
  id: 'tanaka-yoshio',
  name: '田中 義雄',
  kana: 'たなか よしお',
  age: 72,
  gender: '男性',
  appearance: { skin: '#e6c4a0', hair: '#b8b3ab', hairStyle: 'short', clothes: '#7f8ea3', glasses: true },
  occupation: '元大工（現在は年金暮らしで、畑仕事を続けている）',
  personality: '話好きで明るい。話が脱線しがちで、痛みは「大したことない」と軽く言う傾向がある。',
  careEvents: ['chatty', 'toilet'],
  symptom: '右膝の痛み、階段の上り下りのつらさ',
  visitReason: '畑仕事のあとに膝が痛み、孫との散歩にも行けなくなってきた。娘に勧められて初めて来院した。',
  greeting: [
    { text: 'いやあ、どうもどうも！田中です。', manner: '帽子を取って、にこやかに' },
    { text: '大したことないんだけどね、娘がうるさくて。膝がちょっとね。' },
  ],
  farewell: [
    { text: 'いやあ、こうして話を聞いてもらうと、気持ちも軽くなるもんだね。', manner: '満足そうに笑って' },
    { text: 'ありがとう、ありがとう。' },
  ],
  initialFacts: ['f_chief'],
  requiredFacts: ['f_onset', 'f_pattern', 'f_daily'],
  facts: [
    { id: 'f_chief', field: 'chiefComplaint', text: '右膝の痛み。階段の上り下りがつらい' },
    { id: 'f_onset', field: 'onset', text: '約3か月前から。畑の草取りが続いた後から' },
    { id: 'f_location', field: 'location', text: '右膝の内側〜お皿の周り' },
    { id: 'f_pattern', field: 'pattern', text: '階段の下り、立ち上がりの瞬間、畑でしゃがんだ後。朝は動き出しにこわばる' },
    { id: 'f_noswell', field: 'accompanying', text: '膝の腫れ・熱感はない' },
    { id: 'f_night', field: 'accompanying', text: '安静時・夜間の痛みはない' },
    { id: 'f_daily', field: 'dailyImpact', text: '階段で手すりが必要。孫との散歩を控えている' },
    { id: 'f_work', field: 'lifestyle', text: '週4日の畑仕事。しゃがむ作業が長い' },
    { id: 'f_walk', field: 'lifestyle', text: '毎朝の散歩が日課だったが、最近は減った。体重は数年で増えた' },
    { id: 'f_history', field: 'history', text: '病院は未受診。市販の湿布のみ' },
    { id: 'f_hope', field: 'expectation', text: '孫と散歩に行き、畑仕事も続けたい' },
  ],
  questions: [
    {
      id: 'q_onset',
      prompt: 'いつから症状がありますか？',
      answer: [
        { text: 'えーと、3か月くらい前かな。春に畑を広げてね、草取りばっかりしてた頃で。' },
        { text: 'いやあ、あの頃は張り切っちゃってねえ。大工の頃の癖で、じっとしてられないんだ。', manner: '笑いながら' },
      ],
      reveals: ['f_onset'],
    },
    {
      id: 'q_pattern',
      prompt: 'どのようなときに違和感がありますか？',
      answer: [
        { text: '階段を下りるときだね。ズキッとくる。あと、椅子から立ち上がる瞬間も。' },
        { text: '畑でしゃがんだ後もダメだ。朝は、起きてしばらくは膝が固まってるな。' },
      ],
      reveals: ['f_pattern'],
    },
    {
      id: 'q_daily',
      prompt: '日常生活で困っていることはありますか？',
      answer: [
        { text: '家の階段で手すりを使うようになったよ。情けないけどね。' },
        { text: '一番は、孫と散歩に行けないことだな。あの子が「じいじ、行こう」って言うのに、断っちゃってる。', manner: '少し寂しそうに' },
      ],
      reveals: ['f_daily'],
    },
    {
      id: 'q_location',
      prompt: '痛むのは、膝のどのあたりですか？',
      answer: [
        { text: 'ここだ、右のね。お皿の内側のあたり。', manner: '膝をさすりながら' },
        { text: '左は平気なんだよ。若い頃から右ばっかり使ってたからかな。' },
      ],
      reveals: ['f_location'],
    },
    {
      id: 'q_history',
      prompt: 'これまでに病院を受診したり、何か対処したりしましたか？',
      answer: [
        { text: '病院？いやあ、行ってない。行くほどのもんじゃないと思ってさ。' },
        { text: '薬局で買った湿布を貼ってるくらいだね。', manner: '頭をかいて' },
      ],
      reveals: ['f_history'],
    },
    {
      id: 'q_swelling',
      prompt: '膝が腫れたり、熱を持ったりしていませんか？',
      requiresFacts: ['f_location'],
      answer: [
        { text: '腫れ？……いや、見た目は変わらないな。熱い感じも別にないよ。' },
      ],
      reveals: ['f_noswell'],
    },
    {
      id: 'q_night',
      prompt: 'じっとしているときや、夜寝ているときにも痛みますか？',
      requiresFacts: ['f_location'],
      answer: [
        { text: '寝てるときは平気だよ。動いたときだけだな。夜はぐっすりさ。' },
      ],
      reveals: ['f_night'],
    },
    {
      id: 'q_work',
      prompt: '畑仕事は、どのくらいされているのですか？',
      requiresFacts: ['f_pattern'],
      answer: [
        { text: '週に4日は出てるね。トマトにナスに、それから大根も。', manner: '身を乗り出して' },
        { text: '草取りも種まきも、ずーっとしゃがんでやるから、終わると立ち上がるのがひと苦労でねえ。' },
      ],
      reveals: ['f_work'],
    },
    {
      id: 'q_walk',
      prompt: '体を動かす習慣や、体重の変化はありますか？',
      requiresFacts: ['f_daily'],
      answer: [
        { text: '朝の散歩が日課だったんだけど、膝が痛くなってからは減っちゃったな。' },
        { text: '体重？……まあ、数年前よりは増えたかな。女房の飯がうまくてね。', manner: '笑って' },
      ],
      reveals: ['f_walk'],
    },
    {
      id: 'q_hope',
      prompt: '当院に通われて、どのような状態になれたら嬉しいですか？',
      requiresFacts: ['f_onset', 'f_daily'],
      answer: [
        { text: '孫と一緒に、また散歩に行きたいね。それと、畑は死ぬまで続けたいんだ。', manner: 'しみじみと' },
      ],
      reveals: ['f_hope'],
    },
  ],
  analysis: {
    maxFindings: 3,
    keyFindings: ['f_pattern', 'f_work', 'f_history'],
    hypotheses: [
      {
        id: 'h_overuse',
        label: '畑仕事のしゃがむ動作や階段など、膝への繰り返しの負担の蓄積',
        description: '動作と場面に結びついた痛みに注目した見立て。',
        verdict: 'best',
        feedback:
          '階段の下りや立ち上がり、しゃがんだ後に痛み、安静時や夜は平気という経過が、膝への繰り返しの負担とよく合います。畑仕事が増えた時期から始まった点も一致します。',
      },
      {
        id: 'h_weak',
        label: '運動不足による足腰の弱りと、体重の増加が重なっている',
        description: '散歩の減少や体重の変化に注目した見立て。',
        verdict: 'plausible',
        feedback:
          '足腰の弱りや体重の増加は、膝の負担を大きくする一因として考えられます。ただ、散歩が減ったのは痛みが出た「後」のことで、きっかけは畑仕事です。',
      },
      {
        id: 'h_injury',
        label: '転倒や打撲など、急なけがが原因',
        description: 'けがの後遺症を考える見立て。',
        verdict: 'unsupported',
        feedback: '転んだり打ったりした出来事はなく、痛みも少しずつ出てきた経過です。根拠が乏しい見立てです。',
      },
      {
        id: 'h_urgent',
        label: '感染や重い関節の病気で、緊急の治療が必要',
        description: '重い病気の可能性を最優先に考える見立て。',
        verdict: 'unsupported',
        feedback:
          '腫れや熱感、夜間の痛みはなく、今の情報からは根拠が乏しい見立てです。ただし、病院を一度も受診していないので、きちんと診てもらうよう勧めることは大切です。',
      },
    ],
  },
  treatment: {
    maxAdvice: 2,
    plans: [
      {
        id: 'p_gentle',
        label: '膝まわりと足腰全体を、無理のない範囲でゆっくり整える',
        description: '年齢と、初めての来院であることを踏まえた方針。',
        points: 40,
        feedback: '膝だけでなく足腰全体の負担を見ており、72歳の初診の方への配慮もできた、適切な方針です。',
      },
      {
        id: 'p_local',
        label: '痛む右膝に集中して、しっかり行う',
        description: '部位を絞って、時間をかける方針。',
        points: 25,
        feedback: 'つらい部位には応えられますが、足腰全体の負担や、畑仕事の影響には触れていません。',
      },
      {
        id: 'p_often',
        label: '早く良くなるよう、毎日でも通ってもらう前提で組み立てる',
        description: '通院の回数を重視する方針。',
        points: 10,
        feedback: '患者さんの生活や負担よりも、通院の回数を優先した方針でした。信頼を損ねるおそれがあります。',
      },
      {
        id: 'p_strong',
        label: '年齢に関係なく、若い人と同じ強さで行う',
        description: '一律の強さで行う方針。',
        points: 5,
        feedback: '年齢や初診であることを考えない、負担の大きい方針です。安全を最優先にしましょう。',
      },
    ],
    communications: [
      {
        id: 'c_listen',
        label: 'しっかり話を聞き、脱線しても受け止めながら要点を確認する',
        description: '話好きな患者さんに合わせた声かけ。',
        points: 30,
        feedback: '話好きな田中さんは、聞いてもらえるほど本音（未受診など）を話してくれます。要点の確認も忘れずにできました。',
      },
      {
        id: 'c_polite',
        label: '施術の流れを先に説明し、確認しながら進める',
        description: '丁寧に手順を伝える声かけ。',
        points: 20,
        feedback: '安心感はありますが、話したい田中さんの気持ちを受け止める時間が足りませんでした。',
      },
      {
        id: 'c_brief',
        label: '脱線しないよう、質問に絞って手短に進める',
        description: '時間を節約する声かけ。',
        points: 10,
        feedback: '話好きな患者さんには、話をさえぎられたように感じさせてしまいます。',
      },
      {
        id: 'c_jargon',
        label: '専門用語を使って、正確に詳しく説明する',
        description: '用語を中心にした説明。',
        points: 5,
        feedback: '正確でも、伝わらなければ意味がありません。かえって距離ができてしまいました。',
      },
    ],
    advices: [
      {
        id: 'a_medcheck',
        label: '一度は整形外科で、膝の状態を診てもらうよう勧める',
        description: '未受診であることを踏まえた、安全面の助言。',
        points: 15,
        feedback: '病院を受診していない患者さんに、診てもらうよう勧めるのは非常に大切です。「行くほどのもんじゃない」と考える方にこそ伝えましょう。',
      },
      {
        id: 'a_work',
        label: '畑仕事は、座れる台を使うなど、しゃがむ姿勢を減らす工夫をする',
        description: '痛みの原因になっている動作への助言。',
        points: 15,
        feedback: '畑仕事を続けたいという希望を尊重しつつ、膝の負担を減らせる実行しやすい助言です。',
      },
      {
        id: 'a_walk',
        label: '痛みのない範囲で、短い散歩から無理なく再開する',
        description: '散歩の再開に向けた助言。',
        points: 10,
        feedback: '孫との散歩という希望に沿った助言です。ただ、先に痛みの原因への対応が必要でした。',
      },
      {
        id: 'a_rest',
        label: '痛みがなくなるまで、完全に安静にして動かない',
        description: '動かないことを勧める助言。',
        points: -5,
        feedback: '動かなさすぎると足腰が弱り、かえって膝の負担が増えます。希望（散歩・畑）にも反します。',
      },
      {
        id: 'a_endure',
        label: '痛くても我慢して、これまで通り畑仕事を続ける',
        description: '今の生活を変えない助言。',
        points: -10,
        feedback: '痛みの原因である動作を続けるよう勧めてしまい、改善を妨げる助言でした。',
      },
    ],
    reactions: {
      high: [
        { text: 'おお、こりゃ楽だ！膝がスーッとするよ。', manner: '膝を曲げ伸ばしして' },
        { text: '病院にも行ってみるよ。あんたに言われたら、素直に行く気になった。孫にも自慢しなきゃな。' },
      ],
      mid: [
        { text: 'ちょっとは楽になったかな。', manner: '膝をさすって' },
        { text: 'まあ、もう少し通ってみようか。' },
      ],
      low: [
        { text: 'うーん、あんまり変わらんなあ。', manner: '首をかしげて' },
        { text: 'まあ、ありがとうよ。' },
      ],
    },
    followUp: {
      high: '1週間後に再診。整形外科の受診状況と、畑仕事の工夫の実践状況を確認する。',
      mid: '次回は、話を聞く時間を多めに取り、病院の受診をもう一度勧める。',
      low: '施術の方針と声かけを見直す。未受診のため、受診の勧めを最優先にする。',
    },
    reviews: {
      high: '話をよく聞いてくれる先生で、つい長話をしてしまいました。膝も楽になり、病院にも行くつもりです。',
      mid: '感じのいい院でした。もう少し通ってみようと思います。',
      low: '話を聞いてもらえた気がせず、あまり変わりませんでした。',
    },
  },
  checkupLines: {
    better: [
      [{ text: 'いやあ先生、膝の調子がいいんだよ！', manner: '上機嫌で' }, { text: 'この前、孫と公園まで歩けたんだ。' }],
      [{ text: '階段も、手すりなしで下りられる日が増えてねえ。', manner: 'にこにこして' }, { text: '娘にも「顔色がいい」って言われたよ。' }],
    ],
    same: [
      [{ text: 'うーん、まあ相変わらずってとこかな。', manner: '頭をかいて' }, { text: 'よくも悪くもない、ってやつだね。' }],
      [{ text: 'どうだろうねえ、変わったような、変わらんような。', manner: '首をひねって' }],
    ],
    worse: [
      [{ text: '実はね、膝が腫れてきちゃって。', manner: '珍しく元気なく' }, { text: '熱っぽい感じもあって、夜もうずくんだよ。' }],
      [{ text: 'このところ、膝が急にがくっとなることがあって。', manner: '困った顔で' }, { text: 'いつもの「大したことない」とは、ちょっと違う気がするんだ。' }],
    ],
    masked: [
      [{ text: 'いやあ、大したことないよ！', manner: '笑いとばして' }, { text: 'このくらい、年のせいだって。' }],
      [{ text: 'まあまあだね、まあまあ。', manner: 'にこにこして' }, { text: 'それよりこの前、孫がね……' }],
    ],
  },
  checkupAnswers: {
    kept: [{ text: 'ああ、言われたとおり、畑は休み休みやってるよ。', manner: '胸を張って' }],
    notKept: [{ text: 'いやあ、じっとしてられない性分でね。つい畑に出ずっぱりで……。', manner: '頭をかいて' }],
    load: [{ text: '娘夫婦が忙しくてね、孫の送り迎えで階段の上り下りが増えたんだ。', manner: '困ったように笑って' }],
  },

};
