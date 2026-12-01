import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useRef, type ReactNode } from 'react';

/** A right-hand side panel for Add and Edit forms. */
export default function SidePanel({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const body = useRef<HTMLDivElement>(null);

  // Start in the field the form marks with data-autofocus rather than on the Close button.
  function focusMarkedField(event: Event) {
    const field = body.current?.querySelector<HTMLElement>('[data-autofocus]');
    if (!field) return;
    event.preventDefault();
    field.focus();
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="side-panel" aria-describedby={undefined} onOpenAutoFocus={focusMarkedField}>
          <header>
            <Dialog.Title asChild>
              <h2>{title}</h2>
            </Dialog.Title>
            <Dialog.Close className="icon-btn" aria-label="Close">
              <X size={18} />
            </Dialog.Close>
          </header>
          <div className="body" ref={body}>
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
