import type { Patient } from '../../types/patient';

/** のぼせ・冷え・不眠（更年期の年代）の患者。登場人物・内容はすべて架空のものです。 */
export const nakamuraKeiko: Patient = {
  id: 'nakamura-keiko',
  name: '中村 恵子',
  kana: 'なかむら けいこ',
  age: 52,
  gender: '女性',
  appearance: { skin: '#efcfb4', hair: '#4a4038', hairStyle: 'bob', clothes: '#b7a58f' },
  occupation: 'パート（スーパーのレジ）',
  personality: '周りに気をつかい、体調のことは家族にも話しにくいと感じている。ゆっくり話すうちに本音が出る。',
  careEvents: ['cold', 'sleep'],
  symptom: 'のぼせ・寝汗、足先の冷え、肩こり、気分の波',
  visitReason: '半年ほど前から体調の波が続き、内科では「年齢的なもの」と言われた。つらさを分かってもらえず、友人の紹介で来院した。',
  greeting: [
    { text: 'こんにちは……。あの、変なことを言うかもしれないんですけど。', manner: '少しためらいながら' },
    { text: '急に暑くなったり、夜眠れなかったり……自分でもよく分からなくて。' },
  ],
  farewell: [
    { text: '話を聞いてもらえて、それだけで、少し楽になりました。', manner: '目をうるませて' },
    { text: 'ありがとうございました。' },
  ],
  initialFacts: ['f_chief'],
  requiredFacts: ['f_onset', 'f_pattern', 'f_daily'],
  facts: [
    { id: 'f_chief', field: 'chiefComplaint', text: 'のぼせ・寝汗・冷え、肩こり、気分の波' },
    { id: 'f_onset', field: 'onset', text: '約半年前から。ここ2か月でつらさが増した' },
    { id: 'f_location', field: 'location', text: '顔や首のほてり。肩・首のこり。足先の冷え' },
    { id: 'f_pattern', field: 'pattern', text: '急に顔が熱くなる（日に数回）。夜は寝汗で目が覚める。足先は冷える' },
    { id: 'f_period', field: 'accompanying', text: '月経が不規則になってきている' },
    { id: 'f_heart', field: 'accompanying', text: '動悸・息切れ・胸の痛みはない' },
    { id: 'f_mood', field: 'accompanying', text: '気分が落ち込みやすく、イライラする日がある' },
    { id: 'f_daily', field: 'dailyImpact', text: '睡眠が浅く、仕事中に集中が切れる。家族に当たって自己嫌悪になる' },
    { id: 'f_work', field: 'lifestyle', text: '週5日の立ち仕事。冷房の効いた店内で体が冷える' },
    { id: 'f_family', field: 'lifestyle', text: '家事に加え、親の介護の手伝いもあり、休める時間が少ない' },
    { id: 'f_history', field: 'history', text: '内科で「年齢的なもの」と言われた。詳しい検査や説明は受けていない' },
    { id: 'f_hope', field: 'expectation', text: '夜ぐっすり眠れて、家族に穏やかに接したい' },
  ],
  questions: [
    {
      id: 'q_onset',
      prompt: 'いつから症状がありますか？',
      answer: [
        { text: '半年くらい前からです。', manner: '指を折りながら' },
        { text: 'ここ2か月くらいで、急にひどくなりました。' },
      ],
      reveals: ['f_onset'],
    },
    {
      id: 'q_pattern',
      prompt: 'どのようなときに違和感がありますか？',
      answer: [
        { text: '急に顔がカーッと熱くなるんです。日に何回もあって、レジの前で困ってしまって。' },
        { text: '夜は汗びっしょりで目が覚めて……なのに、足先はいつも冷たいんです。' },
      ],
      reveals: ['f_pattern'],
    },
    {
      id: 'q_daily',
      prompt: '日常生活で困っていることはありますか？',
      answer: [
        { text: '眠りが浅くて、朝から疲れてます。仕事中も、ぼーっとしてしまって。' },
        { text: '家族につい強く当たってしまって……あとで自己嫌悪になります。', manner: '声を落として' },
      ],
      reveals: ['f_daily'],
    },
    {
      id: 'q_location',
      prompt: '特につらいのは、体のどのあたりですか？',
      answer: [
        { text: '顔や首のほてりと、肩のこりが一番です。' },
        { text: '足先は、夏でも冷たいです。' },
      ],
      reveals: ['f_location'],
    },
    {
      id: 'q_history',
      prompt: 'これまでに病院を受診したり、何か対処したりしましたか？',
      answer: [
        { text: '内科で診てもらったんですけど、「年齢的なものですね」で終わりでした。' },
        { text: '検査の結果とか、詳しい説明は、とくに……。', manner: '寂しそうに' },
      ],
      reveals: ['f_history'],
    },
    {
      id: 'q_period',
      prompt: '月経の様子に、変化はありますか？',
      requiresFacts: ['f_pattern'],
      answer: [
        { text: '……実は、周期がバラバラになってきました。', manner: '少し恥ずかしそうに' },
        { text: 'こういうこと、人に話すのは初めてです。' },
      ],
      reveals: ['f_period'],
    },
    {
      id: 'q_heart',
      prompt: '動悸や息切れ、胸の痛みはありませんか？',
      requiresFacts: ['f_pattern'],
      answer: [
        { text: '胸が痛いとか、息が苦しいとかはないです。' },
        { text: 'のぼせるときに、少しドキドキする気はしますけど、続きません。' },
      ],
      reveals: ['f_heart'],
    },
    {
      id: 'q_mood',
      prompt: '気分の変化や、イライラすることはありますか？',
      requiresFacts: ['f_daily'],
      answer: [
        { text: '気持ちが沈む日があって、そうかと思えば、些細なことでイライラして。' },
        { text: '自分でも、どうしたのかなって思います。' },
      ],
      reveals: ['f_mood'],
    },
    {
      id: 'q_work',
      prompt: 'お仕事の様子を教えてください。',
      requiresFacts: ['f_daily'],
      answer: [
        { text: 'スーパーのレジです。週5日、ずっと立ちっぱなしで。' },
        { text: '店の中は冷房が強くて、体が冷えてしまいます。' },
      ],
      reveals: ['f_work'],
    },
    {
      id: 'q_family',
      prompt: 'ご家庭での役割や、休める時間はありますか？',
      requiresFacts: ['f_daily'],
      answer: [
        { text: '家事は私がほとんどで、最近は親の介護の手伝いにも通っています。', manner: '小さくため息をついて' },
        { text: '自分の時間は、ほとんどないですね。' },
      ],
      reveals: ['f_family'],
    },
    {
      id: 'q_hope',
      prompt: '当院に通われて、どのような状態になれたら嬉しいですか？',
      requiresFacts: ['f_onset', 'f_daily'],
      answer: [
        { text: '夜、ぐっすり眠れるようになりたいです。そうしたら、家族にも優しくできると思うんです。' },
      ],
      reveals: ['f_hope'],
    },
  ],
  analysis: {
    maxFindings: 3,
    keyFindings: ['f_pattern', 'f_period', 'f_family'],
    hypotheses: [
      {
        id: 'h_hormone',
        label: '年齢に伴うホルモンバランスの変化に、仕事と家事・介護の負担が重なっている',
        description: 'のぼせや月経の変化と、生活の負担の両方に注目した見立て。',
        verdict: 'best',
        feedback:
          '急なほてりや寝汗、月経の乱れという特徴が、年齢に伴う体の変化とよく合います。そこに仕事・家事・介護の負担が重なり、つらさを大きくしていると考えられます。',
      },
      {
        id: 'h_stress',
        label: '仕事と家庭のストレスや疲れが、おもな原因',
        description: '生活の負担に注目した見立て。',
        verdict: 'plausible',
        feedback:
          '負担が症状を大きくしている点は確かです。ただ、のぼせや寝汗、月経の変化という体の側の変化が説明されていません。',
      },
      {
        id: 'h_heart',
        label: '心臓や内臓の重い病気が隠れていて、すぐに受診が必要',
        description: '重い病気の可能性を最優先に考える見立て。',
        verdict: 'unsupported',
        feedback:
          '動悸や息切れ、胸の痛みはなく、特徴も年齢に伴う変化と合います。今の情報からは根拠が乏しい見立てです。ただし、変化があれば受診を勧めることは大切です。',
      },
      {
        id: 'h_mind',
        label: '気の持ちようで、体には問題がない',
        description: '気持ちの問題として考える見立て。',
        verdict: 'unsupported',
        feedback:
          '実際に体の変化（ほてり・寝汗・冷え・月経の乱れ）が出ています。本人のつらさを否定する見立ては、信頼を失う原因になります。',
      },
    ],
  },
  treatment: {
    maxAdvice: 2,
    plans: [
      {
        id: 'p_gentle',
        label: '全身をゆるめ、自律神経のバランスを整えることを中心に、刺激はおだやかに行う',
        description: '全身の状態と睡眠を重視した方針。',
        points: 40,
        feedback: '部位だけでなく全身の整えと睡眠を重視した、今回の見立てに合った方針です。',
      },
      {
        id: 'p_warm',
        label: '体を冷やさない環境づくりを中心に、短めに行う',
        description: '冷えへの対応を優先した方針。',
        points: 25,
        feedback: '冷えには役立ちますが、のぼせや睡眠など、ほかのつらさへの対応が足りませんでした。',
      },
      {
        id: 'p_local',
        label: '一番つらい肩こりに絞って施術する',
        description: '部位を絞った方針。',
        points: 20,
        feedback: '肩こりには応えられますが、本人のつらさの中心（ほてり・睡眠・気分）には触れていません。',
      },
      {
        id: 'p_strong',
        label: '早く不調を取るため、強めに行う',
        description: '即効性を優先する方針。',
        points: 5,
        feedback: '疲れている体には負担になります。おだやかな進め方を優先しましょう。',
      },
    ],
    communications: [
      {
        id: 'c_hear',
        label: '最初に気持ちを受け止め、ゆっくり話してもらう（プライバシーにも配慮する）',
        description: '話しにくいことに寄り添う声かけ。',
        points: 30,
        feedback: '人に話しにくいことほど、安心できる場で受け止めてもらえると、本音が出てきます。',
      },
      {
        id: 'c_expl',
        label: '体の変化の仕組みを、医学的に整理して説明する',
        description: '理論的に説明する声かけ。',
        points: 15,
        feedback: '情報は役立ちましたが、先に気持ちを受け止めてもらえなかった印象が残りました。',
      },
      {
        id: 'c_cheer',
        label: '「誰でも通る道だから大丈夫」と励ます',
        description: '励ましを中心にした声かけ。',
        points: 10,
        feedback: '悪気はなくても、「つらさを軽く扱われた」と感じさせてしまいます。',
      },
      {
        id: 'c_brief',
        label: '混んでいるので、手短に済ませる',
        description: '時間を優先する声かけ。',
        points: 10,
        feedback: '話すのに勇気が要った方には、急かされる印象を与えてしまいます。',
      },
    ],
    advices: [
      {
        id: 'a_gyne',
        label: '婦人科などの医療機関で、症状やホルモンの面も含めて相談する',
        description: '詳しい説明を受けていないことを踏まえた、安全面の助言。',
        points: 15,
        feedback: '詳しい検査や説明を受けていない方に、あらためて医療機関での相談を勧めるのは大切です。',
      },
      {
        id: 'a_warm',
        label: '冷えやすい足元や首を温め、寝る前にゆっくりできる時間をつくる',
        description: '冷えと睡眠に向けた助言。',
        points: 15,
        feedback: '冷えと睡眠の両方に関わる、日々の中で取り組みやすい助言です。',
      },
      {
        id: 'a_share',
        label: '家族に今の体調を伝え、家事や介護の分担を相談する',
        description: '周りの協力を得るための助言。',
        points: 10,
        feedback: '負担を減らす大切な視点です。ただ、話しにくいと感じている方には、まず気持ちの整理を手伝いましょう。',
      },
      {
        id: 'a_diet',
        label: '食事と運動を見直して、体重を管理する',
        description: '生活習慣全般への助言。',
        points: 5,
        feedback: '一般的には役立ちますが、今のつらさへの直接の対策にはなっていません。',
      },
      {
        id: 'a_endure',
        label: '「年齢のせい」と割り切って、がまんして過ごす',
        description: '何も変えない助言。',
        points: -10,
        feedback: '内科でも同じことを言われて傷ついている方に、さらにがまんを勧めてしまう助言でした。',
      },
    ],
    reactions: {
      high: [
        { text: '話を聞いてもらえて、それだけで涙が出そうです……。', manner: '目をうるませて' },
        { text: '婦人科にも、一度行ってみようと思います。' },
      ],
      mid: [
        { text: '少し体が軽くなった気がします。', manner: '肩を回して' },
        { text: 'また来てもいいですか。' },
      ],
      low: [
        { text: 'そうですか……。', manner: '視線を落として' },
        { text: 'ありがとうございました。' },
      ],
    },
    followUp: {
      high: '1週間後に再診。睡眠の様子と、婦人科などでの相談の有無を確認する。',
      mid: '次回は、最初に気持ちを受け止める時間を長めに取る。',
      low: '施術の方針と声かけを見直す。まず本人のつらさを受け止めることを優先する。',
    },
    reviews: {
      high: '誰にも話せなかったことを、丁寧に聞いてもらえました。体も気持ちも軽くなり、通いたいと思える院です。',
      mid: '落ち着いた雰囲気で、話しやすかったです。もう少し通ってみます。',
      low: '気持ちをわかってもらえた感じが、あまりしませんでした。',
    },
  },
  checkupLines: {
    better: [
      [{ text: '前回のあと、夜ぐっすり眠れた日があって。', manner: 'ほっとしたように' }, { text: 'のぼせも、前ほど気にならなくなりました。' }],
      [{ text: '家族にも、少し話せるようになったんです。', manner: '穏やかな表情で' }, { text: '気持ちが楽になると、体も違いますね。' }],
    ],
    same: [
      [{ text: 'うーん……よい日と悪い日があって。', manner: '少しためらいながら' }],
      [{ text: '変わらない、という感じでしょうか。', manner: '首をかしげて' }],
    ],
    worse: [
      [{ text: 'このところ、気分の落ち込みがひどくて……。', manner: 'うつむいて' }, { text: '何もする気が起きない日が続いているんです。' }],
      [{ text: '動悸がして、息苦しくなることがあって。', manner: '胸に手を当てて' }, { text: '前はこんなことなかったので、心配で。' }],
    ],
  },
  checkupAnswers: {
    kept: [{ text: 'はい、寝る前にぬるめのお風呂に入るようにしています。', manner: 'ゆっくりと' }],
    notKept: [{ text: '家のことをしていると、つい自分のことは後回しになってしまって……。', manner: '申し訳なさそうに' }],
    load: [{ text: 'パートのシフトが増えて、立っている時間が長くなったんです。', manner: '疲れた様子で' }],
  },

};
