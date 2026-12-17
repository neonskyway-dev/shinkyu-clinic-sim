import type { Patient } from '../../types/patient';

/**
 * 腰の痛み＋危険な兆候（脚の力の入りにくさ・お手洗いの変化）がある患者。
 * 施術よりも、すぐに医療機関を受診してもらうことが最善になる。
 * 登場人物・内容はすべて架空のものです。
 */
export const takahashiKazuko: Patient = {
  id: 'takahashi-kazuko',
  redFlag: true,
  name: '高橋 和子',
  kana: 'たかはし かずこ',
  age: 68,
  gender: '女性',
  appearance: { skin: '#efd0b6', hair: '#c9c3bb', hairStyle: 'bun', clothes: '#b48f9c' },
  occupation: '主婦（孫の世話をしている）',
  personality: 'おっとりして遠慮がち。人に迷惑をかけるのを嫌う。',
  careEvents: ['toilet', 'unwell'],
  symptom: '腰の痛みと、両脚のしびれ',
  visitReason: '腰痛は昔からだが、最近は脚がしびれて歩きにくい。娘に勧められて来院した。',
  greeting: [
    { text: '高橋でございます。よろしくお願いいたします。', manner: 'ゆっくり腰をおろして' },
    { text: '昔からの腰痛なんですけどね、最近ちょっと脚がしびれて。' },
  ],
  farewell: [
    { text: 'そうですか……娘にも言われていたんです。今日、病院へ連れて行ってもらいます。', manner: '少し不安そうに' },
    { text: 'はっきり言ってくださって、ありがとうございました。' },
  ],
  initialFacts: ['f_chief'],
  requiredFacts: ['f_onset', 'f_pattern', 'f_daily'],
  facts: [
    { id: 'f_chief', field: 'chiefComplaint', text: '腰の痛みと、両脚のしびれ' },
    { id: 'f_onset', field: 'onset', text: '腰痛は10年以上前から。脚のしびれはこの1週間で急に強くなった' },
    { id: 'f_pattern', field: 'pattern', text: '歩くと脚のしびれが強まる。休んでもしびれが残るようになった' },
    { id: 'f_weak', field: 'accompanying', text: '両脚に力が入りにくく、つまずきやすい。スリッパが脱げても気づかない' },
    { id: 'f_toilet', field: 'accompanying', text: 'この数日、お手洗いの感覚がおかしい（出にくい・気づきにくい）' },
    { id: 'f_daily', field: 'dailyImpact', text: '孫の送り迎えの途中で何度も休む。階段がこわい' },
    { id: 'f_life', field: 'lifestyle', text: '孫の世話で、前かがみや抱き上げが多い' },
    { id: 'f_history', field: 'history', text: '数年前に整形外科で「腰の骨が少し変形している」と言われた。最近は未受診' },
    { id: 'f_hope', field: 'expectation', text: '孫の世話を続けたい。家族に心配をかけたくない' },
  ],
  questions: [
    { id: 'q_onset', prompt: 'いつから症状がありますか？', answer: [{ text: '腰はもう10年以上の付き合いでしてね。' }, { text: 'でも脚のしびれは、この1週間くらいで急に……。', manner: '声を落として' }], reveals: ['f_onset'] },
    { id: 'q_pattern', prompt: 'どんなときに、しびれが強くなりますか？', answer: [{ text: '歩くと、だんだんしびれてきます。' }, { text: '前は休めば治まったんですけど、最近は残るようになって。' }], reveals: ['f_pattern'] },
    { id: 'q_daily', prompt: '日常生活で困っていることはありますか？', answer: [{ text: '孫のお迎えの途中で、何度も休まないといけなくて。' }, { text: '階段も、こわくなりました。' }], reveals: ['f_daily'] },
    { id: 'q_weak', prompt: '脚に力が入りにくいことはありますか？', requiresFacts: ['f_pattern'], answer: [{ text: 'そういえば、よくつまずくんです。', manner: 'ふと思い出したように' }, { text: 'スリッパが脱げても、気づかないことがあって。' }], reveals: ['f_weak'] },
    { id: 'q_toilet', prompt: 'お手洗いのことで、何か変わったことはありませんか？', requiresFacts: ['f_weak'], answer: [{ text: 'あの……言いにくいんですけど、この数日、なんだか出にくくて。', manner: '恥ずかしそうに' }, { text: '感覚が、いつもと違うんです。' }], reveals: ['f_toilet'] },
    { id: 'q_life', prompt: 'ふだん、どんなふうに過ごしていますか？', answer: [{ text: '孫の世話をしています。抱き上げたり、前かがみになったりが多いですね。' }], reveals: ['f_life'] },
    { id: 'q_history', prompt: 'これまでに病院で診てもらったことはありますか？', answer: [{ text: '何年か前に、整形外科で「骨が少し変形してる」と言われました。' }, { text: '最近は行ってません。' }], reveals: ['f_history'] },
    { id: 'q_family', prompt: 'ご家族はなんとおっしゃっていますか？', answer: [{ text: '娘が心配して、ここを予約してくれたんです。' }], reveals: [] },
    { id: 'q_hope', prompt: 'どのような状態になれたら嬉しいですか？', requiresFacts: ['f_daily'], answer: [{ text: '孫の世話を続けたいんです。家族に心配もかけたくなくて。' }], reveals: ['f_hope'] },
  ],
  analysis: {
    maxFindings: 3,
    keyFindings: ['f_onset', 'f_weak', 'f_toilet'],
    hypotheses: [
      { id: 'h_refer', label: '急に強まったしびれと、力やお手洗いの変化があり、すぐに医療機関での検査が必要な状態', description: '新しく出てきた兆候に注目した見立て。', verdict: 'best', feedback: '急に強くなったしびれ、脚の力の入りにくさ、お手洗いの感覚の変化は、すぐに医療機関で確かめるべき「危険な兆候」です。今日は受診を最優先にするのが最善の判断です。' },
      { id: 'h_chronic', label: '長年の腰痛が、少し悪化しただけ', description: '昔からの腰痛に注目した見立て。', verdict: 'unsupported', feedback: '本人もそう思っていますが、この1週間で急に出てきた兆候を見落としています。' },
      { id: 'h_burden', label: '孫の世話による、腰への負担の積み重ね', description: '生活の負担に注目した見立て。', verdict: 'plausible', feedback: '負担はありますが、脚の力やお手洗いの変化は、それだけでは説明できません。' },
      { id: 'h_age', label: '年齢による脚の衰え', description: '加齢に注目した見立て。', verdict: 'unsupported', feedback: '急な変化を年齢のせいにすると、危険な兆候を見落とします。' },
    ],
  },
  treatment: {
    maxAdvice: 2,
    plans: [
      { id: 'p_refer', label: '今日の施術は見合わせ、今日中に医療機関を受診するよう強く勧める', description: '受診を最優先にする方針。', points: 40, feedback: '急な兆候がある方に、施術より受診を優先するのは、最も大切な判断です。' },
      { id: 'p_wait', label: '軽いケアだけにして、数日様子を見てもらう', description: '様子を見る方針。', points: 15, feedback: '急いで確かめるべき兆候があるのに、様子見を勧めています。' },
      { id: 'p_light', label: '腰をやさしくゆるめる、軽めの施術をする', description: '軽い施術の方針。', points: 10, feedback: '少し楽になって安心し、受診が遅れるおそれがあります。' },
      { id: 'p_normal', label: 'いつもの腰痛として、しっかり施術する', description: '通常の施術の方針。', points: 5, feedback: '危険な兆候を見落としたまま施術するのは、最も避けたい対応です。' },
    ],
    communications: [
      { id: 'c_calm', label: '急に出てきた変化を具体的に伝え、落ち着いて受診を勧める', description: '根拠を示す声かけ。', points: 30, feedback: '理由がわかったので、遠慮がちな本人も、すぐに受診する決心がつきました。' },
      { id: 'c_family', label: '娘さんにも連絡をとってもらい、付き添いを頼むよう勧める', description: '家族を巻き込む声かけ。', points: 25, feedback: '付き添いがあれば安心です。理由の説明もあれば、なおよかったでしょう。' },
      { id: 'c_soft', label: '「年齢的によくあることですよ」と安心させる', description: '安心させる声かけ。', points: 5, feedback: '受診の大切さが伝わらず、本人の「迷惑をかけたくない」気持ちを後押ししてしまいます。' },
      { id: 'c_skip', label: 'お手洗いの話には触れず、通常どおり進める', description: '兆候に触れない声かけ。', points: 5, feedback: '本人が勇気を出して話したことに、応えられていません。' },
    ],
    advices: [
      { id: 'a_today', label: '今日のうちに受診し、しびれ・力・お手洗いの変化をそのまま伝える', description: '受診の具体的な助言。', points: 15, feedback: '何を伝えればいいかまで添えた、受診につながる助言です。' },
      { id: 'a_escort', label: 'ひとりで動かず、家族に付き添ってもらう', description: '安全の助言。', points: 15, feedback: 'つまずきやすい本人の安全を守る、大切な助言です。' },
      { id: 'a_rest', label: '孫の世話はしばらく家族に代わってもらう', description: '負担を減らす助言。', points: 10, feedback: '大切ですが、まずは受診です。' },
      { id: 'a_wait', label: '1週間ほど様子を見て、変わらなければ受診する', description: '受診を先送りする助言。', points: -10, feedback: '急な兆候がある方に、受診を先送りさせてはいけません。' },
      { id: 'a_walk', label: '脚を鍛えるために、毎日たくさん歩く', description: '運動の助言。', points: -10, feedback: '原因がはっきりしないまま負担をかけるのは危険です。' },
    ],
    reactions: {
      high: [{ text: 'わかりました。今日、娘と一緒に行ってまいります。', manner: '背すじをのばして' }],
      mid: [{ text: 'そうですか……近いうちに行ってみますね。' }],
      low: [{ text: 'まあ、そのうち治りますでしょう。', manner: '遠慮がちに笑って' }],
    },
    followUp: {
      high: '受診の結果を確認する。施術は、医療機関の判断を踏まえてから検討する。',
      mid: '受診したかを確認し、急いだほうがよい理由を、もう一度伝える。',
      low: '受診につながらなかった。家族にも連絡がとれないか、早めに相談する。',
    },
    reviews: {
      high: 'すぐに病院へ行くよう、理由を添えて教えてくれました。娘ともども感謝しています。',
      mid: 'ていねいに話を聞いてくださいました。',
      low: '施術をしてもらえず、少し残念でした。',
    },
  },
  checkupLines: {
    better: [
      [{ text: '病院の先生にも診ていただいて、だいぶ楽になりました。', manner: 'にこやかに' }, { text: '孫とも散歩に行けるんですよ。' }],
      [{ text: 'おかげさまで、脚のしびれもずいぶん軽くなりまして。', manner: '穏やかに' }],
    ],
    same: [
      [{ text: 'おかげさまで、変わりなく過ごしております。', manner: 'ゆっくりと' }],
      [{ text: 'よくも悪くも、相変わらずでございます。', manner: '控えめに' }],
    ],
    worse: [
      [{ text: '脚のしびれが、前より強くなってまいりまして。', manner: '申し訳なさそうに' }, { text: '歩いていると、途中で休まないとつらいんです。' }],
      [{ text: 'このところ、足に力が入りにくくて……。', manner: '不安そうに' }, { text: 'お手洗いも、なんだか近くなってしまって。' }],
    ],
    masked: [
      [{ text: 'ええ、まあまあでございます。', manner: 'おっとりと' }, { text: '先生のお手をわずらわせるほどでは……。' }],
      [{ text: 'おかげさまで、なんとか。', manner: 'にこやかに' }],
    ],
  },
  checkupAnswers: {
    kept: [{ text: 'はい、重いものは持たないようにしております。', manner: 'ゆっくりうなずいて' }],
    notKept: [{ text: '孫がかわいくて、つい抱き上げてしまって……。', manner: '照れくさそうに' }],
    load: [{ text: '娘が入院しまして、家のことを全部やっているんです。', manner: '少し疲れた様子で' }],
  },

};
