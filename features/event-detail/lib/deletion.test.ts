import { describe, it, expect } from 'vitest';
import { formatDeletionNotice, getEventDeletionInfo } from './deletion';

const now = new Date('2026-08-29T00:00:00.000Z');

describe('getEventDeletionInfo', () => {
  it('回答者ゼロなら作成日時から60日後が削除日', () => {
    const info = getEventDeletionInfo(
      { createdAt: '2026-08-01T00:00:00.000Z', userUpdatedAts: [] },
      now,
    );
    expect(info?.deletionDate.toISOString()).toBe('2026-09-30T00:00:00.000Z');
    expect(info?.daysLeft).toBe(32);
  });

  it('回答者ありなら最新の updated_at から30日後が削除日', () => {
    const info = getEventDeletionInfo(
      {
        createdAt: '2026-01-01T00:00:00.000Z',
        userUpdatedAts: ['2026-08-10T00:00:00.000Z', '2026-08-20T00:00:00.000Z'],
      },
      now,
    );
    expect(info?.deletionDate.toISOString()).toBe('2026-09-19T00:00:00.000Z');
    expect(info?.daysLeft).toBe(21);
  });

  it('回答者ありのとき作成日時は無視する（古くても最終アクティビティ基準）', () => {
    const info = getEventDeletionInfo(
      { createdAt: '2020-01-01T00:00:00.000Z', userUpdatedAts: ['2026-08-25T00:00:00.000Z'] },
      now,
    );
    expect(info?.deletionDate.toISOString()).toBe('2026-09-24T00:00:00.000Z');
  });

  it('期限を過ぎていれば daysLeft は 0 以下', () => {
    const info = getEventDeletionInfo(
      { createdAt: '2026-01-01T00:00:00.000Z', userUpdatedAts: [] },
      now,
    );
    expect(info?.daysLeft).toBeLessThanOrEqual(0);
  });

  it('createdAt が無く回答者もいなければ null', () => {
    expect(getEventDeletionInfo({ createdAt: null, userUpdatedAts: [] }, now)).toBeNull();
  });

  it('createdAt が無くても回答者がいれば計算できる', () => {
    const info = getEventDeletionInfo(
      { createdAt: null, userUpdatedAts: ['2026-08-25T00:00:00.000Z'] },
      now,
    );
    expect(info?.deletionDate.toISOString()).toBe('2026-09-24T00:00:00.000Z');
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
