import React, { useEffect, useRef } from 'react';

interface NativeDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  titleId: string;
  variant?: 'modal' | 'modal-narrow' | 'drawer-right' | 'drawer-left';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const NativeDialog: React.FC<NativeDialogProps> = ({
  open,
  onClose,
  title,
  titleId,
  variant = 'modal',
  children,
  footer,
}) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Progressive enhancement fallback for browsers without native `closedby="any"`
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const classMap: Record<NonNullable<NativeDialogProps['variant']>, string> = {
    modal: 'modal-dialog',
    'modal-narrow': 'modal-dialog modal-dialog--narrow',
    'drawer-right': 'drawer-dialog',
    'drawer-left': 'drawer-dialog drawer-dialog--left',
  };

  return (
    <dialog
      ref={ref}
      className={classMap[variant]}
      closedby="any"
      aria-labelledby={titleId}
      onClose={() => {
        if (ref.current) ref.current.returnValue = '';
        onClose();
      }}
    >
      <div className="dialog-shell">
        <div className="dialog-header">
          <h1 id={titleId}>{title}</h1>
          <form method="dialog">
            <button type="submit" className="dialog-close" aria-label={`Close ${title}`}>
              &times;
            </button>
          </form>
        </div>
        <div className="dialog-body">{children}</div>
        {footer ? <div className="dialog-footer">{footer}</div> : null}
      </div>
    </dialog>
  );
};
