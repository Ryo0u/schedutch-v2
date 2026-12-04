'use client';

import { useMemo, useState } from 'react';
import { ja } from 'date-fns/locale';
import { CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatJSTCandidateDateLabel, toJSTDateOnly } from '@/lib/datetime';
import {
  buildCandidateDateMap,
  toCalendarDateKey,
} from '@/features/event-detail/lib/candidateDates';
import type { Candidate } from '@/features/event-detail/types';

interface CandidateDayPickerButtonProps {
  candidates: Pick<Candidate, 'id' | 'start_time'>[];
  activeId: string;
  onChange: (candidateId: string) => void;
}

/** スマホの 1 日表示で、表示中の候補日を示し、押すとカレンダーから選び直せる */
function CandidateDayPickerButton({
  candidates,
  activeId,
  onChange,
}: CandidateDayPickerButtonProps) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const candidateByDateKey = useMemo(() => buildCandidateDateMap(candidates), [candidates]);

  const activeIndex = candidates.findIndex((candidate) => candidate.id === activeId);
  const active = candidates[activeIndex];

  if (!active) return null;

  return (
    <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            className="bg-primary/35 text-accent-foreground hover:bg-primary/45 aria-expanded:bg-primary/45 font-bold"
          >
            <CalendarDays />
            {formatJSTCandidateDateLabel(active.start_time)}
            <span className="text-xs font-normal">
              （{activeIndex + 1}/{candidates.length}）
            </span>
          </Button>
        }
      />
      <PopoverContent className="w-auto">
        <Calendar
          mode="single"
          locale={ja}
          defaultMonth={toJSTDateOnly(active.start_time)}
          selected={toJSTDateOnly(active.start_time)}
          onSelect={(date) => {
            if (!date) return;
            const entry = candidateByDateKey.get(toCalendarDateKey(date));
            if (!entry) return;
            onChange(entry.id);
            setCalendarOpen(false);
          }}
          disabled={(date) => !candidateByDateKey.has(toCalendarDateKey(date))}
          className="p-0"
        />
      </PopoverContent>
    </Popover>
  );
}

export default CandidateDayPickerButton;
