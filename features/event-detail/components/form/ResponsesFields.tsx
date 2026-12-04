import { type Control, type FieldValues, useFieldArray } from 'react-hook-form';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ChevronLeft, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useDeviceType } from '@/hooks/useDeviceType';
import { buildResponseSlotMap } from '@/features/event-detail/lib/responses';
import { useResponseDrag } from '@/features/event-detail/hooks/useResponseDrag';
import StatusToggle from './StatusToggle';
import ResponsesGridFields from './ResponsesGridFields';
import ResponsesDayFields from './ResponsesDayFields';
import CandidateDayPickerButton from './CandidateDayPickerButton';
import CandidateDaySwitchActions from './CandidateDaySwitchActions';
import ResponsesOverviewList from './ResponsesOverviewList';
import type { Candidate, ResponseStatus } from '@/features/event-detail/types';
import type { ResponseFormValue } from '@/features/event-detail/schema';

type FormWithResponses = FieldValues & {
  responses: ResponseFormValue[];
};

interface ResponsesFieldsProps<T extends FormWithResponses> {
  control: Control<T>;
  data: {
    candidates: Pick<Candidate, 'id' | 'start_time' | 'end_time'>[];
  };
}

/**
 * 回答の入力欄。フォームの状態（responses）と塗り操作は共通にし、表示だけを画面幅で切り替える。
 * PC・タブレットは全日を見渡せる横グリッド、スマホはセルを大きく取れる 1 日ずつの縦表示。
 */
function ResponsesFields<T extends FormWithResponses>({ control, data }: ResponsesFieldsProps<T>) {
  const { fields, update } = useFieldArray({
    control: control as Control<FormWithResponses>,
    name: 'responses',
  });

  const [currentState, setCurrentState] = useState<ResponseStatus>('ok');
  const [activeCandidateId, setActiveCandidateId] = useState(data.candidates[0]?.id ?? '');
  // 1 日ずつの表示では他の日が見えないため、入力の途中でいつでも全日を見渡せるようにする
  const [overviewOpen, setOverviewOpen] = useState(false);
  const isMobile = useDeviceType() === 'mobile';

  const responseMap = buildResponseSlotMap(fields);
  const { containerHandlers } = useResponseDrag(fields, update, currentState);
  const dayTopRef = useRef<HTMLDivElement>(null);

  if (!isMobile) {
    return (
      <div className="w-full select-none" {...containerHandlers}>
        <StatusToggle value={currentState} onChange={setCurrentState} />
        <ResponsesGridFields candidates={data.candidates} responseMap={responseMap} />
      </div>
    );
  }

  const hasMultipleDays = data.candidates.length > 1;

  const handleDaySwitch = (candidateId: string) => {
    // 日によって行数が違うため、切り替え先の日を描画してからスクロール位置を決める
    flushSync(() => setActiveCandidateId(candidateId));
    dayTopRef.current?.scrollIntoView({ block: 'start' });
  };

  if (overviewOpen) {
    return (
      <div className="space-y-3">
        <Button type="button" variant="accent" size="sm" onClick={() => setOverviewOpen(false)}>
          <ChevronLeft />
          入力に戻る
        </Button>
        <ResponsesOverviewList
          candidates={data.candidates}
          responseMap={responseMap}
          onSelectCandidate={(candidateId) => {
            setActiveCandidateId(candidateId);
            setOverviewOpen(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="w-full select-none" {...containerHandlers}>
      {hasMultipleDays && (
        <div
          ref={dayTopRef}
          className="mb-4 flex scroll-mt-4 flex-wrap items-center justify-between gap-2"
        >
          <CandidateDayPickerButton
            candidates={data.candidates}
            activeId={activeCandidateId}
            onChange={setActiveCandidateId}
          />
          <Button type="button" variant="accent" onClick={() => setOverviewOpen(true)}>
            <List />
            一覧
          </Button>
        </div>
      )}
      <div className="flex gap-2">
        <ResponsesDayFields candidateId={activeCandidateId} responseMap={responseMap} />
        <div className="w-14 shrink-0">
          <StatusToggle value={currentState} onChange={setCurrentState} orientation="vertical" />
        </div>
      </div>
      {/* 1 日分を塗り終えた位置で切り替えられるよう、最終行の下に置く */}
      {hasMultipleDays && (
        <div className="mt-4">
          <CandidateDaySwitchActions
            candidates={data.candidates}
            activeId={activeCandidateId}
            onChange={handleDaySwitch}
          />
        </div>
      )}
    </div>
  );
}

export default ResponsesFields;
