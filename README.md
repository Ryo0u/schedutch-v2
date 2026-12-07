# SCHEDUTCH (スケダッチ)

### ログイン不要の日程調整ツール
**サービスURL** https://schedutch-v2.vercel.app/

## 概要
SCHEDUTCHは、大量の日程調整を一瞬で完結させるためのWebアプリケーションです。
幹事が発行したURLを共有するだけで、参加者はアカウント作成せずに回答できます。集まった回答から、選択した参加者の予定が合う日時をシステムが自動で抽出します。

詳しい仕様は [docs/](docs/README.md) を、開発規約（コーディング・Git・ディレクトリ構成）は [.claude/CLAUDE.md](.claude/CLAUDE.md) を参照してください。

## 開発背景
私の所属するサークルでは、パフォーマンスの練習時間を確保するために、何度も日程調整を行う必要がありました。その際、既存の日程調整ツールを利用していましたが、運用する中で2つの大きな課題に直面していました。

1. **モバイル端末での操作性・視認性の不足**\
既存ツールはPCでの利用が前提のような設計が多く、スマホからだと予定の表が一目で見渡せなかったり、回答ステップが多かったりと、急な予定の変更などがしにくい状況でした。

2. **集計・共有における二度手間の発生**\
既存ツールは回答を集める機能はあっても、その後の決定した日時の共有が自動化されていませんでした。集計が終わると、集まった表を目視で確認し、「◯月◯日 00:00〜00:00 全員出席可能」といった情報を手動で抽出し、LINE等に転記する作業が毎回発生していました。頻繁な調整が必要な環境において、この作業は予定調整における一番の負担となっていました。

これらの課題を解決すべく、他の既存ツールも検討しましたが、無料かつニーズに合致するものは見当たりませんでした。そこで、「ないのなら、理想のものを自分で作ろう」と考え、SCHEDUTCH の開発に至りました。

## 主な機能
- **イベントの作成**\
イベント名・コメント・パスワードを入力し、カレンダーから候補日と時間を選びます。イベントを作成するとURLが発行され、参加者に共有するだけで準備は完了です。
- **日程への回答**\
共有されたURLからアクセスするだけで、アカウント登録やログインの手間なく即座に回答できます。
回答画面では、名前・パスワード・コメントを入力し、候補日ごとに30分刻みのタイムスロットへ「参加(◯)・未定(△)・不参加(×)」を塗って回答します。
- **回答の確認と集計**\
参加者の回答は一覧表で表示され、空き状況をひと目で把握できます。
集計機能により、「選択した参加者全員が空いている時間」や「N人以上が空いている時間」を、未定(△)を含めるか・連続時間・日付範囲といった条件つきで抽出できます。抽出結果はテキスト形式で表示されるため、そのままLINE等のチャットツールへ転記して決定事項を共有できます。
- **放置イベントの自動削除**\
回答者がいないイベントは作成から60日、回答者がいるイベントは最後の回答更新から30日で自動的に削除されます。削除予定日はイベント画面に表示されます。

---
### イメージ画像

| イベント作成 | 日程への回答 |
| :---: | :---: |
| ![イベント作成](public/lp/step-1-desktop.webp) | ![日程への回答](public/lp/step-2-desktop.webp) |
| **回答の確認** | **予定の抽出** |
| ![回答の確認](public/lp/step-3-desktop.webp) | ![予定の抽出](public/lp/step-4-desktop.webp) |

## 使用技術
<div align="center">

| カテゴリ | 使用技術 |
| :---: | :--- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui |
| **State / Form** | TanStack Query, react-hook-form, zod |
| **Backend / Database** | Supabase (PostgreSQL + RPC。認証機能は不使用) |
| **Testing** | Vitest |
| **Infrastructure** | Vercel (Hosting / Cron), GitHub Actions (CI / DBマイグレーション) |
| **Lint / Format** | ESLint / Prettier |

</div>

