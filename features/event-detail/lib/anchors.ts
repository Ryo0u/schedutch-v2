export const SECTION_IDS = {
  eventInfo: 'event-info',
  usersInfo: 'users-info',
  responsesInfo: 'responses-info',
  extractResponses: 'extract-responses',
} as const;

/** ページ末尾への到達を検知するための目印要素 */
export const PAGE_END_ID = 'event-page-end';

export function candidateAnchorId(candidateId: string): string {
  return `candidate-${candidateId}`;
}
