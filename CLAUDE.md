# 作業ルール

## GitHub にプッシュするときは、Claude のアーティファクトにも反映する（ユーザーの指示）

1. `npm run build` で `dist/` を作る（vite の `base` は `./` のまま。アーティファクトは相対パスで読む）。
2. `mcp__claude-artifacts__publish_files` で `dist/` 内の全ファイルを公開する。
   - 既存アーティファクト: slug `70802481-f020-4cfa-a582-b9b07a1f2b2b`（`get_artifact` で base_version を取得、`mode: "replace"`）。
   - 新しいビルドではJS/CSSのファイル名のハッシュが変わるので、古いものは replace で消える。
3. `git push` と同じタイミングで行い、公開URLを報告する。
