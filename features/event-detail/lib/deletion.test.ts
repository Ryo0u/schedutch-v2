import { describe, it, expect } from 'vitest';
import { formatDeletionNotice, getEventDeletionInfo } from './deletion';

const now = new Date('2026-08-29T00:00:00.000Z');

describe('getEventDeletionInfo', () => {
  it('予定日時と残り日数（切り上げ）を返す', () => {
    const info = getEventDeletionInfo('2026-09-30T00:00:00.000Z', now);
    expect(info.deletionDate.toISOString()).toBe('2026-09-30T00:00:00.000Z');
    expect(info.daysLeft).toBe(32);
  });

  it('端数の日は切り上げる', () => {
    expect(getEventDeletionInfo('2026-08-30T01:00:00.000Z', now).daysLeft).toBe(2);
  });

  it('期限を過ぎていれば daysLeft は 0 以下', () => {
    expect(getEventDeletionInfo('2026-08-01T00:00:00.000Z', now).daysLeft).toBeLessThanOrEqual(0);
  });
});

describe('formatDeletionNotice', () => {
  // 2026-09-30T00:00Z は JST で 9/30 09:00
  const deletionDate = new Date('2026-09-30T00:00:00.000Z');

  it('残り日数があれば JST の日付と残り日数を出す', () => {
    expect(formatDeletionNotice(deletionDate, 32)).toBe(
      '9/30ごろ（あと32日）に自動的に削除されます',
    );
  });

  it('残りが少なくても日付を出す（いつ消えるか分かるように）', () => {
    expect(formatDeletionNotice(deletionDate, 1)).toBe('9/30ごろ（あと1日）に自動的に削除されます');
  });

  it('期限を過ぎていれば過ぎた期限の日付を添える（定期削除の実行待ち）', () => {
    expect(formatDeletionNotice(deletionDate, 0)).toBe(
      '保存期限（9/30）を過ぎたため、まもなく自動的に削除されます',
    );
    expect(formatDeletionNotice(deletionDate, -2)).toBe(
      '保存期限（9/30）を過ぎたため、まもなく自動的に削除されます',
    );
  });

  it('JST の日付で出す（UTC では前日でも JST で日付が変わる場合）', () => {
    // 2026-09-29T16:00Z は JST で 9/30 01:00
    expect(formatDeletionNotice(new Date('2026-09-29T16:00:00.000Z'), 5)).toBe(
      '9/30ごろ（あと5日）に自動的に削除されます',
    );
  });
});
