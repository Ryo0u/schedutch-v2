'use client';

import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { type DateRange } from 'react-day-picker';
import { addDays } from 'date-fns';
import { toast } from 'sonner';
import { eventCreateFormSchema, type EventCreateFormData } from '@/features/event-create/schema';
import { useCreateEvent } from '@/features/event-create/hooks/useCreateEvent';
import { jstWallTimeToISO } from '@/lib/datetime';
import { buildNewCandidateDates, startOfToday } from '@/features/event-create/lib/candidateDates';
import { buildPendingCandidatesErrorMessage } from '@/features/event-create/lib/candidateErrors';
import NewHero from './NewHero';
import EventInfoFields from './EventInfoFields';
import CandidatesFields from './candidates/CandidatesFields';
import CandidateList from './candidates/CandidateList';
import EventCreateActions from './EventCreateActions';
import EventCreatedDialog from './EventCreatedDialog';

export default function CreateEventContainer() {
  const form = useForm<EventCreateFormData>({
    resolver: zodResolver(eventCreateFormSchema),
    defaultValues: {
      title: '',
      password: '',
      comment: '',
      candidates: [],
    },
  });

  // 候補日の field array は同じ name で複数持つと fields が同期しないため、ここで1つだけ生成して配布する
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'candidates' });

  // カレンダーの選択範囲。送信時に「選んだが追加していない日付」を検出するため、ここで持つ
  const [selectedDates, setSelectedDates] = useState<DateRange | undefined>({
    from: startOfToday(),
    to: addDays(startOfToday(), 5),
  });
  const pendingDates = selectedDates
    ? buildNewCandidateDates(
        selectedDates,
        fields.map((item) => new Date(item.date)),
      )
    : [];

  const [showDialog, setShowDialog] = useState(false);
  const [createdEventId, setCreatedEventId] = useState<string | null>(null);
  const createEvent = useCreateEvent();

  const { isSubmitting } = form.formState;

  const onSubmit = async (values: EventCreateFormData) => {
    if (pendingDates.length > 0) {
      form.setError('candidates', {
        type: 'manual',
        message: buildPendingCandidatesErrorMessage(pendingDates.length),
      });
      return;
    }

    try {
      // 候補日データをUTC instant（ISO文字列）に整形
      // jstWallTimeToISO でカレンダー日付+時刻をJST壁時計として扱い正しいUTCに変換する
      const candidatesToInsert = values.candidates.map((c, index) => ({
        start_time: jstWallTimeToISO(c.date, c.startTime),
        end_time: jstWallTimeToISO(c.date, c.endTime),
        index_number: index,
      }));

      // supabase内でトランザクションを実装している
      const eventId = await createEvent.mutateAsync({
        title: values.title,
        password: values.password,
        comment: values.comment,
        candidates: candidatesToInsert,
      });

      // ダイアログを表示
      setCreatedEventId(eventId);
      setShowDialog(true);
    } catch {
      // 失敗の通知は QueryProvider の MutationCache が行う
    }
  };

  // 選択を変えたら、未追加の警告（送信時に手動で付けたもの）は消す。zod 由来のエラーは残す
  const handleSelectedDatesChange = (range: DateRange | undefined) => {
    setSelectedDates(range);
    if (form.formState.errors.candidates?.type === 'manual') {
      form.clearErrors('candidates');
    }
  };

  // 誤って押しても入力を失わないよう、確認ダイアログではなく取り消しを用意する
  const handleReset = () => {
    const previous = form.getValues();
    form.reset();
    toast('入力内容をリセットしました', {
      duration: 10000,
      action: {
        label: '元に戻す',
        // keepDefaultValues: 次のリセットで空の初期値に戻れるよう、defaultValues は書き換えない
        onClick: () => form.reset(previous, { keepDefaultValues: true }),
      },
    });
  };

  return (
    // onSubmit を form 側で受けないと、入力欄での Enter がネイティブ送信になりページがリロードされる
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <fieldset disabled={isSubmitting}>
        <div className="mx-auto mt-5 mb-8 flex w-full max-w-6xl flex-col items-stretch justify-center gap-8 sm:flex-row sm:items-end">
          <section className="max-w-xl flex-1 shrink-0 px-3">
            <NewHero />
            <EventInfoFields control={form.control} />
          </section>

          <section className="max-w-xl flex-1 px-3">
            <CandidatesFields
              control={form.control}
              fields={fields}
              append={append}
              selectedDates={selectedDates}
              onSelectedDatesChange={handleSelectedDatesChange}
              pendingCount={pendingDates.length}
            />
          </section>
        </div>

        <section className="mx-auto w-full max-w-6xl flex-row justify-center px-3">
          <CandidateList control={form.control} fields={fields} remove={remove} />
        </section>

        <section className="mx-auto mb-5 max-w-6xl px-3">
          <EventCreateActions isSubmitting={isSubmitting} onReset={handleReset} />
        </section>
      </fieldset>

      <EventCreatedDialog open={showDialog} onChangeOpen={setShowDialog} eventId={createdEventId} />
    </form>
  );
}
