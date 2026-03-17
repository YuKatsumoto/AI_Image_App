# AI Image App

プロンプト（テキスト指示）から画像を生成する Next.js + OpenAI のMVPアプリです。

## 機能

- プロンプト入力による画像生成
- サイズ選択（1024x1024 / 1536x1024 / 1024x1536）
- 生成枚数選択（1〜4枚）
- 生成結果の表示・ダウンロード
- 生成履歴の保存と表示
- 簡易レート制限（1分あたり12リクエスト/IP）

## 技術スタック

- Next.js (App Router, TypeScript)
- OpenAI Images API
- Prisma + SQLite
- Zod (入力バリデーション)

## セットアップ

1. 依存関係をインストール

```bash
npm install
```

2. 環境変数を設定

```bash
cp .env.example .env
```

`.env` の `OPENAI_API_KEY` を実際のキーへ変更してください。

3. DB マイグレーション

```bash
npm run db:migrate -- --name init
```

4. 開発サーバー起動

```bash
npm run dev
```

ブラウザで `http://localhost:3000` を開いて動作確認できます。
