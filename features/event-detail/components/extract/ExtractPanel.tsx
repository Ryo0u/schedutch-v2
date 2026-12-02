import { Check, Copy } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldLabel } from '@/components/ui/field';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { useEvent } from '@/features/event-detail/hooks/useEvent';
import { formatExtractedBlocks } from '@/features/event-detail/lib/extractSlots';
import { useExtractSlotsContext } from './ExtractSlotsContext';
import ParticipantSelector from './ParticipantSelector';
import ExtractFilters from './ExtractFilters';
import ExtractBlockList from './ExtractBlockList';

function ExtractPanel({ eventId }: { eventId: string }) {
  const { data } = useEvent(eventId);
  const extract = useExtractSlotsContext();
  const { copied, copy } = useCopyToClipboard();

  if (!data) return null;

  // 回答が無いうちは選べる参加者がいないため、条件入力ではなく何ができる場所かだけを示す
  if (data.users.length === 0) {
    return (
      <Card className="shadow-primary/10 ring-primary/20 shadow-md">
        <CardHeader>
          <CardTitle className="text-xl font-black">予定抽出</CardTitle>
          <CardDescription>回答が集まると、全員の都合が合う時間を抽出できます</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const extractDisabledReason =
    extract.activeTab === 'people'
      ? extract.selectedUserIds.size === 0
        ? '参加者を1人以上選んでください'
        : null
      : extract.selectedHeadcounts.size === 0
        ? '人数を選んでください'
        : null;

  return (
    <Card className="shadow-primary/10 ring-primary/20 shadow-md">
      <CardHeader>
        <CardTitle className="text-xl font-black">予定抽出</CardTitle>
        <CardDescription>
          回答した参加者の予定から条件に合った日程を抽出することができます
        </CardDescription>
      </CardHeader>
      <Separator />
      <CardContent className="flex flex-col gap-5 sm:flex-row">
        <div className="flex flex-1 flex-col">
          <ParticipantSelector
            users={data.users}
            activeTab={extract.activeTab}
            selectedUserIds={extract.selectedUserIds}
            selectedHeadcounts={extract.selectedHeadcounts}
            onTabChange={extract.handleTabChange}
            onToggleUser={extract.toggleUserId}
            onToggleHeadcount={extract.toggleHeadcount}
          />

          <Separator className="mb-5" />

          <div className="mb-5 flex-2">
            <ExtractFilters
              includeMaybe={extract.includeMaybe}
              onIncludeMaybeChange={extract.setIncludeMaybe}
              isDurationEnabled={extract.isDurationEnabled}
              onIsDurationEnabledChange={extract.setIsDurationEnabled}
              minDuration={extract.minDuration}
              onMinDurationChange={extract.setMinDuration}
              isDateRangeEnabled={extract.isDateRangeEnabled}
              onIsDateRangeEnabledChange={extract.setIsDateRangeEnabled}
              dateRange={extract.dateRange}
              onStartDateChange={extract.handleStartDateChange}
              onEndDateChange={extract.handleEndDateChange}
              availableDates={extract.availableDates}
            />
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={extract.handleReset} className="flex-1">
              条件をリセット
            </Button>
            <Button
              onClick={extract.handleExtractSlots}
              disabled={extractDisabledReason !== null}
              aria-describedby={extractDisabledReason ? 'extract-disabled-reason' : undefined}
              className="flex-2"
            >
              抽出する
            </Button>
          </div>
          {/* 押せない理由をボタンの近くに出す（無効なボタンだけでは何が足りないか分からないため） */}
          <p
            id="extract-disabled-reason"
            aria-live="polite"
            className="text-muted-foreground mt-2 min-h-4 text-right text-xs"
          >
            {extractDisabledReason}
          </p>
        </div>

        <div className="flex flex-1 flex-col gap-3">
          <div className="border-input rounded-md border">
            <div className="text-muted-foreground flex items-center justify-between border-b px-3 py-1 text-sm">
              抽出結果
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="抽出結果をコピー"
                disabled={extract.extractedBlocks.length === 0}
                onClick={() => copy(formatExtractedBlocks(extract.extractedBlocks))}
              >
                {copied ? <Check /> : <Copy />}
              </Button>
            </div>
            <ExtractBlockList />
          </div>
          <Field orientation="horizontal" className="justify-start gap-2">
            <Checkbox
              id="highlight-toggle"
              checked={extract.isHighlightEnabled}
              onCheckedChange={(checked) => extract.setIsHighlightEnabled(!!checked)}
            />
            <FieldLabel htmlFor="highlight-toggle" className="cursor-pointer text-sm">
              抽出結果を予定一覧にハイライト表示する
            </FieldLabel>
          </Field>
        </div>
      </CardContent>
    </Card>
  );
}

export default ExtractPanel;
