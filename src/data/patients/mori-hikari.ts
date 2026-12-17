import type { Patient } from '../../types/patient';

/**
 * 立ち仕事による、ふくらはぎのだるさ・むくみと腰の重さ。
 * 登場人物・内容はすべて架空のものです。
 */
export const moriHikari: Patient = {
  id: 'mori-hikari',
  name: '森 ひかり',
  kana: 'もり ひかり',
  age: 26,
  gender: '女性',
  appearance: { skin: '#f4dac6', hair: '#8a5a3c', hairStyle: 'bob', clothes: '#c9a3c4' },
  occupation: '美容師',
  personality: '明るくおしゃべり。つい自分のことは後回しにする。',
  careEvents: ['chatty', 'cold'],
  symptom: 'ふくらはぎのだるさ・むくみと、腰の重さ',
  visitReason: '夕方になると脚がパンパンで、腰も重い。先輩に勧められて来院した。',
  greeting: [
    { text: 'こんにちは、森です！ よろしくお願いします。', manner: '明るく' },
    { text: '夕方になると、脚がもうパンパンで……。' },
  ],
  farewell: [
    { text: '自分の体のこと、ちゃんと考えたことなかったかも。', manner: 'にこっとして' },
    { text: 'お店でも試してみます！ ありがとうございました。' },
  ],
  initialFacts: ['f_chief'],
  requiredFacts: ['f_onset', 'f_pattern', 'f_daily'],
  facts: [
    { id: 'f_chief', field: 'chiefComplaint', text: 'ふくらはぎのだるさ・むくみと、腰の重さ' },
    { id: 'f_onset', field: 'onset', text: 'スタイリストになった半年前から、毎日のように' },
    { id: 'f_pattern', field: 'pattern', text: '夕方ほど強く、朝にはだいたい楽になっている' },
    { id: 'f_stand', field: 'lifestyle', text: '1日9時間ほど立ちっぱなし。中腰で前かがみの姿勢が多い' },
    { id: 'f_shoes', field: 'lifestyle', text: '仕事中は底の薄いおしゃれな靴をはいている' },
    { id: 'f_water', field: 'lifestyle', text: 'トイレに行く時間がないので、水分をあまりとらない' },
    { id: 'f_daily', field: 'dailyImpact', text: '仕事のあと、脚が重くて寄り道せずに帰る。休日も寝て終わる' },
    { id: 'f_check', field: 'history', text: '片脚だけ腫れる・痛む・赤くなることはない' },
    { id: 'f_hope', field: 'expectation', text: '休日に友達と出かけられるくらい、元気でいたい' },
  ],
  questions: [
    { id: 'q_onset', prompt: 'いつから症状がありますか？', answer: [{ text: 'スタイリストになったのが半年前で、それからずっとです。' }], reveals: ['f_onset'] },
    { id: 'q_pattern', prompt: '1日の中で、つらさは変わりますか？', answer: [{ text: '夕方がいちばんひどいです！' }, { text: '朝起きると、だいたい楽になってるんですけど。' }], reveals: ['f_pattern'] },
    { id: 'q_daily', prompt: '日常生活で困っていることはありますか？', answer: [{ text: '仕事のあとは脚が重くて、まっすぐ帰っちゃいます。' }, { text: '休みの日も、寝て終わっちゃって。', manner: '残念そうに' }], reveals: ['f_daily'] },
    { id: 'q_work', prompt: 'お仕事中は、どんな姿勢が多いですか？', answer: [{ text: '1日9時間くらい、ずっと立ってます。' }, { text: 'お客さんの髪を切るとき、中腰で前かがみになることが多いですね。' }], reveals: ['f_stand'] },
    { id: 'q_shoes', prompt: 'お仕事中は、どんな靴をはいていますか？', requiresFacts: ['f_stand'], answer: [{ text: 'お店の雰囲気に合わせて、底の薄いおしゃれな靴です。', manner: '足もとを見て' }], reveals: ['f_shoes'] },
    { id: 'q_water', prompt: 'お仕事中、水分はとれていますか？', requiresFacts: ['f_stand'], answer: [{ text: 'あんまり……。トイレに行く時間がないので、控えちゃってます。' }], reveals: ['f_water'] },
    { id: 'q_check', prompt: '片脚だけ腫れたり、痛んだり、赤くなったりしませんか？', answer: [{ text: 'それはないです。両方同じくらい、だるい感じです。' }], reveals: ['f_check'] },
    { id: 'q_hobby', prompt: 'お休みの日は、何をするのが好きですか？', answer: [{ text: '本当は、カフェめぐりが好きなんです！' }], reveals: [] },
    { id: 'q_hope', prompt: 'どのような状態になれたら嬉しいですか？', requiresFacts: ['f_daily'], answer: [{ text: '休みの日に、友達と出かけられるくらい元気でいたいです。' }], reveals: ['f_hope'] },
  ],
  analysis: {
    maxFindings: 3,
    keyFindings: ['f_pattern', 'f_stand', 'f_shoes'],
    hypotheses: [
      { id: 'h_stand', label: '長時間の立ち仕事と、足もとの負担による、脚のだるさと腰の重さ', description: '仕事の姿勢と靴に注目した見立て。', verdict: 'best', feedback: '夕方ほど強く朝には楽になる経過、長い立ち仕事、底の薄い靴がそろっており、毎日の負担の積み重ねとして考えるのが自然です。' },
      { id: 'h_water', label: '水分不足による疲れやすさ', description: '水分に注目した見立て。', verdict: 'plausible', feedback: '関わっていそうですが、経過や姿勢の負担を見落としています。' },
      { id: 'h_tired', label: '休日の過ごし方が悪いことによる疲れ', description: '休日に注目した見立て。', verdict: 'unsupported', feedback: '休日に寝てしまうのは、結果であって原因ではなさそうです。' },
      { id: 'h_leg', label: '片脚の血の流れの急な異常', description: '急な異常を疑う見立て。', verdict: 'unsupported', feedback: '片脚だけの腫れや痛み、赤みはなく、両脚とも同じで朝には楽になっています。' },
    ],
  },
  treatment: {
    maxAdvice: 2,
    plans: [
      { id: 'p_legs', label: 'ふくらはぎと腰を、やさしくゆるめる施術', description: 'だるさのある場所を中心にする方針。', points: 40, feedback: 'つらい場所に合った、ちょうどよい施術でした。' },
      { id: 'p_back', label: '腰だけを中心にした施術', description: '腰を中心にする方針。', points: 25, feedback: '腰は楽になりましたが、いちばんつらい脚が残りました。' },
      { id: 'p_strong', label: '全身を強めにしっかりほぐす施術', description: '強めの施術の方針。', points: 15, feedback: '初めての方には刺激が強く、だるさが残りました。' },
      { id: 'p_shoulder', label: '肩と首を中心にした施術', description: '肩を中心にする方針。', points: 5, feedback: '本人の悩みとずれています。' },
    ],
    communications: [
      { id: 'c_link', label: '夕方につらくなる理由を、仕事の姿勢と靴に結びつけて説明する', description: '理由を伝える声かけ。', points: 30, feedback: '「だから夕方つらいんだ」と納得し、自分でも工夫しようと前向きになりました。' },
      { id: 'c_praise', label: '「毎日がんばっていますね」とねぎらう', description: 'ねぎらう声かけ。', points: 20, feedback: 'うれしそうでしたが、理由の説明があればもっとよかったでしょう。' },
      { id: 'c_quit', label: '「立ち仕事は体に悪いですよ」と伝える', description: '否定する声かけ。', points: 5, feedback: '好きな仕事を否定されたように感じ、しょんぼりしてしまいました。' },
      { id: 'c_none', label: '特に説明せず、施術を進める', description: '説明しない対応。', points: 10, feedback: 'なぜつらいのかがわからないままでした。' },
    ],
    advices: [
      { id: 'a_shoes', label: '仕事中は、底にクッションのある靴やインソールを試してみる', description: '足もとの工夫。', points: 15, feedback: '毎日の負担を減らす、続けやすい助言です。' },
      { id: 'a_move', label: 'お客さんの合間に、かかとの上げ下げで脚を動かす', description: '合間の工夫。', points: 15, feedback: '忙しい中でもできる、現実的な助言です。' },
      { id: 'a_water', label: '少しずつ、こまめに水分をとる', description: '水分の工夫。', points: 10, feedback: '大切な助言です。' },
      { id: 'a_check', label: '片脚だけ腫れる・痛む・赤くなるときは、すぐに医療機関を受診する', description: '受診の目安。', points: 10, feedback: '安全のために大切な目安です。' },
      { id: 'a_quit', label: '思いきって、座ってできる仕事に変える', description: '仕事を変える助言。', points: -10, feedback: '本人の大切な仕事を否定してしまいます。' },
      { id: 'a_sleep', label: '休日は、とにかく1日寝て過ごす', description: '寝て過ごす助言。', points: -10, feedback: '本人の「出かけたい」という希望と逆です。' },
    ],
    reactions: {
      high: [{ text: 'わあ、脚が軽い！ 今日の帰り、カフェ寄っちゃおうかな。', manner: 'ぱっと笑って' }],
      mid: [{ text: '少し楽になりました！' }],
      low: [{ text: 'うーん、まだ重いかも……。', manner: '首をかしげて' }],
    },
    followUp: {
      high: '靴や合間の工夫が続けられているかを確認し、夕方のつらさの変化を聞く。',
      mid: '仕事中の姿勢をもう少しくわしく聞き、続けやすい工夫を一緒に探す。',
      low: '施術と説明を見直し、本人がいちばんつらい場所を確かめる。',
    },
    reviews: {
      high: '夕方につらくなる理由がわかって、すっきり！ お店の先輩にもすすめます。',
      mid: '話しやすい先生でした。',
      low: '脚のだるさが、あまり変わらなかったです。',
    },
  },
  checkupLines: {
    better: [
      [{ text: '脚のむくみ、かなり楽になりました！', manner: '明るく' }, { text: '休憩のときに座るようにしたら、全然ちがって。' }],
      [{ text: '夕方のパンパンな感じが減ったんです！', manner: 'うれしそうに' }, { text: '腰の重さも、前ほどじゃないです。' }],
    ],
    same: [
      [{ text: 'うーん、相変わらずって感じですね。', manner: '苦笑いして' }],
      [{ text: 'よくなったり、戻ったりで……。', manner: '首をかしげて' }],
    ],
    worse: [
      [{ text: '実は、右のふくらはぎだけ腫れてきて……。', manner: '不安そうに' }, { text: 'さわると痛くて、少し赤くなってるんです。' }],
      [{ text: 'このところ、脚のむくみがひどくなってて。', manner: '力なく' }, { text: '少し歩くだけで、息が切れるんです。' }],
    ],
    masked: [
      [{ text: '全然大丈夫です！ 元気です！', manner: '明るく' }, { text: 'それより先生、聞いてくださいよ〜。' }],
      [{ text: 'まあまあです！ 立ち仕事なので、こんなもんかなって。', manner: '笑顔で' }],
    ],
  },
  checkupAnswers: {
    kept: [{ text: '休憩のときは、ちゃんと座って脚を上げてます！', manner: '明るく' }],
    notKept: [{ text: 'お客さんが続くと、つい休憩を後回しにしちゃって……。', manner: '苦笑いして' }],
    load: [{ text: 'お店が忙しくて、立ちっぱなしの時間が増えたんです。', manner: 'ため息まじりに' }],
  },

};
