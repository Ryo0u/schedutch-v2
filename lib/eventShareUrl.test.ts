import { describe, it, expect } from 'vitest';
import { buildEventShareUrl } from './eventShareUrl';

describe('buildEventShareUrl', () => {
  it('LINEから外部ブラウザで開くクエリを付けたイベントURLを返す', () => {
    expect(buildEventShareUrl('https://example.com', 'abc-123')).toBe(
      'https://example.com/event/abc-123?openExternalBrowser=1',
    );
  });
});
