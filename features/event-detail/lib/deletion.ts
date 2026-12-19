import { formatJSTDate } from '@/lib/datetime';

// 放置イベントの自動削除日時は DB の event_scheduled_deletion_at() が唯一の定義で、
// get_event の scheduled_deletion_at として配信される。ここでは保持期間を持たず、
// 受け取った日時から残り日数を求めるだけにする（保持期間の二重管理を避けるため）。

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface EventDeletionInfo {
  /** 自動削除される日時 */
  deletionDate: Date;
  /** 現在から削除までの残り日数（切り上げ）。期限を過ぎていれば 0 以下 */
  daysLeft: number;
}

/**
 * 自動削除予定日時（UTC ISO）から、削除日と残り日数を求める。
 */
export function getEventDeletionInfo(
  scheduledDeletionAt: string,
  now: Date = new Date(),
): EventDeletionInfo {
  const deletionDate = new Date(scheduledDeletionAt);
  const daysLeft = Math.ceil((deletionDate.getTime() - now.getTime()) / MS_PER_DAY);
  return { deletionDate, daysLeft };
}

/**
 * 削除予定の案内文を返す。
 *
 * 実際の削除は 1 日 1 回の定期実行（Vercel Cron）なので、期限からずれる分は「ごろ」で表す。
 * 期限を過ぎても次の実行までは残るため、その間は過ぎた期限の日付を添えて「まもなく」と伝える。
 * 日付を出さないと、いつ消えるか分からず回答の控えを取る判断ができない。
 */
export function formatDeletionNotice(deletionDate: Date, daysLeft: number): string {
  const date = formatJSTDate(deletionDate, { month: 'numeric', day: 'numeric' });
  if (daysLeft <= 0) {
    return `保存期限（${date}）を過ぎたため、まもなく自動的に削除されます`;
  }
  return `${date}ごろ（あと${daysLeft}日）に自動的に削除されます`;
}
