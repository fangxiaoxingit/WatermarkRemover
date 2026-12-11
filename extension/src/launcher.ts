// Keep the launcher reachable without changing where the export panel opens.
export function makeDraggable(button: HTMLButtonElement) {
  const listeners = new AbortController();
  const { signal } = listeners;
  let drag: {
    id: number;
    x: number;
    y: number;
    left: number;
    top: number;
  } | null = null;
  let moved = false;
  const move = (left: number, top: number) => {
    const margin = 8;
    button.style.left = `${Math.max(margin, Math.min(left, innerWidth - button.offsetWidth - margin))}px`;
    button.style.top = `${Math.max(margin, Math.min(top, innerHeight - button.offsetHeight - margin))}px`;
    button.style.right = "auto";
    button.style.bottom = "auto";
  };
  button.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0 || !event.isPrimary) return;
      const rect = button.getBoundingClientRect();
      drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        left: rect.left,
        top: rect.top,
      };
      moved = false;
      button.setPointerCapture(event.pointerId);
    },
    { signal },
  );
  button.addEventListener(
    "pointermove",
    (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x,
        dy = event.clientY - drag.y;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      moved = true;
      button.classList.add("dragging");
      move(drag.left + dx, drag.top + dy);
    },
    { signal },
  );
  const finish = () => {
    drag = null;
    button.classList.remove("dragging");
  };
  button.addEventListener("lostpointercapture", finish, { signal });
  button.addEventListener("pointercancel", finish, { signal });
  button.addEventListener(
    "click",
    (event) => {
      if (moved && event.detail !== 0) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
      moved = false;
    },
    { capture: true, signal },
  );
  button.addEventListener(
    "keydown",
    (event) => {
      const steps: Record<string, [number, number]> = {
        ArrowLeft: [-16, 0],
        ArrowRight: [16, 0],
        ArrowUp: [0, -16],
        ArrowDown: [0, 16],
      };
      const step = steps[event.key];
      if (!step) return;
      event.preventDefault();
      const rect = button.getBoundingClientRect();
      move(rect.left + step[0], rect.top + step[1]);
    },
    { signal },
  );
  const clamp = () => {
    const rect = button.getBoundingClientRect();
    if (
      button.style.left ||
      rect.right > innerWidth - 8 ||
      rect.bottom > innerHeight - 8
    )
      move(rect.left, rect.top);
  };
  window.addEventListener("resize", clamp, { signal });
  const observer = new ResizeObserver(clamp);
  observer.observe(button);
  return () => {
    listeners.abort();
    observer.disconnect();
  };
}
