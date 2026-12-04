import { useEffect, useState } from 'react';
import type { Candidate } from '@/features/event-detail/types';
import { buildNavTargetIds, findActiveSectionId } from '@/features/event-detail/lib/activeSection';
import { PAGE_END_ID, SECTION_IDS } from '@/features/event-detail/lib/anchors';

// 固定ヘッダーの下から画面の上部 40% までの帯。上端は各セクションの scroll-mt（80px / 96px）より
// 大きくし、ナビから移動した直後に 1 つ前の要素が帯に残らないようにする。
const ACTIVE_BAND_MARGIN = '-100px 0px -60% 0px';

export function useNavScroll(candidates: Candidate[] | undefined) {
  const [activeId, setActiveId] = useState<string>(SECTION_IDS.eventInfo);

  useEffect(() => {
    const targetIds = buildNavTargetIds(candidates ?? []);
    const visibleIds = new Set<string>();

    const handleIntersect = (entries: IntersectionObserverEntry[]) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          visibleIds.add(entry.target.id);
        } else {
          visibleIds.delete(entry.target.id);
        }
      }
      const nextId = findActiveSectionId(targetIds, visibleIds);
      if (nextId) setActiveId(nextId);
    };

    const sectionObserver = new IntersectionObserver(handleIntersect, {
      rootMargin: ACTIVE_BAND_MARGIN,
    });
    for (const id of targetIds) {
      const el = document.getElementById(id);
      if (el) sectionObserver.observe(el);
    }

    const pageEndObserver = new IntersectionObserver(handleIntersect);
    const pageEnd = document.getElementById(PAGE_END_ID);
    if (pageEnd) pageEndObserver.observe(pageEnd);

    return () => {
      sectionObserver.disconnect();
      pageEndObserver.disconnect();
    };
  }, [candidates]);

  return { activeId };
}
