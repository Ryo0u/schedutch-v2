import type { Candidate } from '@/features/event-detail/types';
import { PAGE_END_ID, SECTION_IDS, candidateAnchorId } from './anchors';

/**
 * サイドナビの現在地になりうる要素の id を、優先順（ページの上から順）に並べる。
 * 候補日は「予定一覧」の内側にあり同時に見えるため、より細かい候補日を先に置く。
 */
export function buildNavTargetIds(candidates: Pick<Candidate, 'id'>[]): string[] {
  return [
    SECTION_IDS.eventInfo,
    SECTION_IDS.usersInfo,
    ...candidates.map((c) => candidateAnchorId(c.id)),
    SECTION_IDS.responsesInfo,
    SECTION_IDS.extractResponses,
  ];
}

/** 見えている要素から現在地を決める。該当が無い（セクション間の余白など）ときは undefined */
export function findActiveSectionId(
  targetIds: string[],
  visibleIds: ReadonlySet<string>,
): string | undefined {
  // 最後のセクションは短く、ページ末尾まで送っても判定の帯に届かないことがある
  if (visibleIds.has(PAGE_END_ID)) return SECTION_IDS.extractResponses;
  return targetIds.find((id) => visibleIds.has(id));
}
