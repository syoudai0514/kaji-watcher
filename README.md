# 家事の地図(kaji-no-chizu)

見えない家事の可視化ボード。「名もなき家事」を含む200項目以上の家事データベースを夫婦それぞれがスワイプで仕分け、ふたりの認識のズレを「発見」として突き合わせるモバイルファーストWebアプリ。

責め合いの道具にしない、が最重要の設計思想です。詳細は [docs/phase0-product-design.md](docs/phase0-product-design.md) を参照。

## 開発

```bash
npm install
npm run dev        # 開発サーバー
npm test           # Vitest(突合・集計・デッキ生成ロジック)
npm run typecheck  # 型チェック
npm run build      # 本番ビルド
npm run preview    # ビルドのプレビュー
```

## 構成

| パス | 役割 |
|---|---|
| `src/data/tasks.json` | 家事データベース(206項目、JSON外部化) |
| `src/logic/reconcile.ts` | 認識ズレ突合(16通りマトリクス・発見ランキング) |
| `src/logic/aggregate.ts` | 認知負荷加重の負担集計 |
| `src/logic/deck.ts` | 家庭プロフィールによるデッキ絞り込み(上限120) |
| `src/store/useAppStore.ts` | Zustand ストア(localStorage 永続化) |
| `src/sync/SyncAdapter.ts` | 同期抽象化(フェーズ1は NullAdapter) |
| `src/components/` | 画面(ウェルカム/プロフィール/仕分け/交代/結果5幕/設定) |

## フェーズ状況

- [x] フェーズ0: プロダクトデザインドキュメント
- [x] フェーズ1: 仕分けセッション+突合結果MVP(1台交互モード)
- [ ] フェーズ2: 共有コード同期・感謝スタンプ・無法地帯の引き取りフロー
- [ ] フェーズ3: 季節リマインド・家事総選挙・演出強化
