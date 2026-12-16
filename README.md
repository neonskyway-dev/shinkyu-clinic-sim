# 鍼灸院経営シミュレーター

ブラウザで動く鍼灸院経営シミュレーション。Vite + React + TypeScript。

```bash
npm install
npm run dev        # 開発サーバー（スマホ実機確認は npm run dev -- --host）
npm test           # 患者データの整合性・ゲームロジックのテスト
npm run build      # 型チェック＋本番ビルド
```

> 本作はフィクションです。実際の医療行為を指導する機能は実装しません。

## 構成

```
src/
  types/       型定義（patient.ts＝患者・問診、game.ts＝保存される状態）
  data/        ゲームデータ（画面コードから分離）
    patients/  患者1人＝1ファイル。index.ts の PATIENTS に登録
    schedule.ts  予約表
  game/        画面に依存しないルール（interview.ts＝問診、rules.ts＝数値・ランク）
  state/       状態管理（reducer.ts）と保存（storage.ts＝localStorage）
  screens/     画面（Setup / Home / Interview / InterviewSummary）
  components/  再利用部品
  styles/      デザイントークンとスタイル
```

## 患者の追加方法

1. `src/data/patients/tanaka-yoshio.ts`（2人目）などを複製して内容を書き換える。外見は `appearance` で指定
2. `src/data/patients/index.ts` の `PATIENTS` に追加
3. `src/data/schedule.ts` に予約を追加（プレイ中の保存データにも、次回の起動時に自動で足される）
4. `npm test` で整合性を確認（存在しない情報idの参照、到達できない質問などを検出）

質問の `requiresFacts` に情報 id を書くと、その情報が判明したときに質問が現れる。

## 登録されている患者（すべて架空）

| 患者 | 主訴 | ねらい |
|---|---|---|
| 佐藤 美咲（34・事務職） | 首・肩のこわばり | 基本形。初めての来院で緊張している |
| 田中 義雄（72・元大工） | 右膝の痛み | 話好き。未受診なので受診の勧めが大切 |
| 鈴木 健一（45・宅配ドライバー） | 慢性の腰痛 | 仕事を休めない人への具体的な提案 |
| 伊藤 美帆（28・看護師） | 頭痛・寝不足 | 不規則な生活リズム、頭痛薬の使いすぎ |
| 中村 恵子（52・パート） | のぼせ・冷え・不眠 | 話しにくいつらさを受け止める |
| 加藤 蓮（17・高校生） | 繰り返す足首の捻挫 | 本人の目標を尊重しつつ安全を守る |
| 小林 修（58・自営業） | 背中の痛みとだるさ | **危険な兆候あり。施術より受診が最善** |

主訴は、鍼灸院で代表的とされる膝痛・腰痛・肩こりと、鍼灸の適応としてよく挙げられる頭痛・不眠・更年期・スポーツ障害から選んだ。
来院理由の全国統計は見つからなかったため、割合は反映していない。

## 症例の分析

患者データの `analysis` に、重要な所見（`keyFindings`）と見立ての選択肢（`hypotheses`）を書く。
評価ルールは `src/game/analysis.ts`。内容はゲーム用の架空のもので、実際の診断や施術を指導するものではない。

## 施術シミュレーション

患者データの `treatment` に、施術の方針・声かけ・生活アドバイスの選択肢と点数（`points`）を書く。
満足度は「選択肢の点数の合計 ＋ 分析の出来による補正」で、ルールは `src/game/treatment.ts`。
選択肢の表示順はシャッフルされるので、データ上の並び順は自由。最良の選択で 80 点以上になるようテストで検査される。
具体的な手技・経穴・刺激量は扱わない。

## 経営

- 診療報酬は固定額（初診料＋施術料）。施術を確定すると所持金に入る（`src/game/rules.ts` の `FEES`）
- 満足度（0〜100）が口コミの星（1.0〜5.0）になり、平均が口コミ評価になる
- 来院患者数と口コミ評価の両方を満たすと施設ランクが上がる（`FACILITY_RANKS` の `requirement`。ランクは下がらない）
- ルールは `src/game/economy.ts`。施術の確定時に、結果を `TreatmentRecord` に記録する
- 経費・家賃・日の進行は未実装

## 今後の拡張ポイント

- 画面：`src/screens/types.ts` の `Screen` と `App.tsx` の switch に追加
- 操作：`src/state/reducer.ts` の `GameAction` に追加（施術・会計・日の進行など）
- 数値：`src/game/rules.ts`（施設ランク表・初期資金）
- 保存形式の変更：`SAVE_VERSION` を上げ、`storage.ts` の `parseSave` に移行処理を追加（v1→v2 の例あり）
