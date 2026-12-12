/**
 * Enables native light-dismiss (`closedby="any"`) with a Safari fallback
 * checking pointerdown + pointerup outside the dialog bounding box.
 */
export function attachLightDismissFallback(dialog: HTMLDialogElement): void {
  dialog.setAttribute('closedby', 'any');

  if ('closedBy' in HTMLDialogElement.prototype) {
    return;
  }

  const isOutside = (event: PointerEvent): boolean => {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  let pressedOutside = false;
  dialog.addEventListener('pointerdown', (e) => {
    pressedOutside = isOutside(e);
  });
  dialog.addEventListener('pointerup', (e) => {
    if (pressedOutside && isOutside(e)) {
      dialog.close();
    }
    pressedOutside = false;
  });
}

