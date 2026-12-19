# イベント閲覧・回答（`/event/[id]`）

実装: `features/event-detail/`（コンテナ: `components/EventContainer.tsx`）

## ページ構成

`EventContainer` が `useEvent`（TanStack Query）でイベント一式（events + candidates + users + responses の結合クエリ）を取得する。ロード中は `EventSkeleton`、失敗時はエラーメッセージを表示する。

埋め込みリレーションの並び順はクエリ側で明示する。候補日は `start_time` 昇順、参加者は `created_at` 昇順。PostgREST は `order` 指定が無い場合の順序を保証しないため、これが無いと予定一覧・サイドナビカレンダー・回答グリッドの表示順が不定になる。候補日に `index_number`（追加順）を使わないのは、作成画面の候補日一覧が日付昇順で表示されており、詳細画面と並びがズレるため。

各セクションは `data` を prop で受け取らず、`eventId` を受けて自身で `useEvent` する（キャッシュ共有により再フェッチは起きない）。

| セクション | 実装 | 内容 |
|---|---|---|
| イベント情報 | `components/event/EventInfo.tsx` | タイトル・コメント・日付範囲・候補日件数・回答者数・自動削除予定日 |
| 参加者一覧 | `components/users/UsersInfo.tsx` | 回答者の一覧と編集・削除の入り口。0 件のときは空表示に「予定を回答する」（`JoinButton`）を置く |
| 予定一覧 | `components/responses/ResponsesInfo.tsx` | 全員の回答をグリッド表示 |
| 予定抽出 | `components/extract/ExtractPanel.tsx` | 条件抽出（→ [extract.md](extract.md)） |

予定一覧・予定抽出は `ExtractSlotsProvider`（Context）で包まれ、抽出結果のハイライト状態を共有する。画面幅 lg 以上ではサイドナビ（`EventSideNav`）を表示する。本文と同じ `flex` コンテナ内で `sticky` 配置され、本文の左に並ぶ。項目は各セクションへのページ内リンクで、現在地は `IntersectionObserver` で判定する（`sidebar/hooks/useNavScroll.ts`）。ヘッダー直下の帯に入っている一番上のセクション・候補日を現在地とし、ページ末尾では「集計・抽出」を現在地とする。

サイドナビの「予定一覧」アコーディオンを開くと、候補日一覧を `CandidateList.tsx` がカレンダー形式（`components/ui/calendar.tsx`）で表示する。候補日以外の日付は選択不可、スクロール中の現在アクティブな候補日はハイライトされ表示月も自動追従する。候補日をクリックすると該当セクションへ `scrollIntoView` する。

リンクカード（OGP）用に、`app/event/[id]/page.tsx` の `generateMetadata` がサーバー側で `getEventTitle` によりイベントのタイトルだけを取得し、`title`（`<イベント名> | schedutch`）と `openGraph` に流す。description は固定文で、コメント本文は URL 転送先で内容が見えないよう載せない。イベントが存在しない場合・取得に失敗した場合は `app/layout.tsx` の既定メタデータにフォールバックする。

