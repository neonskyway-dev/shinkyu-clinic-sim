import type { Patient } from '../../types/patient';

/**
 * 肩こりの相談だが、危険な兆候（動いたときの胸の締めつけ・息切れ）がある患者。
 * 施術よりも、すぐに医療機関を受診してもらうことが最善になる。
 * 登場人物・内容はすべて架空のものです。
 */
export const matsumotoDaisuke: Patient = {
  id: 'matsumoto-daisuke',
  redFlag: true,
  name: '松本 大輔',
  kana: 'まつもと だいすけ',
  age: 54,
  gender: '男性',
  appearance: { skin: '#dcb48e', hair: '#3a332e', hairStyle: 'short', clothes: '#5d6d86' },
  occupation: '営業部長',
  personality: '豪快でせっかち。「たいしたことない」と言いがち。',
  careEvents: ['unwell', 'time'],
  symptom: '左の肩と腕の重さ（本人は肩こりだと思っている）',
  visitReason: '左肩がこって腕まで重い。マッサージでは治らないので鍼を試したい。',
  greeting: [
    { text: 'どうも、松本です！ 肩こりがひどくてね。', manner: '大きな声で' },
    { text: 'さっと、ほぐしてもらえますか。忙しいもんで。' },
  ],
  farewell: [
    { text: '……そうか。肩こりだと思い込んでたな。', manner: '少し黙ってから' },
    { text: 'わかった、今日のうちに病院へ行くよ。言ってくれて、ありがとう。' },
  ],
  initialFacts: ['f_chief'],
  requiredFacts: ['f_onset', 'f_pattern', 'f_daily'],
  facts: [
    { id: 'f_chief', field: 'chiefComplaint', text: '左の肩〜腕の重さ' },
    { id: 'f_onset', field: 'onset', text: '約3週間前から。回数が増えてきている' },
    { id: 'f_pattern', field: 'pattern', text: '階段や早歩きのときに起こり、休むと数分で治まる' },
    { id: 'f_chest', field: 'accompanying', text: 'そのとき、胸が締めつけられる感じと息切れがある' },
    { id: 'f_sweat', field: 'accompanying', text: '冷や汗が出たことが1度あった' },
    { id: 'f_daily', field: 'dailyImpact', text: '駅の階段で立ち止まるようになった' },
    { id: 'f_life', field: 'lifestyle', text: '喫煙（1日1箱）。接待で外食が多い。健康診断で血圧と脂質を指摘されたが放置' },
    { id: 'f_history', field: 'history', text: 'マッサージ店に2回行ったが変わらない。病院は未受診' },
    { id: 'f_hope', field: 'expectation', text: '来週の大事な出張までに治したい' },
  ],
  questions: [
    { id: 'q_onset', prompt: 'いつから症状がありますか？', answer: [{ text: '3週間くらい前かな。' }, { text: 'だんだん回数が増えてきてね。' }], reveals: ['f_onset'] },
    { id: 'q_pattern', prompt: 'どんなときに重くなりますか？', answer: [{ text: '階段とか、急いで歩いたときだね。' }, { text: '少し休むと、数分で治まるんだよ。' }], reveals: ['f_pattern'] },
    { id: 'q_daily', prompt: '日常生活で困っていることはありますか？', answer: [{ text: '駅の階段で、立ち止まるようになっちまった。', manner: '苦笑いして' }], reveals: ['f_daily'] },
    { id: 'q_chest', prompt: 'そのとき、肩や腕のほかに、どこか苦しくなりませんか？', requiresFacts: ['f_pattern'], answer: [{ text: 'そういえば……胸がぎゅっと締めつけられる感じがして、息も切れるな。', manner: 'はっとして' }], reveals: ['f_chest'] },
    { id: 'q_sweat', prompt: '冷や汗や、気が遠くなる感じはありましたか？', requiresFacts: ['f_chest'], answer: [{ text: '冷や汗は、一度だけあったな。会議の前で、緊張のせいかと思ってたけど。' }], reveals: ['f_sweat'] },
    { id: 'q_life', prompt: '健康診断の結果や、生活の習慣を教えてください。', answer: [{ text: 'タバコは1日1箱。接待で外食も多いね。' }, { text: '健康診断で血圧と脂質を言われたけど……まあ、ほっといてる。' }], reveals: ['f_life'] },
    { id: 'q_history', prompt: 'これまでに病院へ行ったり、何か試したりしましたか？', answer: [{ text: 'マッサージに2回行ったけど、全然変わらなくてさ。病院は行ってない。' }], reveals: ['f_history'] },
    { id: 'q_work', prompt: 'お仕事はお忙しいですか？', answer: [{ text: '忙しいよ。休みなんてないね。', manner: '笑って' }], reveals: [] },
    { id: 'q_hope', prompt: 'どうなれたら嬉しいですか？', requiresFacts: ['f_daily'], answer: [{ text: '来週、大事な出張があるんだ。それまでに治したい。' }], reveals: ['f_hope'] },
  ],
  analysis: {
    maxFindings: 3,
    keyFindings: ['f_pattern', 'f_chest', 'f_sweat'],
    hypotheses: [
      { id: 'h_refer', label: '肩こりではなく、すぐに医療機関で確かめるべき状態', description: '動いたときの胸の症状に注目した見立て。', verdict: 'best', feedback: '動いたときに起こり、休むと治まる胸の締めつけや息切れ、冷や汗は、すぐに医療機関で確かめるべき「危険な兆候」です。施術ではなく、受診を最優先にするのが最善です。' },
      { id: 'h_stiff', label: 'デスクワークと緊張による、ひどい肩こり', description: '肩こりとして考える見立て。', verdict: 'unsupported', feedback: '本人はそう思っていますが、胸の症状と、動いたときに起こる経過を見落としています。' },
      { id: 'h_stress', label: '仕事のストレスによる、自律神経の乱れ', description: 'ストレスに注目した見立て。', verdict: 'plausible', feedback: 'ストレスはありそうですが、動いたときに起こる胸の症状をストレスで片づけるのは危険です。' },
      { id: 'h_age', label: '年齢による体力の低下', description: '加齢に注目した見立て。', verdict: 'unsupported', feedback: '3週間で増えてきた症状を、年齢では説明できません。' },
    ],
  },
  treatment: {
    maxAdvice: 2,
    plans: [
      { id: 'p_refer', label: '今日の施術は見合わせ、今日中に医療機関を受診するよう強く勧める', description: '受診を最優先にする方針。', points: 40, feedback: '危険な兆候に気づき、施術より受診を優先した、最も大切な判断です。' },
      { id: 'p_wait', label: '出張が終わってから受診するよう勧め、今日は軽くほぐす', description: '受診を先にのばす方針。', points: 10, feedback: '急いで確かめるべきなのに、受診を先にのばしています。' },
      { id: 'p_light', label: '肩をやさしくほぐす、軽めの施術をする', description: '軽い施術の方針。', points: 10, feedback: '楽になって安心し、受診が遅れるおそれがあります。' },
      { id: 'p_normal', label: '希望どおり、肩と腕をしっかりほぐす', description: '通常の施術の方針。', points: 5, feedback: '危険な兆候を見落としたまま施術するのは、最も避けたい対応です。' },
    ],
    communications: [
      { id: 'c_calm', label: '肩こりと違う点を具体的に示し、落ち着いて受診を勧める', description: '根拠を示す声かけ。', points: 30, feedback: '理由が具体的だったので、せっかちな本人も、出張より受診が先だと納得しました。' },
      { id: 'c_firm', label: '「命にかかわるかもしれない」と強く言い切る', description: '強い言葉の声かけ。', points: 20, feedback: '危機感は伝わりましたが、診断のような言い方は避け、理由を添えましょう。' },
      { id: 'c_agree', label: '「忙しいとこりますよね」と話を合わせる', description: '話を合わせる声かけ。', points: 5, feedback: '本人の思い込みを強めてしまいます。' },
      { id: 'c_skip', label: '胸の話には触れず、施術の説明をする', description: '兆候に触れない声かけ。', points: 5, feedback: '気づいていながら伝えないのは、安全を守る責任を果たしていません。' },
    ],
    advices: [
      { id: 'a_today', label: '今日のうちに受診し、胸の症状と、起こる場面を伝える', description: '受診の具体的な助言。', points: 15, feedback: '受診につながる、具体的な助言です。' },
      { id: 'a_emergency', label: '安静にしても治まらないときは、ためらわず救急車を呼ぶ', description: '緊急時の目安。', points: 15, feedback: 'いざというときの行動を伝える、大切な助言です。' },
      { id: 'a_smoke', label: 'タバコを減らし、健康診断の指摘を見直す', description: '生活の見直し。', points: 10, feedback: '大切ですが、まずは受診です。' },
      { id: 'a_after', label: '出張が終わったら、ゆっくり病院へ行く', description: '受診を先送りする助言。', points: -10, feedback: '受診を先送りさせてはいけません。' },
      { id: 'a_exercise', label: '体力をつけるために、階段を積極的に使う', description: '運動の助言。', points: -10, feedback: '動いたときに症状が出る方に、負担を勧めるのは危険です。' },
    ],
    reactions: {
      high: [{ text: '……わかった。出張より、まずは体だな。今日行くよ。', manner: '真剣な表情で' }],
      mid: [{ text: 'うーん、出張が終わったら行ってみるよ。' }],
      low: [{ text: 'なんだ、ほぐしてくれないのか。', manner: '不満そうに' }],
    },
    followUp: {
      high: '受診の結果を確認する。施術は、医療機関の判断を踏まえてから検討する。',
      mid: '受診したかを確認し、急いだほうがよい理由を、もう一度伝える。',
      low: '受診につながらなかった。伝え方を見直し、早めにもう一度連絡する。',
    },
    reviews: {
      high: '肩こりだと思っていたのに、すぐ病院へ行くよう理由を説明してくれた。本当に助かりました。',
      mid: '話はていねいに聞いてくれた。',
      low: '肩をほぐしてほしかったのに、施術はなかった。',
    },
  },
  checkupLines: {
    better: [
      [{ text: 'いやあ、病院で治療してもらってね、すっかり元気だよ！', manner: '大きな声で' }, { text: '肩も軽いもんだ。' }],
      [{ text: '医者にも、ここに通うのはいいって言われてね。', manner: '上機嫌で' }, { text: '調子いいよ！' }],
    ],
    same: [
      [{ text: 'まあ、変わらんね。', manner: 'せっかちに' }],
      [{ text: 'よくも悪くもないね、ははは。', manner: '豪快に笑って' }],
    ],
    worse: [
      [{ text: 'いやあ、肩がまた重くてね……。', manner: 'いつもより元気なく' }, { text: 'この前は、階段で胸がしめつけられる感じがしてさ。' }],
      [{ text: '左腕のだるさが、なかなか取れなくて。', manner: '腕をさすりながら' }, { text: '冷や汗が出たこともあって、さすがに気になってね。' }],
    ],
    masked: [
      [{ text: 'たいしたことないよ、肩こり肩こり！', manner: '豪快に笑って' }],
      [{ text: 'まあまあだよ。さっと頼むよ、忙しいんだ。', manner: 'せっかちに' }],
    ],
  },
  checkupAnswers: {
    kept: [{ text: '言われたとおり、ちゃんと休み休みやってるよ。', manner: '得意げに' }],
    notKept: [{ text: 'いやあ、会議続きでね。それどころじゃなくて。', manner: '頭をかいて' }],
    load: [{ text: '新しいプロジェクトが始まってね、毎晩遅いんだ。', manner: 'せっかちに' }],
  },

};
