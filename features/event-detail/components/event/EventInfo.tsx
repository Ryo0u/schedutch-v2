import { Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEvent } from '@/features/event-detail/hooks/useEvent';
import { formatDeletionNotice, getEventDeletionInfo } from '@/features/event-detail/lib/deletion';
import { formatJSTDate } from '@/lib/datetime';

interface EventInfoProps {
  eventId: string;
}

// 残りがこの日数以下なら、削除予定の案内を警告色で目立たせる
// （cron 未実行で期限を過ぎている場合も含む）
const DELETION_SOON_THRESHOLD_DAYS = 3;

function formatDateRange(startTimes: string[]): string | null {
  if (startTimes.length === 0) return null;
  const sorted = [...startTimes].sort();
  const fmt = (s: string) =>
    formatJSTDate(s, { month: 'numeric', day: 'numeric', weekday: 'short' });
  const first = fmt(sorted[0]!);
  const last = fmt(sorted[sorted.length - 1]!);
  return first === last ? first : `${first} 〜 ${last}`;
}

const isDeletionSoon = (daysLeft: number) => daysLeft <= DELETION_SOON_THRESHOLD_DAYS;

function EventInfo({ eventId }: EventInfoProps) {
  const { data } = useEvent(eventId);
  if (!data) return null;

  const dateRange = formatDateRange(data.candidates.map((c) => c.start_time));
  const deletionInfo = getEventDeletionInfo({
    createdAt: data.created_at,
    userUpdatedAts: data.users.map((u) => u.updated_at),
  });

  return (
    <div className="mt-5 flex flex-col gap-2">
      <h1 className="text-foreground border-primary border-l-[3px] pl-4 text-4xl leading-tight font-black tracking-tight wrap-anywhere">
        {data.title}
      </h1>
      {data.comment && (
        <p className="text-muted-foreground pl-4 text-sm leading-relaxed">{data.comment}</p>
      )}
      <p className="text-muted-foreground mt-1 flex items-center gap-2 pl-4 text-xs">
        {dateRange && <span>{dateRange}</span>}
        {dateRange && <span aria-hidden>·</span>}
        <span>候補日 {data.candidates.length}件</span>
        <span aria-hidden>·</span>
        <span>回答済み {data.users.length}人</span>
      </p>
      {deletionInfo && (
        // 知らないうちに回答が消えるのを防ぐため、削除が近いときは警告色で目立たせる。
        // ダークの destructive は背景に対して 4.37:1 なので、太字にして HIG の基準（太字は 3:1）を満たす
        <p
          className={cn(
            'flex items-center gap-1.5 pl-4 text-xs',
            isDeletionSoon(deletionInfo.daysLeft)
              ? 'text-destructive font-bold'
              : 'text-muted-foreground',
          )}
        >
          <Clock className="size-3.5 shrink-0" aria-hidden />
          {formatDeletionNotice(deletionInfo.deletionDate, deletionInfo.daysLeft)}
        </p>
      )}
    </div>
  );
}

export default EventInfo;
