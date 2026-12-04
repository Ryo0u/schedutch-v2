'use client';

import { useState } from 'react';
import type { Dialog as DialogPrimitive } from '@base-ui/react/dialog';

type DialogOpenChangeHandler = NonNullable<DialogPrimitive.Root.Props['onOpenChange']>;

interface UseDirtyCloseGuardOptions {
  /** 未保存の変更があるか（react-hook-form の formState.isDirty を渡す） */
  isDirty: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * 未保存の入力があるダイアログを、誤操作で閉じてしまわないようにする。
 *
 * 背景クリックによる dismiss は、呼び出し側で `disablePointerDismissal` を渡して無効化する。
 * Esc と閉じるボタンは `handleOpenChange`、フッターのボタンは `requestClose` で確認を挟む。
 */
export function useDirtyCloseGuard({ isDirty, onOpenChange }: UseDirtyCloseGuardOptions) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const handleOpenChange: DialogOpenChangeHandler = (open, eventDetails) => {
    if (!open && isDirty) {
      // Base UI 側の close 処理（フォーカス復帰・アンマウント）ごと止め、確認ダイアログに委ねる
      eventDetails.cancel();
      setIsConfirmOpen(true);
      return;
    }

    onOpenChange(open);
  };

  /** フッターのキャンセルボタンなど、Base UI の close イベントを経由しない閉じ要求 */
  const requestClose = () => {
    if (isDirty) {
      setIsConfirmOpen(true);
      return;
    }

    onOpenChange(false);
  };

  const confirmDiscard = () => {
    setIsConfirmOpen(false);
    onOpenChange(false);
  };

  return {
    handleOpenChange,
    requestClose,
    confirm: {
      open: isConfirmOpen,
      onOpenChange: setIsConfirmOpen,
      onDiscard: confirmDiscard,
    },
  };
}
