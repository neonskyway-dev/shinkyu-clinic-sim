import type { Patient } from '../../types/patient';

/**
 * 目の疲れと首のこり（長時間の画面作業）。
 * 生活リズムと休憩のとり方まで含めた提案がポイント。
 * 登場人物・内容はすべて架空のものです。
 */
export const watanabeKenta: Patient = {
  id: 'watanabe-kenta',
  name: '渡辺 健太',
  kana: 'わたなべ けんた',
  age: 33,
  gender: '男性',
  appearance: { skin: '#ecc8a6', hair: '#2a2421', hairStyle: 'short', clothes: '#7d8f7a', glasses: true },
  occupation: 'システムエンジニア（在宅勤務）',
  personality: '理屈っぽいが素直。数字やデータで説明されると納得する。',
  careEvents: ['sleep', 'posture'],
  symptom: '目の奥の疲れ、首のこり、夕方の頭の重さ',
  visitReason: '在宅勤務になってから目と首がつらく、夕方は頭が重くて仕事に集中できない。',
  greeting: [
    { text: '渡辺です。よろしくお願いします。', manner: 'メガネを押し上げて' },
    { text: '目と首が、とにかく重くて。' },
  ],
  farewell: [
    { text: 'なるほど、原因が整理できました。理屈がわかると、やる気が出ますね。', manner: '納得した様子で' },
  ],
  initialFacts: ['f_chief'],
  requiredFacts: ['f_onset', 'f_pattern', 'f_daily'],
  facts: [
    { id: 'f_chief', field: 'chiefComplaint', text: '目の奥の疲れ、首のこり' },
    { id: 'f_onset', field: 'onset', text: '約1年前、在宅勤務になってから。この3か月で悪化' },
    { id: 'f_pattern', field: 'pattern', text: '午後〜夕方に強まる。画面作業が続くほどつらい。休日は軽い' },
    { id: 'f_headache', field: 'accompanying', text: '夕方に頭が重くなる。吐き気や視界の異常はない' },
    { id: 'f_daily', field: 'dailyImpact', text: '夕方は集中が続かず、作業効率が落ちる' },
    { id: 'f_desk', field: 'lifestyle', text: 'ノートPCをダイニングテーブルで使用。1日10時間以上画面を見る。休憩はほぼとらない' },
    { id: 'f_night', field: 'lifestyle', text: '寝る直前までスマホでゲーム。就寝は深夜2時ごろ' },
    { id: 'f_exercise', field: 'lifestyle', text: '通勤がなくなり、1日の歩数は2000歩ほど' },
    { id: 'f_history', field: 'history', text: '眼科で視力は確認済み。目薬を使っている' },
    { id: 'f_hope', field: 'expectation', text: '夕方まで集中力を保ちたい' },
  ],
  questions: [
    { id: 'q_onset', prompt: 'いつから症状がありますか？', answer: [{ text: '1年前に在宅勤務になってからですね。' }, { text: 'ここ3か月は、特にひどいです。' }], reveals: ['f_onset'] },
    { id: 'q_pattern', prompt: 'どんなときにつらくなりますか？', answer: [{ text: '午後から夕方ですね。画面を見続けるほど重くなります。' }, { text: '休みの日は、わりと平気です。' }], reveals: ['f_pattern'] },
    { id: 'q_daily', prompt: 'お仕事や生活で困っていることはありますか？', answer: [{ text: '夕方になると集中が切れて、効率がガクッと落ちるんです。', manner: '眉をひそめて' }], reveals: ['f_daily'] },
    { id: 'q_head', prompt: '頭痛や、ほかに気になる症状はありますか？', requiresFacts: ['f_pattern'], answer: [{ text: '夕方、頭が重くなります。吐き気とか、見え方がおかしいとかはないです。' }], reveals: ['f_headache'] },
    { id: 'q_desk', prompt: 'どんな環境で作業していますか？', requiresFacts: ['f_onset'], answer: [{ text: 'ダイニングテーブルで、ノートパソコンです。' }, { text: '1日10時間以上は画面を見てますね。休憩は……ほぼとってないです。', manner: '少し気まずそうに' }], reveals: ['f_desk'] },
    { id: 'q_night', prompt: '夜は何時ごろ寝ていますか？ 寝る前は何をしていますか？', requiresFacts: ['f_daily'], answer: [{ text: '寝るのは2時ごろです。直前までスマホでゲームしてます。' }], reveals: ['f_night'] },
    { id: 'q_exercise', prompt: '体を動かす機会はありますか？', answer: [{ text: '通勤がなくなったので、ほとんど歩いてないですね。2000歩くらい。' }], reveals: ['f_exercise'] },
    { id: 'q_history', prompt: '眼科などは受診しましたか？', answer: [{ text: '眼科で視力は見てもらいました。特に問題なしで、目薬をもらってます。' }], reveals: ['f_history'] },
    { id: 'q_hobby', prompt: '休日はどう過ごしていますか？', answer: [{ text: '家でゲームか、動画を見てます。' }], reveals: [] },
    { id: 'q_hope', prompt: 'どうなれたら嬉しいですか？', requiresFacts: ['f_daily'], answer: [{ text: '夕方まで集中が続けば、言うことないです。' }], reveals: ['f_hope'] },
  ],
  analysis: {
    maxFindings: 3,
    keyFindings: ['f_pattern', 'f_desk', 'f_night'],
    hypotheses: [
      { id: 'h_screen', label: '長時間の画面作業と、休憩のない姿勢による目と首の疲れ', description: '作業環境と生活リズムに注目した見立て。', verdict: 'best', feedback: '画面作業が続くほど悪化し、休日は軽い。作業環境と夜の過ごし方まで含めて説明できる見立てです。' },
      { id: 'h_exercise', label: '運動不足による、全身の血のめぐりの悪さ', description: '運動不足に注目した見立て。', verdict: 'plausible', feedback: '関係はありますが、画面作業との強い関係が中心です。' },
      { id: 'h_eye', label: '視力の低下が、おもな原因', description: '目そのものに注目した見立て。', verdict: 'unsupported', feedback: '眼科で視力は確認済みです。根拠がありません。' },
      { id: 'h_stress', label: '仕事のストレスによる、気持ちの不調', description: '心理面に注目した見立て。', verdict: 'unsupported', feedback: '休日は楽になるのは事実ですが、本人はストレスを訴えていません。決めつけは禁物です。' },
    ],
  },
  treatment: {
    maxAdvice: 2,
    plans: [
      { id: 'p_neck', label: '首・肩まわりの緊張をやわらげ、目の疲れにも配慮した施術', description: 'つらい場所を中心にした方針。', points: 40, feedback: '本人の一番つらい場所に合わせた、わかりやすい方針です。' },
      { id: 'p_whole', label: '全身を軽くととのえる施術', description: '全体をととのえる方針。', points: 25, feedback: '悪くはありませんが、本人の訴えとの結びつきが弱く、効果を実感しにくい方針です。' },
      { id: 'p_eye', label: '目のまわりだけを集中してケアする', description: '目だけに絞った方針。', points: 20, feedback: '首・肩の緊張が置き去りになっています。' },
      { id: 'p_strong', label: '首を中心に、強い刺激でしっかりほぐす', description: '強めの刺激の方針。', points: 5, feedback: '初回から強い刺激は、だるさが残るおそれがあります。' },
    ],
    communications: [
      { id: 'c_data', label: '画面時間と症状の関係を、具体的な数字で説明する', description: '本人に合わせた論理的な声かけ。', points: 30, feedback: '理屈で納得したい本人に合った説明で、自分から生活を変える気になりました。' },
      { id: 'c_empathy', label: '在宅勤務の大変さに共感する', description: '共感中心の声かけ。', points: 20, feedback: '気持ちは楽になりましたが、何を変えればいいかは伝わりにくかったようです。' },
      { id: 'c_scold', label: '「スマホのやりすぎです」と注意する', description: '注意する声かけ。', points: 10, feedback: '事実ではありますが、頭ごなしに言われて少しむっとしてしまいました。' },
      { id: 'c_none', label: '施術の手順だけ説明する', description: '事務的な声かけ。', points: 5, feedback: '原因の説明がなく、本人は納得できませんでした。' },
    ],
    advices: [
      { id: 'a_break', label: '1時間に1回は画面から目を離し、立ち上がって体を動かす', description: '休憩のとり方。', points: 15, feedback: '仕事を続けながらできる、具体的な助言です。' },
      { id: 'a_desk', label: '画面の高さを目線に合わせ、外付けのキーボードを使う', description: '作業環境の工夫。', points: 15, feedback: '原因に直接はたらきかける助言です。' },
      { id: 'a_night', label: '寝る1時間前はスマホを置き、少し早く寝る', description: '睡眠の工夫。', points: 10, feedback: '大切ですが、いきなりは難しいかもしれません。少しずつで十分です。' },
      { id: 'a_eye', label: '目のかすみや頭痛が続くときは、眼科などの医療機関で受診する', description: '受診の目安。', points: 10, feedback: '安全のために大切な目安です。' },
      { id: 'a_drink', label: '眠気覚ましに、コーヒーを増やして乗り切る', description: '一時しのぎの助言。', points: -10, feedback: '睡眠をさらに乱すおそれがあります。' },
      { id: 'a_massage', label: '目を指で強く押してほぐす', description: '自己流のケア。', points: -10, feedback: '目を強く押すのは危険です。' },
    ],
    reactions: {
      high: [{ text: '首が軽い。理由もわかったし、タイマーかけて休憩してみます。', manner: 'すっきりした表情で' }],
      mid: [{ text: '楽にはなりました。習慣を変えられるかは、自信ないですけど。' }],
      low: [{ text: '……正直、よくわからなかったです。', manner: '首をかしげて' }],
    },
    followUp: {
      high: '休憩と作業環境の工夫が続いているか、次回たずねる。',
      mid: '続けにくい工夫を聞き、実行しやすい形に変える。',
      low: '原因と工夫の説明を、本人が納得できる形でやり直す。',
    },
    reviews: {
      high: '原因を論理的に説明してくれて、納得して通えます。夕方の重さがかなり減りました。',
      mid: '説明はていねいでした。生活を見直してみます。',
      low: 'もう少し具体的な説明がほしかったです。',
    },
  },
  checkupLines: {
    better: [
      [{ text: '目の疲れ、体感で半分くらいになりました。', manner: 'メガネを押し上げて' }, { text: '画面を見る時間の区切り方、ちゃんと記録してます。' }],
      [{ text: '夕方の頭の重さが、かなり減りました。', manner: '満足そうに' }, { text: '首のこりも、前より気にならないです。' }],
    ],
    same: [
      [{ text: '正直、数字で言うと横ばいですね。', manner: '腕を組んで' }],
      [{ text: 'よくなった日と、そうでない日が半々くらいです。', manner: '考えこむように' }],
    ],
    worse: [
      [{ text: '実は、視界が見えにくくなってきて……。', manner: '目をこすって' }, { text: '片方だけ、ぼやける感じがするんです。' }],
      [{ text: '目の奥の痛みが、前より強くなってます。', manner: '不安そうに' }, { text: '光がまぶしくて、画面がつらいんです。' }],
    ],
  },
  checkupAnswers: {
    kept: [{ text: '20分ごとに遠くを見るタイマー、ちゃんと使ってます。', manner: 'メガネを押し上げて' }],
    notKept: [{ text: 'タイマー、うるさくて切っちゃいました……。原因は分かってるんですけど。', manner: '気まずそうに' }],
    load: [{ text: 'リリース前で、画面を見る時間が倍くらいになってまして。', manner: '疲れた声で' }],
  },

};
