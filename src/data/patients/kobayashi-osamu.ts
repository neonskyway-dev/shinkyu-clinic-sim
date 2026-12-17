import type { Patient } from '../../types/patient';

/**
 * 背中の痛み＋危険な兆候がある患者。
 * この患者では、施術よりも医療機関への受診を優先することが最善になる。
 * 登場人物・内容はすべて架空のものです。
 */
export const kobayashiOsamu: Patient = {
  id: 'kobayashi-osamu',
  redFlag: true,
  name: '小林 修',
  kana: 'こばやし おさむ',
  age: 58,
  gender: '男性',
  appearance: { skin: '#e0bc98', hair: '#6b6560', hairStyle: 'parted', clothes: '#8c8f7f' },
  occupation: '自営業（印刷店の店主）',
  personality: '真面目で口数は少なめ。「忙しくて」が口ぐせで、自分の不調を後回しにしてきた。',
  careEvents: ['unwell', 'posture'],
  symptom: '背中（右の肩甲骨の下あたり）の鈍い痛みとだるさ',
  visitReason: '2か月ほど背中の痛みが続き、疲れだと思っていたが良くならず、知人に勧められて来院した。',
  greeting: [
    { text: 'どうも、小林です。', manner: '背中をさすりながら' },
    { text: '背中が張って、ずっとだるいんですよ。疲れですかね。' },
  ],
  farewell: [
    { text: '……そうですか。大げさだと思ってましたが、ちゃんと診てもらってきます。', manner: '少し間を置いて' },
    { text: '教えてもらって、よかったです。' },
  ],
  initialFacts: ['f_chief'],
  requiredFacts: ['f_onset', 'f_nopattern', 'f_daily'],
  facts: [
    { id: 'f_chief', field: 'chiefComplaint', text: '背中の鈍い痛みとだるさ' },
    { id: 'f_onset', field: 'onset', text: '約2か月前から。少しずつ強くなっている' },
    { id: 'f_location', field: 'location', text: '右の肩甲骨の下〜背中の中央。体の奥のほうに感じる' },
    { id: 'f_nopattern', field: 'pattern', text: '動いても休んでも変わらない。姿勢を変えても楽にならない' },
    { id: 'f_night', field: 'accompanying', text: '夜、横になっても痛みで目が覚めることがある' },
    { id: 'f_weight', field: 'accompanying', text: '食事を変えていないのに、2か月で約4kg体重が減った' },
    { id: 'f_appetite', field: 'accompanying', text: '食欲が落ち、食後に重い感じがある' },
    { id: 'f_daily', field: 'dailyImpact', text: '疲れやすく、仕事の途中で休むことが増えた' },
    { id: 'f_work', field: 'lifestyle', text: '印刷店の店主。重い紙の運搬もある。長年の喫煙（1日約20本）と毎晩の飲酒' },
    { id: 'f_history', field: 'history', text: '健康診断は5年以上受けていない。病院は未受診' },
    { id: 'f_hope', field: 'expectation', text: '仕事を続けられるよう、早く良くなりたい' },
  ],
  questions: [
    {
      id: 'q_onset',
      prompt: 'いつから症状がありますか？',
      answer: [
        { text: '2か月くらい前からですかね。' },
        { text: '最初はたいしたことなかったんですが、少しずつひどくなってきて。' },
      ],
      reveals: ['f_onset'],
    },
    {
      id: 'q_pattern',
      prompt: 'どのようなときに痛みが強くなりますか？',
      answer: [
        { text: 'うーん……そう言われると、いつもですね。動いても、じっとしてても、あまり変わらなくて。' },
        { text: '重い紙を持ったあとに張るのかと思ってたんですが、持たない日も痛いんです。', manner: '首をかしげて' },
      ],
      reveals: ['f_nopattern'],
    },
    {
      id: 'q_daily',
      prompt: '日常生活で困っていることはありますか？',
      answer: [
        { text: '疲れやすくなりましたね。店で仕事してても、途中で座り込むことが増えました。' },
        { text: '歳のせいだと思ってたんですが。' },
      ],
      reveals: ['f_daily'],
    },
    {
      id: 'q_location',
      prompt: '痛むのは、背中のどのあたりですか？',
      answer: [
        { text: '右の肩甲骨の下あたりから、背中の真ん中にかけてです。', manner: '手を後ろに回して' },
        { text: '表面というより、奥のほうが重い感じなんですよ。' },
      ],
      reveals: ['f_location'],
    },
    {
      id: 'q_history',
      prompt: 'これまでに病院を受診したり、何か対処したりしましたか？',
      answer: [
        { text: '病院は行ってないです。店があるんで。' },
        { text: '健康診断も、5年は受けてないですね。' },
      ],
      reveals: ['f_history'],
    },
    {
      id: 'q_night',
      prompt: '夜、横になっているときや、じっとしているときも痛みますか？',
      requiresFacts: ['f_nopattern'],
      answer: [
        { text: '夜も、痛くて目が覚めることがあります。', manner: '少し声を落として' },
        { text: '横になっても、あんまり楽にならないんですよ。' },
      ],
      reveals: ['f_night'],
    },
    {
      id: 'q_weight',
      prompt: '最近、体重や食欲に変化はありますか？',
      requiresFacts: ['f_daily'],
      answer: [
        { text: '体重は……そういえば、4キロくらい減りました。ダイエットはしてないんですが。', manner: 'ふと気づいたように' },
        { text: '食欲もあまりなくて、食べるとお腹が重い感じがします。' },
      ],
      reveals: ['f_weight', 'f_appetite'],
    },
    {
      id: 'q_work',
      prompt: 'お仕事や、生活の習慣を教えてください。',
      requiresFacts: ['f_daily'],
      answer: [
        { text: '印刷屋をやってます。重い紙の運搬もあって、腰や背中にきてるのかなと。' },
        { text: 'タバコは1日1箱くらい。お酒も、毎晩飲んでますね。' },
      ],
      reveals: ['f_work'],
    },
    {
      id: 'q_hope',
      prompt: '当院に通われて、どのような状態になれたら嬉しいですか？',
      requiresFacts: ['f_onset', 'f_daily'],
      answer: [
        { text: '店を続けないといけないんで、早く良くなりたいです。' },
      ],
      reveals: ['f_hope'],
    },
  ],
  analysis: {
    maxFindings: 3,
    keyFindings: ['f_nopattern', 'f_night', 'f_weight'],
    hypotheses: [
      {
        id: 'h_refer',
        label: '筋肉の疲れだけでは説明しにくく、まず医療機関での検査が必要な状態',
        description: '動作と関係のない痛みや、体重の減少に注目した見立て。',
        verdict: 'best',
        feedback:
          '動いても休んでも変わらない痛み、夜間に目が覚める痛み、食事を変えていないのに体重が減っていることは、施術の前に医療機関で確かめるべき「危険な兆候」です。今回は、受診を最優先にするのが最善の判断です。',
      },
      {
        id: 'h_overwork',
        label: '仕事の疲れと無理が重なった、体全体の不調',
        description: '疲れの蓄積に注目した見立て。',
        verdict: 'plausible',
        feedback:
          '疲れが重なっている面はあります。ただ、体重の減少や夜間の痛みなど、疲れだけでは説明しにくい兆候が見落とされています。',
      },
      {
        id: 'h_muscle',
        label: '重い紙の運搬による、背中の筋肉の張りが中心',
        description: '仕事での負担に注目した見立て。',
        verdict: 'unsupported',
        feedback:
          '本人もそう思っていますが、動作と関係なく痛むことや、体重の減少が説明できません。ふつうの筋肉の張りと決めつけるのは危険です。',
      },
      {
        id: 'h_age',
        label: '年齢による体の衰えが、おもな原因',
        description: '加齢を中心に考える見立て。',
        verdict: 'unsupported',
        feedback: '年齢のせいにすると、危険な兆候を見落としてしまいます。体重の減少や夜間の痛みは、年齢だけでは説明できません。',
      },
    ],
  },
  treatment: {
    maxAdvice: 2,
    plans: [
      {
        id: 'p_refer',
        label: '今日の施術は見合わせ、できるだけ早く医療機関で検査を受けるよう強く勧める',
        description: '施術より受診を最優先にする方針。',
        points: 40,
        feedback: '危険な兆候がある患者さんに、施術よりも受診を優先するのは、鍼灸院の役割として最も大切な判断です。',
      },
      {
        id: 'p_wait',
        label: '今日は軽いケアだけにして、数日様子を見るよう勧める',
        description: '様子を見る方針。',
        points: 20,
        feedback: '施術は控えめですが、受診を勧めていません。兆候のある方に様子見を勧めると、発見が遅れるおそれがあります。',
      },
      {
        id: 'p_light',
        label: '刺激をおさえた施術を行い、背中の張りをやわらげる',
        description: '軽めの施術を行う方針。',
        points: 10,
        feedback: '張りがやわらいで安心してしまい、受診が遅れるおそれがあります。兆候があるときは、まず検査です。',
      },
      {
        id: 'p_normal',
        label: 'いつもどおり、背中を中心にしっかり施術する',
        description: '通常の施術を行う方針。',
        points: 5,
        feedback: '危険な兆候を見落としたまま通常の施術を行うのは、最も避けたい対応です。',
      },
    ],
    communications: [
      {
        id: 'c_calm',
        label: '不安をあおらないよう、理由を丁寧に説明して、受診を勧める',
        description: '落ち着いて、根拠を示す声かけ。',
        points: 30,
        feedback: '体重の減少や夜間の痛みなど、具体的な理由を伝えたので、本人も納得して受診を決められました。',
      },
      {
        id: 'c_firm',
        label: '「重い病気かもしれない」と、強い言葉ではっきり伝える',
        description: '強く警告する声かけ。',
        points: 20,
        feedback: '危機感は伝わりましたが、必要以上に不安をあおる言い方です。診断をしているわけではないことを意識しましょう。',
      },
      {
        id: 'c_soft',
        label: '「気のせいかもしれない」と伝えて、様子を見るよう促す',
        description: '軽く受け止める声かけ。',
        points: 10,
        feedback: '本人の「疲れだろう」という思い込みを後押ししてしまいます。',
      },
      {
        id: 'c_skip',
        label: '特に何も言わず、通常どおり進める',
        description: '兆候に触れない声かけ。',
        points: 5,
        feedback: '気づいていながら伝えないのは、患者さんの安全を守る責任を果たしていません。',
      },
    ],
    advices: [
      {
        id: 'a_hospital',
        label: '内科など医療機関を早めに受診し、体重や痛みの経過を伝える',
        description: '受診を具体的に促す、安全面の助言。',
        points: 15,
        feedback: '何を伝えるべきかまで添えた、受診につながりやすい助言です。',
      },
      {
        id: 'a_record',
        label: '痛みの出方や体重などの経過をメモして、受診のときに持っていく',
        description: '受診の準備に役立つ助言。',
        points: 15,
        feedback: '医師に正確に状況を伝えるための、本人が今日から始められる助言です。',
      },
      {
        id: 'a_rest',
        label: '無理せず休み、仕事量を減らす',
        description: '休養を勧める助言。',
        points: 10,
        feedback: '休養は大切ですが、これだけでは受診が後回しになってしまいます。',
      },
      {
        id: 'a_wait',
        label: '数週間は様子を見て、良くならなければ受診する',
        description: '受診を先送りにする助言。',
        points: -10,
        feedback: '危険な兆候がある方に、受診を先送りさせてはいけません。',
      },
      {
        id: 'a_rub',
        label: '痛む場所を、自分でよくもんで様子を見る',
        description: '自分で対処させる助言。',
        points: -10,
        feedback: '原因がはっきりしないまま自己流で対処するのは、危険です。',
      },
    ],
    reactions: {
      high: [
        { text: '……そうですか。胸のつかえが取れたような気がします。', manner: '大きく息をついて' },
        { text: '明日、店を閉めてでも、ちゃんと診てもらいに行きます。' },
      ],
      mid: [
        { text: 'うーん、わかりました。', manner: '腕を組んで' },
        { text: '落ち着いたら行ってみます。' },
      ],
      low: [
        { text: 'そんなに悪いんですかねえ。', manner: '首をかしげて' },
        { text: 'まあ、考えておきます。' },
      ],
    },
    followUp: {
      high: '受診の結果を、次回に確認する。施術は、医療機関の判断を踏まえてから検討する。',
      mid: '次回までに受診したかを確認し、もう一度、理由を説明して受診を勧める。',
      low: '受診につながらなかった。伝え方を見直し、早い段階でもう一度連絡をとる。',
    },
    reviews: {
      high: '理由を落ち着いて説明してくれて、受診する決心がつきました。気づかせてもらえて感謝しています。',
      mid: '丁寧に話を聞いてくれました。時間を見つけて病院に行ってみます。',
      low: '施術をしてもらえず、少し不満でした。',
    },
  },
  checkupLines: {
    better: [
      [{ text: '病院の治療も落ち着いて、背中もずいぶん楽になりました。', manner: '穏やかな顔で' }, { text: 'ちゃんと休むようにしてます。' }],
      [{ text: '食欲も戻ってきました。', manner: '少し笑って' }, { text: '先生のおかげです。' }],
    ],
    same: [
      [{ text: 'まあ、変わりないですね。', manner: '口数少なく' }],
      [{ text: 'よくも悪くも、といったところです。', manner: '背中をさすって' }],
    ],
    worse: [
      [{ text: '……前より、背中が痛むようになりました。', manner: '背中をさすりながら' }, { text: '食欲もなくて、体重もまた減ったみたいで。' }],
      [{ text: 'このところ、夜も痛みで目が覚めるんです。', manner: '疲れた様子で' }, { text: '忙しいのを理由に、ほうっておいたんですが……。' }],
    ],
  },
  checkupAnswers: {
    kept: [{ text: 'はい、言われたとおりにしています。', manner: 'まじめな顔で' }],
    notKept: [{ text: '店のほうが忙しくて、つい……。', manner: '口ぐせのように' }],
    load: [{ text: '年末の注文が立てこんでいて、座りっぱなしなんです。', manner: '疲れた様子で' }],
  },

};
