import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import { RESPONSE_STATUSES, STATUS_META } from '@/features/event-detail/lib/status';
import type { ResponseStatus } from '@/features/event-detail/types';

interface StatusToggleProps {
  value: ResponseStatus;
  onChange: (status: ResponseStatus) => void;
  /** スマホではセルの右の余白に縦に並べ、追従してもセルに重ならないようにする */
  orientation?: 'horizontal' | 'vertical';
}

function StatusToggle({ value, onChange, orientation = 'horizontal' }: StatusToggleProps) {
  const isVertical = orientation === 'vertical';

  return (
    // 横並びは左寄せだと追従中に左の日付ラベルと重なるため右に寄せる。
    // 行の空白部分が下のセルへの操作を遮らないよう、ボタン以外は素通りさせる
    <div
      className={cn(
        'pointer-events-none sticky top-0 z-40 flex justify-end *:pointer-events-auto',
        !isVertical && 'left-0 mb-2',
      )}
    >
      <ToggleGroup
        size="sm"
        orientation={orientation}
        className={cn(isVertical && 'flex-col')}
        spacing={2}
        variant="outline"
        value={[value]}
        onValueChange={(groupValue) => {
          const next = groupValue[0] as ResponseStatus | undefined;
          if (next) onChange(next);
        }}
      >
        {RESPONSE_STATUSES.map((status) => {
          const meta = STATUS_META[status];
          return (
            <ToggleGroupItem
              key={status}
              value={status}
              className={cn(
                isVertical
                  ? 'bg-accent dark:bg-primary/20 text-accent-foreground h-10 w-11 flex-col gap-0 border-transparent px-0 text-[10px] leading-tight'
                  : 'bg-background text-muted-foreground',
                value === status && cn('shadow-sm', meta.toggleActiveClass),
              )}
            >
              {isVertical ? (
                <>
                  <span>{meta.symbol}</span>
                  <span>{meta.label}</span>
                </>
              ) : (
                <span>
                  {meta.label}（{meta.symbol}）
                </span>
              )}
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
    </div>
  );
}

export default StatusToggle;
