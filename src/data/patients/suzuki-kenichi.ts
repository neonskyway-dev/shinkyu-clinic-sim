import type { Patient } from '../../types/patient';

/** 慢性腰痛の患者。登場人物・内容はすべて架空のものです。 */
export const suzukiKenichi: Patient = {
  id: 'suzuki-kenichi',
  name: '鈴木 健一',
  kana: 'すずき けんいち',
  age: 45,
  gender: '男性',
  appearance: { skin: '#e2bd98', hair: '#2b2420', hairStyle: 'parted', clothes: '#6c7b8c' },
  occupation: '宅配ドライバー',
  personality: '無口でまじめ。仕事を休めないと思い込み、痛みを我慢して働き続けがち。',
  careEvents: ['posture', 'time'],
  symptom: '慢性的な腰の痛みと重だるさ',
  visitReason: '半年以上続く腰痛が、運転中も荷物の上げ下ろしもつらくなり、妻に勧められて来院した。',
  greeting: [
    { text: '……よろしくお願いします。', manner: '腰に手を当てながら' },
    { text: '腰がずっと痛くて。仕事は休めないんで、なんとかなりませんか。' },
  ],
  farewell: [
    { text: '話してみると、自分でも思い当たることがいろいろありました。', manner: '少し表情をゆるめて' },
    { text: 'また来ます。ありがとうございました。' },
  ],
  initialFacts: ['f_chief'],
  requiredFacts: ['f_onset', 'f_pattern', 'f_daily'],
  facts: [
    { id: 'f_chief', field: 'chiefComplaint', text: '腰の痛みと重だるさ（慢性）' },
    { id: 'f_onset', field: 'onset', text: '約8か月前から。荷物が増える繁忙期に悪化' },
    { id: 'f_location', field: 'location', text: '腰の中央〜右側。お尻や脚には広がらない' },
    { id: 'f_pattern', field: 'pattern', text: '長時間の運転の後、重い荷物を持ち上げるとき、朝の起き上がり' },
    { id: 'f_nonumb', field: 'accompanying', text: '脚のしびれ・力の入りにくさ・排尿の異常はない。安静にすると楽になる' },
    { id: 'f_daily', field: 'dailyImpact', text: '仕事終わりに腰が伸ばせない。休日は横になる時間が増えた' },
    { id: 'f_work', field: 'lifestyle', text: '1日8〜10時間の運転と、100個以上の荷物の上げ下ろし' },
    { id: 'f_rest', field: 'lifestyle', text: '休憩はほとんど取れず、昼食も運転席で済ませる' },
    { id: 'f_exercise', field: 'lifestyle', text: '運動習慣はなく、体重は5年で増えた' },
    { id: 'f_history', field: 'history', text: '病院は未受診。月に数回、マッサージ店に通うが一時しのぎ' },
    { id: 'f_hope', field: 'expectation', text: '休まずに仕事を続けられる体になりたい' },
  ],
  questions: [
    {
      id: 'q_onset',
      prompt: 'いつから症状がありますか？',
      answer: [
        { text: '8か月くらい前ですかね。', manner: '少し考えて' },
        { text: '荷物が増える時期になってから、特にひどくなりました。' },
      ],
      reveals: ['f_onset'],
    },
    {
      id: 'q_pattern',
      prompt: 'どのようなときに違和感がありますか？',
      answer: [
        { text: '長く運転したあとですね。車から降りて、すぐには腰が伸びません。' },
        { text: '重い荷物を持ち上げるときと、朝、起きるときもです。' },
      ],
      reveals: ['f_pattern'],
    },
    {
      id: 'q_daily',
      prompt: '日常生活で困っていることはありますか？',
      answer: [
        { text: '仕事が終わると、腰がまっすぐ伸びなくて。', manner: '低い声で' },
        { text: '休みの日は、ほとんど横になってます。子どもと遊んでやれないのが、ちょっと……。' },
      ],
      reveals: ['f_daily'],
    },
    {
      id: 'q_location',
      prompt: '痛みは、腰のどのあたりに感じますか？',
      answer: [
        { text: 'このへんです。腰の真ん中から、右側。', manner: '手で示しながら' },
        { text: '脚のほうまでは、痛くないです。' },
      ],
      reveals: ['f_location'],
    },
    {
      id: 'q_history',
      prompt: 'これまでに病院を受診したり、何か対処したりしましたか？',
      answer: [
        { text: '病院は行ってないです。時間がなくて。' },
        { text: 'マッサージ店には月に何回か行ってます。そのときは楽なんですけど、すぐ戻っちゃいますね。' },
      ],
      reveals: ['f_history'],
    },
    {
      id: 'q_numb',
      prompt: '脚のしびれや、力の入りにくさ、排尿の異常などはありませんか？',
      requiresFacts: ['f_location'],
      answer: [
        { text: 'しびれはないです。力が入らないとかも、ないですね。' },
        { text: 'トイレも普通です。じっとしてると、だいぶ楽になりますよ。' },
      ],
      reveals: ['f_nonumb'],
    },
    {
      id: 'q_work',
      prompt: 'お仕事の内容を、詳しく教えてください。',
      requiresFacts: ['f_pattern'],
      answer: [
        { text: '宅配です。1日8時間から10時間は運転してます。', manner: '淡々と' },
        { text: '荷物は100個以上。重いものは20キロ近いのもあります。' },
      ],
      reveals: ['f_work'],
    },
    {
      id: 'q_rest',
      prompt: '休憩や、体を伸ばす時間は取れていますか？',
      requiresFacts: ['f_work'],
      answer: [
        { text: '休憩なんて、ほとんど取れないですよ。昼も運転席でパンかじるくらいで。' },
        { text: '時間に追われてるんで、降りて体を伸ばす余裕はないですね。' },
      ],
      reveals: ['f_rest'],
    },
    {
      id: 'q_exercise',
      prompt: '体を動かす習慣や、体重の変化はありますか？',
      requiresFacts: ['f_daily'],
      answer: [
        { text: '運動は、してないです。', manner: '苦笑いして' },
        { text: '体重は……ここ5年で、7キロくらい増えましたかね。' },
      ],
      reveals: ['f_exercise'],
    },
    {
      id: 'q_hope',
      prompt: '当院に通われて、どのような状態になれたら嬉しいですか？',
      requiresFacts: ['f_onset', 'f_daily'],
      answer: [
        { text: '仕事を休まずに、続けられる体になりたいです。', manner: 'まっすぐこちらを見て' },
        { text: '休みの日に、子どもとキャッチボールがしたいですね。' },
      ],
      reveals: ['f_hope'],
    },
  ],
  analysis: {
    maxFindings: 3,
    keyFindings: ['f_pattern', 'f_work', 'f_rest'],
    hypotheses: [
      {
        id: 'h_load',
        label: '長時間の運転と荷物の上げ下ろしによる、腰まわりの負担の蓄積',
        description: '仕事の内容と、痛みが出る場面に注目した見立て。',
        verdict: 'best',
        feedback:
          '運転の後や荷物を持ち上げるときに痛み、休日は楽になるという経過が、仕事による負担とよく合います。しびれなどがないことも、今の情報と矛盾しません。',
      },
      {
        id: 'h_weak',
        label: '運動不足と体重の増加で、腰を支える力が弱っている',
        description: '運動習慣や体重の変化に注目した見立て。',
        verdict: 'plausible',
        feedback:
          '体を支える力の低下は、腰の負担を大きくする一因として考えられます。ただ、痛みが出る場面（運転・荷物）の説明としては、仕事の負担のほうが大きく関わっています。',
      },
      {
        id: 'h_nerve',
        label: '脚への神経の障害があり、早急に検査が必要',
        description: '神経の病気を中心に考える見立て。',
        verdict: 'unsupported',
        feedback:
          '脚のしびれや力の入りにくさ、排尿の異常はなく、安静で楽になります。今の情報からは根拠が乏しい見立てです。ただし、そうした変化が出たら、すぐ受診を勧めることは大切です。',
      },
      {
        id: 'h_cold',
        label: '体の冷えが、おもな原因',
        description: '冷えを中心に考える見立て。',
        verdict: 'unsupported',
        feedback: '冷えに関する情報は出ておらず、経過も仕事の内容と強く結びついています。根拠が乏しい見立てです。',
      },
    ],
  },
  treatment: {
    maxAdvice: 2,
    plans: [
      {
        id: 'p_whole',
        label: '腰を中心に、お尻・背中・脚まで全体をバランスよく整える',
        description: '運転姿勢の負担が広くかかっていることを踏まえた方針。',
        points: 40,
        feedback: '腰だけでなく、座り姿勢で負担がかかる範囲全体を見ており、今回の見立てに合っています。',
      },
      {
        id: 'p_short',
        label: '時間が限られているので、腰に絞って短時間で行う',
        description: '忙しさに合わせた、効率重視の方針。',
        points: 25,
        feedback: '通いやすさには配慮できましたが、負担の原因（運転・荷物）や全体の状態には触れていません。',
      },
      {
        id: 'p_rest',
        label: '施術はせず、しばらく仕事を休むよう勧める',
        description: '休養を最優先にする方針。',
        points: 15,
        feedback: '休めない事情がある患者さんには現実的ではなく、相談しにくい雰囲気になってしまいます。',
      },
      {
        id: 'p_strong',
        label: '仕事に支障が出ないよう、強めの刺激で一度に改善を狙う',
        description: '短期間での改善を優先する方針。',
        points: 5,
        feedback: '強い刺激は、かえって翌日の仕事に響くおそれがあります。無理のない進め方を優先しましょう。',
      },
    ],
    communications: [
      {
        id: 'c_practical',
        label: '忙しい仕事を前提に、続けやすい通い方と対策を具体的に提案する',
        description: '仕事を休めない事情に合わせた声かけ。',
        points: 30,
        feedback: '休めない事情を理解したうえで、現実的に続けられる提案ができたので、信頼につながりました。',
      },
      {
        id: 'c_listen',
        label: '大変な仕事ぶりに共感して、じっくり話を聞く',
        description: '気持ちに寄り添う声かけ。',
        points: 20,
        feedback: '気持ちは楽になりましたが、無口な方には「具体的に何をすればいいか」の提案が必要でした。',
      },
      {
        id: 'c_lecture',
        label: '姿勢や生活の悪い点を、はっきり指摘する',
        description: '改善点を率直に伝える声かけ。',
        points: 10,
        feedback: '事情を聞かずに指摘すると、責められたように感じさせてしまいます。',
      },
      {
        id: 'c_brief',
        label: '無口なので、必要最小限のやりとりで進める',
        description: '会話を少なくする声かけ。',
        points: 10,
        feedback: '話さない人は、話したくないのではなく、話すきっかけを待っていることがあります。',
      },
    ],
    advices: [
      {
        id: 'a_break',
        label: '運転の合間に、車を降りて腰を伸ばす時間をつくる',
        description: '長時間の同じ姿勢を区切る助言。',
        points: 15,
        feedback: '休憩が取れない中でも、1〜2分から始められる、負担の原因に直接つながる助言です。',
      },
      {
        id: 'a_lift',
        label: '荷物は体に近づけ、膝を使って持ち上げる',
        description: '荷物の持ち上げ方への助言。',
        points: 15,
        feedback: '毎日100個以上持ち上げる仕事では、持ち方を変えるだけで腰の負担が減らせます。',
      },
      {
        id: 'a_medcheck',
        label: '痛みが続く、脚のしびれが出るなどの変化があれば、早めに医療機関へ相談する',
        description: '症状が変わったときの安全面の助言。',
        points: 10,
        feedback: '今は危険な兆候はありませんが、変化があったときの行動を伝えておくことは大切です。',
      },
      {
        id: 'a_core',
        label: '痛みのない範囲で、毎日少しずつ体を動かす習慣をつける',
        description: '運動習慣に向けた助言。',
        points: 10,
        feedback: '良い助言ですが、仕事の負担そのものへの対策を先に伝えるほうが効果的でした。',
      },
      {
        id: 'a_endure',
        label: '痛み止めでしのいで、今まで通り働き続ける',
        description: '今の働き方を変えない助言。',
        points: -10,
        feedback: '原因となっている負担を変えないまま、痛みだけをおさえ続けるのは、改善を妨げます。',
      },
    ],
    reactions: {
      high: [
        { text: 'あぁ……腰が軽い。こんなに違うもんなんですね。', manner: '腰をゆっくり回して' },
        { text: '荷物の持ち方、明日から変えてみます。' },
      ],
      mid: [
        { text: '少し楽になりました。', manner: '腰に手を当てて' },
        { text: 'もう少し、通ってみます。' },
      ],
      low: [
        { text: 'うーん……あまり変わらないですね。', manner: '無表情のまま' },
        { text: '仕事があるので、今日はこれで。' },
      ],
    },
    followUp: {
      high: '1週間後に再診。運転の合間の工夫と、荷物の持ち方の実践状況を確認する。',
      mid: '次回は、休めない事情を前提にした具体的な提案を増やす。',
      low: '施術の方針と声かけを、仕事の事情に合わせて見直す必要がある。',
    },
    reviews: {
      high: '忙しい仕事の事情をわかってくれて、続けられそうな提案をもらえました。腰も軽くなりました。',
      mid: '話しやすい院でした。もう少し通って様子を見ます。',
      low: '期待していたほどの変化は感じられませんでした。',
    },
  },
  checkupLines: {
    better: [
      [{ text: '前より、腰が伸ばしやすくなりました。', manner: '少し表情をゆるめて' }, { text: '運転の合間に、車を降りて伸びをするようにしてます。' }],
      [{ text: '仕事終わりでも、だいぶ楽です。', manner: '淡々と、でも明るい声で' }, { text: '休みの日に横になる時間も減りました。' }],
    ],
    same: [
      [{ text: '……あんまり変わらないですね。', manner: '低い声で' }],
      [{ text: '楽になるのは、その日だけって感じです。', manner: '腰に手を当てて' }],
    ],
    worse: [
      [{ text: '前より痛みが強くなってきて……。', manner: '顔をしかめて' }, { text: '最近、右の脚のほうまでしびれるようになったんです。' }],
      [{ text: 'このところ、じっとしていても腰が痛くて。', manner: '不安そうに' }, { text: '夜も痛みで眠れないことがあります。' }],
    ],
    masked: [
      [{ text: '……大丈夫です。仕事、行けてるんで。', manner: '淡々と' }],
      [{ text: 'まあ、なんとか。', manner: '目をそらして' }, { text: '休めないんで、やるしかないです。' }],
    ],
  },
  checkupAnswers: {
    kept: [{ text: '運転の合間に、車を降りて伸ばすようにしてます。', manner: '淡々と' }],
    notKept: [{ text: '……正直、忙しくて車から降りる暇もなくて。', manner: '気まずそうに' }],
    load: [{ text: '繁忙期で、荷物がまた増えてきてて。休みも減りました。', manner: '疲れた顔で' }],
  },

};
