/**
 * 用語の説明（ゲームの中での意味）。むずかしい言葉に「？」を付けて、押すと出る。
 * ゲームを遊ぶための説明で、医療や経営の正確な定義ではない。
 */
export interface Term {
  id: string;
  /** 画面に出てくる言葉 */
  word: string;
  kana?: string;
  text: string;
  group: '問診・施術' | '経営';
}

export const GLOSSARY: readonly Term[] = [
  { id: 'chiefComplaint', word: '主訴', kana: 'しゅそ', group: '問診・施術', text: '患者さんが、いちばん困っていること。「何をしてほしくて来たのか」。' },
  { id: 'accompanying', word: '随伴する不調', kana: 'ずいはん', group: '問診・施術', text: 'いちばんの悩みといっしょに起きている、ほかの不調。' },
  { id: 'onset', word: '発症時期・経過', group: '問診・施術', text: 'いつから始まって、その後どう変わってきたか。' },
  { id: 'interview', word: '問診', kana: 'もんしん', group: '問診・施術', text: '患者さんに質問して、困りごとや生活の様子を聞き取ること。聞ける数には限りがあります。' },
  { id: 'chart', word: '問診票', kana: 'もんしんひょう', group: '問診・施術', text: '聞き取った内容をまとめた紙。分析や施術のときの手がかりになります。' },
  { id: 'finding', word: '所見', kana: 'しょけん', group: '問診・施術', text: '問診で分かったことのうち、見立ての根拠になる大事な情報。' },
  { id: 'hypothesis', word: '見立て', kana: 'みたて', group: '問診・施術', text: '集めた情報から「こういう状態だろう」と整理した考え。このゲームでは架空の整理で、実際の診断ではありません。' },
  { id: 'firstVisit', word: '初診', kana: 'しょしん', group: '問診・施術', text: 'その悩みで、はじめて来院すること。問診→分析→施術の順に進めます。' },
  { id: 'returnVisit', word: '再診', kana: 'さいしん', group: '問診・施術', text: '2回目からの来院。前回からの経過を聞いて、今日の方針を決めます。' },
  { id: 'referral', word: '受診を勧める', group: '問診・施術', text: '気になる様子があるとき、施術を見合わせて、医療機関で診てもらうよう伝えること。その日の施術料は入りませんが、信頼につながります。' },
  { id: 'selfcare', word: 'セルフケア', group: '問診・施術', text: '患者さんが自分の生活の中でできる工夫。' },
  { id: 'circ', word: '今日の事情', group: '問診・施術', text: 'その日の患者さんの生活や気持ちの事情。来るたびに変わるので、問診でたずねると配慮の手がかりになります。' },
  { id: 'satisfaction', word: '満足度', group: '経営', text: '施術のあとの患者さんの満足の度合い（0〜100）。低いと通院をやめてしまい、口コミも下がります。' },
  { id: 'review', word: '口コミ', group: '経営', text: '患者さんが残す評判（星1〜5）。平均がよいほど、新しい患者さんが来やすくなります。' },
  { id: 'rank', word: '施設ランク', group: '経営', text: '院の評判の段階。来院数と口コミで上がり、1日に診られる人数や、導入できる設備が増えます。' },
  { id: 'revenue', word: '売上', kana: 'うりあげ', group: '経営', text: '患者さんから受け取ったお金の合計。「患者数 × 1人あたりの売上」で決まります。' },
  { id: 'unitPrice', word: '客単価', kana: 'きゃくたんか', group: '経営', text: '患者さん1人が1回の来院で払う金額の平均。料金や物販で変わります。' },
  { id: 'fixedCost', word: '固定費', kana: 'こていひ', group: '経営', text: '患者さんが来ても来なくても、毎日かかるお金。家賃・人件費・借入の返済など。' },
  { id: 'variableCost', word: '変動費', kana: 'へんどうひ', group: '経営', text: '患者さんを診た数だけかかるお金。消耗品など。' },
  { id: 'profit', word: '利益', kana: 'りえき', group: '経営', text: '売上から、かかったお金（経費）を引いた残り。マイナスなら赤字です。' },
  { id: 'breakEven', word: '損益分岐点', kana: 'そんえきぶんきてん', group: '経営', text: '赤字にならない、ぎりぎりの線。「1日に何人診れば、固定費をまかなえるか」。' },
  { id: 'repeatRate', word: '再来率', kana: 'さいらいりつ', group: '経営', text: '一度来た患者さんが、また来てくれた割合。満足度が高いほど上がります。' },
  { id: 'occupancy', word: '稼働率', kana: 'かどうりつ', group: '経営', text: '1日に診られる人数のうち、実際に予約が埋まった割合。' },
  { id: 'investment', word: '設備投資', group: '経営', text: '先にお金を払って、設備や人を増やすこと。あとから売上や満足度で回収します。' },
  { id: 'loan', word: '借入', kana: 'かりいれ', group: '経営', text: 'お金を借りて、大きな投資にあてること。毎日の返済が固定費に加わります。' },
  { id: 'demand', word: '来たい人', group: '経営', text: '口コミや料金、季節で決まる、院に来たいと思っている人の数。スタッフが診ます。' },
  { id: 'fatigue', word: '院長の疲れ', group: '経営', text: '診た人数が多いほどたまり、たまると満足度が下がります。休診日で回復します。' },
];

export function getTerm(id: string): Term | undefined {
  return GLOSSARY.find((t) => t.id === id);
}