## データベース設計
```mermaid
erDiagram
    events ||--|{ candidates : ""
    events ||--|{ users : ""
    candidates ||--|{ responses : ""
    users ||--|{ responses : ""

    events {
        uuid id PK
        text title
        text comment
        text password_digest
        timestamptz created_at
    }

    candidates {
        uuid id PK
        uuid event_id FK
        timestamptz start_time
        timestamptz end_time
        int index_number
    }

    users {
        uuid id PK
        uuid event_id FK
        text name
        text comment
        text password_digest
        timestamptz created_at
        timestamptz updated_at
    }

    responses {
        uuid id PK
        uuid user_id FK
        uuid candidate_id FK
        text status
        timestamptz time
    }
```

## テーブル設計の補足

- **events（イベント）**\
  `id` は UUID v4 で、イベントURLにそのまま使います。`password_digest` は、イベントの編集・削除時の照合に使います。
- **candidates（候補日時）**\
  1つのイベントに紐付く候補日の開始〜終了を保持します。
- **users（回答者）**\
  アカウントを作らない設計のため、回答者は各イベントに直接紐付けます。`password_digest` は、本人が後から回答を編集・削除するための照合に使います。`updated_at` は自動削除の「最終アクティビティ」判定にも使います。
- **responses（回答）**\
  30分単位のコマごとに `status`（`ok` / `maybe` / `ng`）を保持します。

スキーマ・RPC・RLS の詳細は [docs/database.md](docs/database.md) を参照してください。

## こだわった実装
### 1. ログイン不要とセキュリティの両立
アカウント作成なしで全機能を使える設計にこだわりました。
- **URLが秘密になる読み取り**: テーブルへの直接アクセスは RLS と権限で全面封鎖し、読み書きともに Supabase の RPC 経由に限定しています。読み取り RPC は引数のイベント配下だけを返すため、イベントIDを知らない第三者は1行も取得できません。
- **サーバー側のパスワード処理**: パスワードのハッシュ化と照合は RPC 内の `crypt()` で行い、`password_digest` はクライアントに配信しません。回答者ごとに任意のパスワードを設定でき、自分の回答だけを後から編集・削除できます。

### 2. 予定抽出機能
全員の予定を合わせるだけでなく、その場の状況に応じて柔軟に調整できるようにしました。
- **条件つきの抽出**: 参加者を選んで「全員が空いている時間」を探す方法と、「N人以上が空いている時間」を探す方法を選べます。未定(△)を含めるか、連続時間、日付範囲でも絞り込めます。
- **コピーしやすいテキスト出力**: 抽出結果をシンプルなテキストにしているため、コピーした後に場所や持ち物などをチャットツール上で追記できます。

### 3. モバイルファーストなUI/UX
スマホで使いにくいという既存ツールの課題を解決するため、レスポンシブ設計にこだわりました。
- **情報の可視化**: 画面幅が狭い端末でも、誰が回答済みか、どの日が有力かが一目で把握できるレイアウトにしています。
- **UIの一貫性**: PCで回答の表を見渡す使い勝手を、モバイルの小さな画面でも再現することを目指しました。

### 4. 機能単位のディレクトリ構成
`features/` 配下に機能ごとの UI・API・hook・型を凝集させ、feature 間の直接 import を禁止しています。Supabase へのアクセスは `api/` に集約し、TanStack Query の hook 経由で使います。

## セットアップ

```bash
npm install
npm run env:local   # .env.local をローカル Supabase 向けに設定
npm run db:start    # ローカル Supabase 起動（Docker Desktop が必要）
npm run db:reset    # マイグレーション適用 + seed 投入 + 型生成
npm run dev         # 開発サーバー起動 (localhost:3000)
```

`.env.local` には以下を設定します（`env:local` で既定値が入ります）。

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

## コマンド

```bash
npm run dev          # 開発サーバー起動 (localhost:3000)
npm run build        # プロダクションビルド
npm run lint         # ESLint
npm run format       # Prettier によるフォーマット
npm run format:check # Prettier の差分チェック
npm run test         # Vitest
npm run db:start     # ローカル Supabase 起動
npm run db:reset     # マイグレーション全適用 + seed 投入 + 型生成
npm run db:stop      # ローカル Supabase 停止
```
