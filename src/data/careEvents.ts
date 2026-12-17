import type { Utterance } from '../types/patient';

/**
 * 施術中に起こる出来事と、院長の対応の選択肢。
 *
 * 施術の手技（どこに・どのように）は扱わない。ここで問うのは、横になっている患者さんへの
 * 気配りと安全への配慮（寒さ・不安・姿勢・気分の変化への対応）だけ。内容はゲーム用の架空のもの。
 */
export type CareMood = 'normal' | 'smile' | 'worried';

export interface CareOption {
  id: string;
  label: string;
  /** 院長のせりふ */
  doctor: string;
  /** 対応のあとの患者の反応 */
  reply: Utterance;
  /** 反応したときの表情 */
  mood: CareMood;
  /** 満足度への加点（マイナスもあり） */
  points: number;
  /** 振り返りで表示する講評 */
  feedback: string;
}

export interface CareEvent {
  id: string;
  /** 振り返りで表示する出来事の名前 */
  title: string;
  /** 患者のひとこと（出来事のきっかけ） */
  line: Utterance;
  /** そのときの表情。sleep は目を閉じて眠っている */
  mood: CareMood | 'sleep';
  options: CareOption[];
}

export const CARE_EVENTS: readonly CareEvent[] = [
  {
    id: 'cold',
    title: '体が冷えてきた',
    line: { text: '……少し、ひんやりしてきました。', manner: '肩をすくめて' },
    mood: 'worried',
    options: [
      { id: 'towel', label: 'もう1枚タオルをかけて、寒くないか確かめる', doctor: 'タオルをもう1枚かけますね。寒くないですか？', reply: { text: 'あったかい……ありがとうございます。' }, mood: 'smile', points: 5, feedback: '小さな変化にすぐ応えると、安心して体をあずけてもらえます。' },
      { id: 'wait', label: '「もうすぐ終わりますから」とがまんしてもらう', doctor: 'もうすぐ終わりますから、少しだけがまんしてくださいね。', reply: { text: 'は、はい……。' }, mood: 'worried', points: -5, feedback: 'がまんさせると、体がこわばってしまいます。' },
      { id: 'ignore', label: '聞こえなかったことにして続ける', doctor: '……。', reply: { text: '（……寒いなあ）' }, mood: 'worried', points: -5, feedback: '患者さんの声に応えないのは、信頼を損ねます。' },
    ],
  },
  {
    id: 'nervous',
    title: '不安になってきた',
    line: { text: 'あの……なんだか、ちょっとこわくなってきました。', manner: '小声で' },
    mood: 'worried',
    options: [
      { id: 'explain', label: '手を止めて、いま何をしているかをゆっくり説明する', doctor: 'いったん手を止めますね。いまは体の様子をみながら、ゆっくり進めているところですよ。', reply: { text: 'そうなんですね……少し落ち着きました。' }, mood: 'smile', points: 5, feedback: '何が起きているか分かると、不安はやわらぎます。' },
      { id: 'brief', label: '「大丈夫ですよ」とだけ言って続ける', doctor: '大丈夫ですよ。', reply: { text: '……はい。' }, mood: 'normal', points: 0, feedback: '声はかけましたが、何が大丈夫なのかが伝わっていません。' },
      { id: 'hurry', label: '早く終わらせようと、急いで進める', doctor: 'すぐ終わらせますね。', reply: { text: 'えっ……。', manner: '体をこわばらせて' }, mood: 'worried', points: -5, feedback: '急ぐと、かえって不安が大きくなります。' },
    ],
  },
  {
    id: 'posture',
    title: '姿勢がつらい',
    line: { text: 'すみません、この姿勢、ちょっと腰がつらくて……。', manner: '顔をしかめて' },
    mood: 'worried',
    options: [
      { id: 'adjust', label: 'クッションやタオルを使って、楽な姿勢に整える', doctor: 'ひざの下にクッションを入れますね。これでどうですか？', reply: { text: 'あ、楽になりました！' }, mood: 'smile', points: 5, feedback: '楽な姿勢で過ごせると、リラックスしやすくなります。' },
      { id: 'endure', label: 'あと少しなので、そのままがんばってもらう', doctor: 'あと少しなので、そのままでお願いします。', reply: { text: 'う……はい。' }, mood: 'worried', points: -5, feedback: 'つらい姿勢のままだと、別の場所に負担がかかります。' },
      { id: 'stop', label: '今日はここで切り上げて、終わりにする', doctor: 'では、今日はここまでにしましょうか。', reply: { text: 'え、もう終わりですか……？' }, mood: 'normal', points: 0, feedback: '無理はさせていませんが、姿勢を整えれば続けられました。' },
    ],
  },
  {
    id: 'unwell',
    title: '気分が悪くなった',
    line: { text: 'なんだか……気分が悪くなってきました……。', manner: '顔色が悪く' },
    mood: 'worried',
    options: [
      { id: 'rest', label: 'すぐに中断し、横になったまま休んでもらって様子を見る', doctor: 'すぐに止めますね。そのまま横になって、ゆっくり休んでください。', reply: { text: '……少し、落ち着いてきました。' }, mood: 'normal', points: 5, feedback: '体調の変化には、まず中断して休ませるのが安全です。続くようなら医療機関に相談します。' },
      { id: 'finish', label: 'あと少しなので、最後まで続ける', doctor: 'あと少しなので、続けますね。', reply: { text: 'うう……。', manner: 'ぐったりして' }, mood: 'worried', points: -10, feedback: '体調が悪いのに続けるのは、最も避けるべき対応です。' },
      { id: 'getup', label: '起き上がって、外の空気を吸ってきてもらう', doctor: '起きて、外の空気を吸ってきましょうか。', reply: { text: 'あっ……ふらふらします……。' }, mood: 'worried', points: -5, feedback: '気分が悪いときに急に起き上がると、ふらついて危険です。' },
    ],
  },
  {
    id: 'chatty',
    title: 'おしゃべりが止まらない',
    line: { text: 'そういえば先生、聞いてくださいよ。この前ね……', manner: '楽しそうに' },
    mood: 'smile',
    options: [
      { id: 'listen', label: '相づちを打ちながら、無理のない範囲で話を聞く', doctor: 'へえ、そうなんですね。それで、どうなったんですか？', reply: { text: 'ふふ、話したらすっきりしました。' }, mood: 'smile', points: 5, feedback: '話しやすい雰囲気は、また来たいと思ってもらえる理由になります。' },
      { id: 'quiet', label: '「静かにしていてください」と伝える', doctor: '施術中なので、静かにしていてくださいね。', reply: { text: 'あ……すみません。', manner: 'しゅんとして' }, mood: 'worried', points: -5, feedback: '注意の仕方がきつく、気まずい時間になってしまいました。' },
      { id: 'silent', label: '返事をせず、黙々と進める', doctor: '……。', reply: { text: '……あれ、聞いてます？' }, mood: 'normal', points: 0, feedback: '集中はしていますが、少しそっけなく感じられました。' },
    ],
  },
  {
    id: 'sleep',
    title: '眠ってしまった',
    line: { text: '（すう……すう……）', manner: '気持ちよさそうに眠っている' },
    mood: 'sleep',
    options: [
      { id: 'letsleep', label: 'そっとしておき、終わったらやさしく声をかける', doctor: '（そっとしておこう）……終わりましたよ、ゆっくり起きてくださいね。', reply: { text: 'あ、寝ちゃってました……。すごく気持ちよかったです。' }, mood: 'smile', points: 5, feedback: '眠れるほどリラックスできたのは、よい時間だった証拠です。' },
      { id: 'wake', label: '起こして、話しかける', doctor: 'もしもし、起きてください。お話ししましょう。', reply: { text: 'ん……あ、はい……。', manner: '眠そうに' }, mood: 'normal', points: -5, feedback: 'せっかくのリラックスをさまたげてしまいました。' },
      { id: 'noisy', label: 'バタバタと次の準備を始める', doctor: '（ガチャガチャ……）', reply: { text: 'わっ！ びっくりした……。', manner: 'とび起きて' }, mood: 'worried', points: -5, feedback: '大きな音で起こされると、落ち着いた気分がだいなしです。' },
    ],
  },
  {
    id: 'toilet',
    title: 'お手洗いに行きたい',
    line: { text: 'すみません……お手洗いに行きたくなってしまって。', manner: '申し訳なさそうに' },
    mood: 'worried',
    options: [
      { id: 'guide', label: '手を止め、ゆっくり起き上がってもらって案内する', doctor: 'いいですよ。ゆっくり起き上がってくださいね。こちらです。', reply: { text: 'ありがとうございます、助かりました。' }, mood: 'smile', points: 5, feedback: '遠慮なく言える雰囲気と、ゆっくり起き上がる配慮で、安心してもらえました。' },
      { id: 'later', label: '終わるまで待ってもらう', doctor: '終わるまで、待っていただけますか。', reply: { text: 'は、はい……。', manner: 'そわそわして' }, mood: 'worried', points: -5, feedback: 'がまんしたままでは、リラックスどころではありません。' },
      { id: 'rush', label: '「急いで行ってきてください」とすぐに起こす', doctor: '急いで行ってきてください！', reply: { text: 'わわっ、ちょっとふらっとしました……。' }, mood: 'worried', points: 0, feedback: '行かせたのはよいですが、急に起き上がるとふらつくことがあります。' },
    ],
  },
  {
    id: 'time',
    title: '時間が気になる',
    line: { text: 'このあと予定があるんですけど、時間は大丈夫ですか？', manner: 'ちらっと時計を見て' },
    mood: 'normal',
    options: [
      { id: 'tell', label: '残りの時間をはっきり伝えて、安心してもらう', doctor: 'あと15分ほどで終わりますよ。間に合いますか？', reply: { text: 'よかった、それなら大丈夫です。' }, mood: 'smile', points: 5, feedback: '見通しが分かると、安心して過ごせます。' },
      { id: 'vague', label: '「さあ、どうでしょうね」と答える', doctor: 'さあ、どうでしょうね……。', reply: { text: 'えっ、困るなあ……。' }, mood: 'worried', points: -5, feedback: '見通しが分からず、残りの時間ずっとそわそわさせてしまいました。' },
      { id: 'rush', label: '何も言わずに、急いで進める', doctor: '（急がなきゃ……）', reply: { text: '……なんだか、せかせかしてるなあ。' }, mood: 'normal', points: -5, feedback: 'あわただしさが伝わり、落ち着けませんでした。' },
    ],
  },
];
