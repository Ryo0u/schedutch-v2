/**
 * 参加者に共有するイベントURLを作る。
 *
 * LINE内ブラウザでは回答中の下スワイプで画面ごと閉じてしまうため、
 * LINEが解釈する openExternalBrowser=1 を付けて外部ブラウザで開かせる。
 */
export function buildEventShareUrl(origin: string, eventId: string): string {
  return `${origin}/event/${eventId}?openExternalBrowser=1`;
}
