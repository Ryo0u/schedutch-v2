import { describe, it, expect } from 'vitest';
import { buildNavTargetIds, findActiveSectionId } from './activeSection';
import { PAGE_END_ID, SECTION_IDS, candidateAnchorId } from './anchors';

const targetIds = buildNavTargetIds([{ id: 'c1' }, { id: 'c2' }]);

describe('findActiveSectionId', () => {
  it('複数見えているときは一番上の要素を返す', () => {
    const visible = new Set<string>([SECTION_IDS.responsesInfo, SECTION_IDS.usersInfo]);
    expect(findActiveSectionId(targetIds, visible)).toBe(SECTION_IDS.usersInfo);
  });

  it('予定一覧の中では、見えている最初の候補日を返す', () => {
    const visible = new Set<string>([
      SECTION_IDS.responsesInfo,
      candidateAnchorId('c2'),
      candidateAnchorId('c1'),
    ]);
    expect(findActiveSectionId(targetIds, visible)).toBe(candidateAnchorId('c1'));
  });

  it('候補日が見えていなければ予定一覧を返す', () => {
    const visible = new Set<string>([SECTION_IDS.responsesInfo, SECTION_IDS.extractResponses]);
    expect(findActiveSectionId(targetIds, visible)).toBe(SECTION_IDS.responsesInfo);
  });

  it('ページ末尾が見えているときは集計・抽出を優先する', () => {
    const visible = new Set<string>([candidateAnchorId('c2'), PAGE_END_ID]);
    expect(findActiveSectionId(targetIds, visible)).toBe(SECTION_IDS.extractResponses);
  });

  it('何も見えていなければ undefined を返す', () => {
    expect(findActiveSectionId(targetIds, new Set())).toBeUndefined();
  });
});
