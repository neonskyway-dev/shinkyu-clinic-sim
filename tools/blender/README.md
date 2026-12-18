# Blender で作る画像素材

ゲームの背景・キャラクター画像は、Blender（Python モジュール `bpy`）で 3D モデルを組み立て、
固定カメラ（斜め上からの平行投影）で撮影して作っています。画像はすでに `public/art/` に入っているので、
**ゲームを動かすだけなら Blender は不要**です。

| ファイル | 役割 |
| --- | --- |
| `common.py` | カメラ・ライト・輪郭線・基本図形の共通処理 |
| `character.py` | 頭の大きい等身のキャラクターを組み立てる（髪型・服・メガネなど） |
| `render_characters.py` | 院長と全患者のスプライト（4方向×4コマ）と顔グラフィックを出力 |
| `render_room.py` | 院内の絵を出力：部屋（床・壁・敷物）と、家具ごとの画像（透明な背景・影つき）。レイアウトは `src/data/layouts/<名前>.json` |
| `render_treatment.py` | 施術中の場面（ベッドまわりの背景、横になった患者、そばに立つ院長）を出力 |
| `contact_shadow.py` | 施術中の場面の影を整える：院長の長い影を消して足もとに丸い影を付け直し、患者の画像に残った院長の影を消す（`render_treatment.py` が使う。書き出し済みの画像に直接かけることもできる） |

## 作り直すとき

```bash
python3 -m venv venv && venv/bin/pip install bpy numpy pillow     # Python 3.13 / bpy 5.x で確認
venv/bin/python tools/blender/render_characters.py -- /tmp/art    # --only director,sato-misaki で一部だけも可
venv/bin/python tools/blender/render_room.py -- /tmp/art --layout src/data/layouts/tenant.json --name tenant   # --props-only / --only bed,desk も可
cp /tmp/art/tenant.png public/art/rooms/ && cp /tmp/art/props/tenant/* public/art/props/tenant/ && cp /tmp/art/tenant.json src/data/layouts/tenant.view.json
cp /tmp/art/sprites/* public/art/sprites/ && cp /tmp/art/faces/* public/art/faces/
venv/bin/python tools/blender/render_treatment.py -- /tmp/art     # --only director,sato-misaki / --skip-room も可
cp -r /tmp/art/treat/* public/art/treat/ && cp /tmp/art/treat/meta.json src/data/treatView.json
```

- 患者の見た目は `src/data/patients/*.ts` の `appearance` から読み取ります。患者を追加したら再実行してください。
- 家具の位置を変えるときは `src/data/layouts/<名前>.json` を編集し、再出力します（歩ける範囲も自動で追従します）。
- 家具を1つずつ別の画像にしているのは、ゲーム側で人と家具を奥から順に重ねて描き、「家具の奥にいる人は隠れる」ようにするためです。
- 施術中の場面の人物は、ベッドを「影だけ受ける透明な物体」にして描くので、背景に重ねるとベッドの手前に隠れる部分が正しく隠れます。位置は `treat/meta.json` に入ります。
- `<名前>.view.json` は、画面の座標⇔院内の座標（メートル）の変換に使う値です。
