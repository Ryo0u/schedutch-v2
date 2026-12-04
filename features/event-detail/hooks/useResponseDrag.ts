import type { ResponseStatus } from '@/features/event-detail/types';
import type { ResponseFormValue } from '@/features/event-detail/schema';

type DraggableField = ResponseFormValue;

/**
 * 塗れるセル（data-index を持つ要素）のインデックスを返す。セル以外なら null。
 * sonner のトーストも data-index を持つため、コンテナ内の要素に限る。
 */
function findSlotIndex(container: Element, element: Element | null): number | null {
  const cell = element?.closest('[data-index]');
  return cell && container.contains(cell) ? Number(cell.getAttribute('data-index')) : null;
}

/**
 * ResponsesFieldsのドラッグ塗り入力を集約する。
 * マウス・タッチ・ペンを Pointer Events で共通に扱う。
 */
export function useResponseDrag<T extends DraggableField>(
  fields: T[],
  update: (index: number, value: T) => void,
  currentState: ResponseStatus,
) {
  const applyToSlot = (index: number) => {
    const field = fields[index];
    // pointermove は同じセルの中でも発火し続けるため、変化がなければ更新しない
    if (!field || field.status === currentState) return;
    update(index, { ...field, status: currentState });
  };

  const containerHandlers = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;

      // コンテナ内にはボタンもある。キャプチャすると click を奪うため、セルを押したときだけ始める
      const index = findSlotIndex(e.currentTarget, e.target as Element);
      if (index === null) return;

      e.currentTarget.setPointerCapture(e.pointerId);
      applyToSlot(index);
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;

      // キャプチャ中の target は常にコンテナになるため、座標からセルを特定する
      const index = findSlotIndex(e.currentTarget, document.elementFromPoint(e.clientX, e.clientY));
      if (index !== null) applyToSlot(index);
    },
  };

  return { containerHandlers };
}
