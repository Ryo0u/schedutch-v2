import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Candidate } from '@/features/event-detail/types';

interface CandidateDaySwitchActionsProps {
  candidates: Pick<Candidate, 'id'>[];
  activeId: string;
  onChange: (candidateId: string) => void;
}

/** スマホの 1 日表示で、前後の候補日に切り替える */
function CandidateDaySwitchActions({
  candidates,
  activeId,
  onChange,
}: CandidateDaySwitchActionsProps) {
  const activeIndex = candidates.findIndex((candidate) => candidate.id === activeId);
  if (activeIndex === -1) return null;

  const prev = candidates[activeIndex - 1];
  const next = candidates[activeIndex + 1];

  return (
    <div className="flex justify-between">
      <Button
        type="button"
        variant="accent"
        size="lg"
        className="w-14"
        aria-label="前の候補日"
        disabled={!prev}
        onClick={() => prev && onChange(prev.id)}
      >
        <ChevronLeft />
      </Button>
      <Button
        type="button"
        variant="accent"
        size="lg"
        className="w-14"
        aria-label="次の候補日"
        disabled={!next}
        onClick={() => next && onChange(next.id)}
      >
        <ChevronRight />
      </Button>
    </div>
  );
}

export default CandidateDaySwitchActions;