`EventInfo` は自動削除予定日も表示する（`features/event-detail/lib/deletion.ts`）。削除予定日時は DB が計算して `get_event` の `scheduled_deletion_at` で返す（フロントは保持期間を持たず、残り日数の計算と表示だけ行う）。削除は 1 日 1 回の定期実行なので「9/30ごろ（あと3日）」のように日付を「ごろ」で出す。期限を過ぎて実行待ちのあいだは「保存期限（9/30）を過ぎたため、まもなく自動的に削除されます」と過ぎた期限を添える（`formatDeletionNotice`）。残り3日以内と期限超過は、見落とさないよう警告色（`text-destructive`）の太字にする。削除の仕組み自体は → [database.md](database.md#自動削除)。

## 回答フロー（新規参加）

`components/responses/JoinButton.tsx` →「予定を回答する」→ `components/responses/ResponsesDialog.tsx`（ダイアログ）。

1. **参加者情報**（`components/form/UserInfoFields.tsx`）: 名前・コメント・パスワードを入力。
   - バリデーション（`schema.ts` の `userFormSchema`）: 名前 1〜10 文字 / コメント 100 文字以内 / パスワード 3〜12 文字。
2. **回答グリッド**（`components/form/ResponsesFields.tsx`）: ダイアログを開くと候補日ごとに `start_time`〜`end_time` を 30 分刻みで展開し、全スロットを `status: "ok"` で初期化する。下書きが残っている場合はそちらを復元する（下記）。
3. 送信: RPC `save_user_responses` でユーザーと回答をまとめて保存する（パスワードは平文で渡し、RPC 内でハッシュ化される）。

### 入力の保護（新規回答）

他の参加者の回答を見るために一度ダイアログを閉じても、入力をやり直さずに済むようにしている。

- 背景クリックでは閉じない（`disablePointerDismissal`）。
- ×・Esc・フッターの「閉じる」は、いずれも確認なしで閉じる。入力は下書きとして残るため失われない。
- スマホ幅では入力領域を広く取るため、フッターの「閉じる」を出さない（閉じるのは右上の ×）。編集ダイアログの「キャンセル」も同様。
- 下書きは `hooks/useResponseDraft.ts` が sessionStorage に保存する。入力が始まってから（`isDirty`）500ms のデバウンスで書き込み、閉じる直前に書き切る。
- 入力中はフッター上部に「入力内容は自動で保存されます」と表示する。閉じても消えないことを、閉じる前に伝えるため。
- 下書きが残っている状態で回答ダイアログを開こうとすると、`responses/ResponseDraftDialog.tsx` が先に出て、続きから入力するか最初から入力するかを選ばせる。黙って復元すると、書き直したい人が一度開いてから破棄する遠回りを強いられるため。
- 下書きは送信成功時と、「最初から入力する」を選んだときに削除する。
- パスワードは下書きに含めないため、復元後も入力し直す必要がある。
- 保存形式の検証は `lib/responseDraft.ts`。版数違い・壊れた JSON・現在の候補日に無い `candidate_id` を含むものは復元せず破棄する。

参加者の編集（`UserEditDialog`）はサーバーの現在値が正なので下書きの対象外。閉じると変更が失われるため、×・Esc・「キャンセル」のいずれでも、未保存の変更があれば `shared/UnsavedChangesDialog.tsx` で確認する（`hooks/useDirtyCloseGuard.ts`）。

### 回答グリッドの操作（新規・編集で共用）

- 上部の `ToggleGroup` で塗るステータスを選択: `ok` = 参加（⚫︎ 青）/ `maybe` = 未定（▲ 黄）/ `ng` = 不参加（✖︎ 灰）。
- PC・タブレット（`components/form/ResponsesGridFields.tsx`）: 候補日ごとのテーブルに `TIME_OPTIONS` の 30 分刻みで列が並び、候補の時間範囲外のセルは無効表示。
- スマホ（`components/form/ResponsesDayFields.tsx`）: 1 日ずつ、30 分 1 行で縦に並べる。候補の時間範囲外の行は描画しない。塗るセルは `touch-none` でなぞり操作に使うため、縦スクロールは左の時刻ラベル列か右の余白で行う。塗るステータスの切り替えは右の余白に縦に並べ、スクロールに追従させる。
  - 候補日が 2 日以上のときは、上部の日付（`components/form/CandidateDayPickerButton.tsx`）から Popover のカレンダーを開き、任意の候補日へ移動できる（候補日以外は選択不可。サイドナビのカレンダーと `lib/candidateDates.ts` を共用）。最終行の下の前後ボタン（`components/form/CandidateDaySwitchActions.tsx`）では前後の候補日に切り替わり、日付の位置までスクロールする。
  - 候補日が 2 日以上のときは「一覧」で、入力の途中でもいつでも全日の縮小グリッド（`ResponsesOverviewList.tsx`）を開ける。行をタップするとその日の入力に移る。
- マウス・タッチ・ペンのいずれも、セルを押してなぞると連続して塗れる（Pointer Events。`elementFromPoint` + `data-index` でセル特定）。グリッドの外に出ても、離すまでは戻れば続きを塗れる。
- 表示の切り替えは `ResponsesFields.tsx` が行い、フォームの状態（`responses`）・塗り操作（`useResponseDrag`）・下書きは画面幅によらず共通。

## 参加者の編集・削除

編集フローは「事前検証 → 検証済み平文の引き回し → 更新 RPC で再検証」の 3 段階（パスワード照合は常にサーバー側）。

1. `UserEditPasswordDialog`: 本人パスワードを入力し、RPC `verify_user_password` で事前検証する（真偽値を返す read 用途）。
2. 検証 OK なら平文パスワードを親コンポーネントが保持し、`UserEditDialog` を開く。
3. 名前・コメント・回答を編集し、RPC `update_user_with_responses` で更新する（RPC 内で再照合。回答は全削除 → 洗い替え insert）。

削除は 2 経路あり、どちらも RPC `delete_user`（**本人パスワード or イベントパスワードのいずれか一致**で削除可）:

- 参加者行のゴミ箱ボタン → `UserDeleteDialog`（本人による削除を想定）
- 幹事メニュー → `UserDeletePickerDialog`（パスワード入力 + ラジオで対象参加者を選択。選び間違いに気づけるよう、送信ボタンに「◯◯ さんを削除する」と対象者名を出す）

## 幹事用メニュー（`components/event/MenuButton.tsx`）

ドロップダウンから以下を実行できる。パスワード付き操作の不一致エラーは `isPasswordError()`（SQLSTATE `PWD01` 判定）でフィールドエラーにマッピングする。

| 操作 | ダイアログ | RPC | 備考 |
|---|---|---|---|
| イベント編集 | `EventEditDialog` | `update_event` | タイトル・コメントを編集用パスワードで更新 |
| 共有 | `EventShareDialog` | — | 共有 URL（→ [event-create.md](event-create.md#作成完了ダイアログcomponentseventcreateddialogtsx)）を表示・クリップボードコピー |
| イベント削除 | `EventDeleteWarningDialog` → `EventDeleteDialog` | `delete_event` | 先に警告（回答者数と取り消せない旨）を出し、「削除に進む」でパスワード入力へ。イベント一式を削除し、成功で `/` へ遷移 |
| 参加者削除 | `UserDeletePickerDialog` | `delete_user` | 上記参照 |

## データ更新パターン

mutation は `hooks/useEventMutations.ts` の hook（`useSaveResponses` / `useUpdateUser` / `useDeleteUser` / `useDeleteEvent`）を使う。成功時に hook 内で `eventKeys.detail(eventId)` を `invalidateQueries` するため、`onSuccess` / `refresh` の prop drilling は行わない。

失敗時の通知は `components/providers/QueryProvider.tsx` の `MutationCache.onError` に集約している。各 mutation hook は `meta.errorMessage` に操作名を含む文言（例: 「回答の保存に失敗しました」）を宣言するだけで、コンポーネントの catch はダイアログを閉じない等の後処理だけを持つ。通知内容は `lib/rpcErrors.ts` の分類で決まる。

| 分類 | 通知 |
|---|---|
| パスワード不一致（`PWD01`） | トーストは出さず、各フォームが入力欄のエラーとして表示する |
| 未存在（`NTF01`） | 「削除された可能性があります」のトーストを出し、全 query を再取得する。イベント自体が消えていれば not-found 画面に切り替わる |
| 競合（`CNF01`） | RPC のメッセージ（「既に登録されている予定と時間が重なっています」等）をトーストに出し、全 query を再取得する |
| 通信エラー | 「接続を確認して、もう一度お試しください」のトースト |
| 想定外 | `meta.errorMessage` のトースト |

mutation は自動で再試行しない（TanStack Query の既定のまま）。RPC は POST で、応答だけが失われた場合に再送すると回答や予定が二重に作成されるため。query は未存在（`get_event` の `NTF01`）のときだけ再試行せず即座に失敗させ、not-found 画面を遅らせない。
