import type { Patient } from '../../types/patient';

/**
 * 手首・親指の痛み（子育てと仕事での使いすぎ）。
 * 痛む場所を休ませる工夫と、忙しい本人が続けられる提案がポイント。
 * 登場人物・内容はすべて架空のものです。
 */
export const yamamotoSakura: Patient = {
  id: 'yamamoto-sakura',
  name: '山本 さくら',
  kana: 'やまもと さくら',
  age: 38,
  gender: '女性',
  appearance: { skin: '#f2d4bc', hair: '#4b3326', hairStyle: 'long', clothes: '#e3c28f' },
  occupation: '保育士（1歳の子の母）',
  personality: '明るく面倒見がよい。自分のことは後回しにしがち。',
  careEvents: ['time', 'posture'],
  symptom: '右の手首から親指にかけての痛み',
  visitReason: '抱っこや仕事で手首が痛み、ペットボトルのふたも開けにくくなってきた。',
  greeting: [
    { text: 'こんにちは、山本です！', manner: '明るく' },
    { text: '手首がずっと痛くて……子どもを抱っこするのも、ちょっとつらいんです。' },
  ],
  farewell: [
    { text: '自分の体のこと、こんなにちゃんと聞いてもらったの久しぶりです。', manner: 'ほっとした様子で' },
    { text: 'ありがとうございました！' },
  ],
  initialFacts: ['f_chief'],
  requiredFacts: ['f_onset', 'f_pattern', 'f_daily'],
  facts: [
    { id: 'f_chief', field: 'chiefComplaint', text: '右の手首〜親指の付け根の痛み' },
    { id: 'f_onset', field: 'onset', text: '約2か月前、職場復帰してから。徐々に強くなっている' },
    { id: 'f_location', field: 'location', text: '右手首の親指側。親指を動かすと響く' },
    { id: 'f_pattern', field: 'pattern', text: '抱っこ・おむつ替え・ふたを開けるときに痛む。休日の夜は少し楽' },
    { id: 'f_swell', field: 'accompanying', text: '親指の付け根が少し腫れぼったい。しびれはない' },
    { id: 'f_daily', field: 'dailyImpact', text: '子どもを抱き上げるのがつらい。仕事でピアノを弾くのもつらい' },
    { id: 'f_work', field: 'lifestyle', text: '保育士。仕事でも家でも1日中、子どもを抱っこしている。家事も右手中心' },
    { id: 'f_sleep', field: 'lifestyle', text: '夜泣きで睡眠は細切れ。自分の時間はほとんどない' },
    { id: 'f_history', field: 'history', text: '整形外科には行っていない。湿布を貼る程度' },
    { id: 'f_hope', field: 'expectation', text: '子どもを痛みなく抱っこしたい。仕事は休めない' },
  ],
  questions: [
    { id: 'q_onset', prompt: 'いつから痛みがありますか？', answer: [{ text: '2か月くらい前、育休が明けて仕事に戻ってからです。' }, { text: 'だんだん痛くなってきた感じで。' }], reveals: ['f_onset'] },
    { id: 'q_pattern', prompt: 'どんなときに痛みが強くなりますか？', answer: [{ text: '抱っこするときとか、おむつ替えとか……あと、ペットボトルのふたを開けるとき！', manner: '手首を押さえて' }, { text: '休みの日の夜は、ちょっとましかな。' }], reveals: ['f_pattern'] },
    { id: 'q_daily', prompt: '日常生活で困っていることはありますか？', answer: [{ text: '子どもを抱き上げるのがつらいんです。' }, { text: '仕事でピアノを弾くときも、親指が痛くて。' }], reveals: ['f_daily'] },
    { id: 'q_location', prompt: '痛むのは、手首のどのあたりですか？', answer: [{ text: 'このへん、親指側です。', manner: '手首の親指側を指して' }, { text: '親指を動かすと、ズキッと響きます。' }], reveals: ['f_location'] },
    { id: 'q_swell', prompt: '腫れや、しびれはありますか？', requiresFacts: ['f_location'], answer: [{ text: 'ちょっと腫れぼったいかも。しびれは、ないです。' }], reveals: ['f_swell'] },
    { id: 'q_work', prompt: 'お仕事やご家庭では、手をどのように使っていますか？', requiresFacts: ['f_pattern'], answer: [{ text: '保育園でも家でも、ずーっと抱っこです。', manner: '笑いながら' }, { text: '家事も全部右手で……気づいたら右ばっかり使ってますね。' }], reveals: ['f_work'] },
    { id: 'q_sleep', prompt: '休めていますか？ 睡眠はとれていますか？', requiresFacts: ['f_daily'], answer: [{ text: '夜泣きがあるので、まとめては寝られないですね。' }, { text: '自分の時間なんて、ほとんどないです。', manner: '苦笑いして' }], reveals: ['f_sleep'] },
    { id: 'q_history', prompt: 'これまでに病院へ行ったり、何か対処したりしましたか？', answer: [{ text: '病院は行けてないです。湿布を貼るくらいで。' }], reveals: ['f_history'] },
    { id: 'q_family', prompt: 'ご家族は、どんな様子ですか？', answer: [{ text: '夫は帰りが遅くて、平日はほとんどひとりで見てます。' }], reveals: [] },
    { id: 'q_hope', prompt: 'どのような状態になれたら嬉しいですか？', requiresFacts: ['f_daily'], answer: [{ text: '子どもを、痛くない手で抱っこしてあげたいです。' }, { text: '仕事は休めないので、続けながら良くなりたいです。' }], reveals: ['f_hope'] },
  ],
  analysis: {
    maxFindings: 3,
    keyFindings: ['f_pattern', 'f_location', 'f_work'],
    hypotheses: [
      { id: 'h_overuse', label: '抱っこや家事で、右手首と親指を使いすぎている', description: '動作と使い方に注目した見立て。', verdict: 'best', feedback: '特定の動作で痛み、休むと楽になる、右手ばかり使っている——使いすぎで説明できる、筋の通った見立てです。' },
      { id: 'h_fatigue', label: '睡眠不足と疲れによる、全身の不調', description: '疲れに注目した見立て。', verdict: 'plausible', feedback: '疲れは回復を遅らせますが、痛みが手首の親指側に限られる理由は説明できません。' },
      { id: 'h_nerve', label: '首から来る、腕の神経の不調', description: '神経に注目した見立て。', verdict: 'unsupported', feedback: 'しびれがなく、痛みは特定の動作と場所に限られています。根拠が足りません。' },
      { id: 'h_age', label: '年齢による関節の衰え', description: '加齢に注目した見立て。', verdict: 'unsupported', feedback: '職場復帰と同時に始まった経過を、年齢では説明できません。' },
    ],
  },
  treatment: {
    maxAdvice: 2,
    plans: [
      { id: 'p_local', label: '手首まわりの負担をやわらげる施術に、肩・腕のケアを組み合わせる', description: '局所と全体をあわせた方針。', points: 40, feedback: 'つらい場所をやわらげつつ、腕全体の緊張にも配慮した、本人に合った方針です。' },
      { id: 'p_relax', label: '疲れをとることを最優先に、全身をゆるめる', description: 'リラックス中心の方針。', points: 25, feedback: '疲れはとれますが、手首の使いすぎへの手当てが手薄です。' },
      { id: 'p_hospital', label: '整形外科の受診をまず勧め、今日は軽めのケアにとどめる', description: '受診を優先する方針。', points: 20, feedback: '慎重ですが、危険な兆候は見当たりません。腫れが引かないときに受診を勧めれば十分です。' },
      { id: 'p_strong', label: '痛む場所を中心に、しっかり強めに施術する', description: '強めの刺激の方針。', points: 5, feedback: '使いすぎで傷んでいる場所に強い刺激を加えるのは逆効果になりかねません。' },
    ],
    communications: [
      { id: 'c_empathy', label: '子育てと仕事の大変さをねぎらい、手を休める工夫を一緒に考える', description: '共感と提案の声かけ。', points: 30, feedback: 'がんばりを認めてもらえたことで、自分を後回しにしていた本人も、手を休める気持ちになれました。' },
      { id: 'c_explain', label: '痛みが出るしくみを、図を使って説明する', description: '説明中心の声かけ。', points: 20, feedback: '理解は深まりましたが、気持ちへの寄り添いが少し足りませんでした。' },
      { id: 'c_rest', label: '「とにかく手を使わないでください」と伝える', description: '安静を求める声かけ。', points: 10, feedback: '子育て中の本人には実行できない助言で、かえって負担に感じさせてしまいます。' },
      { id: 'c_quick', label: '施術の説明だけをして、手早く進める', description: '事務的な声かけ。', points: 5, feedback: '本人の事情に触れないまま進めたので、通う理由が伝わりませんでした。' },
    ],
    advices: [
      { id: 'a_hold', label: '抱っこは左右を交代し、手首ではなく腕全体で支える', description: '動作の工夫。', points: 15, feedback: '毎日の抱っこで、すぐに実践できる工夫です。' },
      { id: 'a_tool', label: 'ふた開けなどは道具に頼り、家事の負担を家族と分ける', description: '負担を減らす工夫。', points: 15, feedback: '手を使う回数そのものを減らす、効果的な助言です。' },
      { id: 'a_check', label: '腫れや熱感が強まったら、整形外科を受診する', description: '受診の目安。', points: 10, feedback: '安全のための目安として、適切な助言です。' },
      { id: 'a_stretch', label: '痛くても、手首を毎日しっかり反らしてほぐす', description: '自己流のストレッチ。', points: -10, feedback: '痛みのある場所を無理に動かすと、悪化させるおそれがあります。' },
      { id: 'a_endure', label: '育児中はしかたないので、がまんする', description: '我慢を勧める助言。', points: -10, feedback: '本人をさらに追い込んでしまう助言です。' },
    ],
    reactions: {
      high: [{ text: '手が軽い！ 抱っこの仕方、今日から変えてみます。', manner: 'うれしそうに' }],
      mid: [{ text: '少し楽になりました。続けられるか、ちょっと不安ですけど。' }],
      low: [{ text: 'うーん……あんまり変わらないかも。', manner: '手首をさすりながら' }],
    },
    followUp: {
      high: '抱っこの仕方と家事の分担が続けられているか、次回たずねる。',
      mid: '続けにくかった工夫を聞き、本人の生活に合う形に調整する。',
      low: '本人の生活に合う方針と助言を、もう一度一緒に考える。',
    },
    reviews: {
      high: '子育て中の大変さをわかってくれて、無理のない工夫を教えてくれました。手首がだいぶ楽です。',
      mid: '話はよく聞いてもらえました。続けて通ってみます。',
      low: '忙しいので、もう少し実行しやすい方法がよかったです。',
    },
  },
  checkupLines: {
    better: [
      [{ text: '手首、だいぶ楽になりました！', manner: '明るく' }, { text: '抱っこのしかたを変えたら、全然ちがって。' }],
      [{ text: '親指の付け根の痛みが、ほとんど気にならなくて。', manner: 'うれしそうに' }, { text: '保育園でも、前より動きやすいです。' }],
    ],
    same: [
      [{ text: 'うーん、相変わらずって感じです。', manner: '手首をさすって' }],
      [{ text: '楽になったり、また痛くなったりで。', manner: '苦笑いして' }],
    ],
    worse: [
      [{ text: '手首が腫れてきてしまって……。', manner: '不安そうに' }, { text: '夜もずきずき痛んで、目が覚めるんです。' }],
      [{ text: 'このところ、指に力が入りにくくて。', manner: '手を見つめて' }, { text: '物を落としてしまうことが増えました。' }],
    ],
    masked: [
      [{ text: '大丈夫です！ みんな同じですから。', manner: '明るく' }],
      [{ text: 'まあまあです！ 子どもの前では、痛いって言ってられないので。', manner: '笑顔で' }],
    ],
  },
  checkupAnswers: {
    kept: [{ text: '抱っこのとき、手首だけで支えないように気をつけています。', manner: 'うなずいて' }],
    notKept: [{ text: 'つい、いつもの抱き方に戻っちゃって……。', manner: '苦笑いして' }],
    load: [{ text: '子どもが最近、抱っこ抱っこで……。保育園でも年少さんが増えて。', manner: '困ったように笑って' }],
  },

};
