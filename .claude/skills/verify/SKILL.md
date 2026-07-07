# verify — 家事の地図の実機検証レシピ

## ビルドと起動

```bash
npm run build
npx vite preview --port 4173 &   # http://localhost:4173
```

## ブラウザ駆動(Playwright)

- 実行環境のChromium: `/opt/pw-browsers/chromium-1194/chrome-linux/chrome` を `executablePath` に指定(`playwright install` はしない)
- `playwright-core` は devDependencies に入っている。スクラッチパッドのスクリプトから使うときは絶対パスでimportする:
  `import { chromium } from '/home/user/kaji-watcher/node_modules/playwright-core/index.mjs'`
- ビューポートはモバイル(390×844, deviceScaleFactor 2, hasTouch)

## 通しフロー(スモーク)

1. ウェルカム3枚 →「家のことを教える」
2. プロフィール5問(チップをクリック)→「地図の下書きをつくる」
3. ホーム →「仕分けをはじめる」→ よび名入力 →「仕分けをはじめる」
4. 仕分け: タップボタン(`← パートナー` `↓ だれも` `↑ ふたりで` `わたし →` `💡 この家事、初耳` `うちには無い`)で全カード回答。章の合間に「◯◯エリアへすすむ」ボタンが出るので押す。1回答ごとに~330ms待つ(飛翔アニメーション230ms)
5. 完了 → 交代画面 →「交代して仕分けをはじめる」→ ふたりめも同様
6. 結果6ステップを「つぎへ」で送る。リスト表示はanim-riseの完了を~800ms待ってからスクリーンショット
7. 「地図をながめる」→ ホームのカテゴリ別マップ

## 検証観点

- スワイプ: マウスドラッグでpointerイベント発火(60px超でオーバーレイ、80px超でコミット)
- 永続化: 仕分け途中で `page.reload()` → 進捗が維持されること
- 突合ロジックの実機確認: A/Bの回答パターンをi%7で組むと全判定類型が生成できる(scratchpadの drive.mjs 参照)

## 落とし穴

- 効果音はWebAudio。ヘッドレスでも落ちないが、音の検証は実機でしかできない
- `getByRole('button', { name: 'ない', exact: true })` は車/植物/ペットで複数ヒットする → `.first()` / `.nth(1)` で選ぶ
