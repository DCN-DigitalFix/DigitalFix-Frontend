const FADE = 250; // ms en desvanecerse
const COLLAPSE = 250; // ms en cerrarse el hueco

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Desvanece una fila de tabla y cierra su hueco con suavidad. La Promise siempre se resuelve
 * (de inmediato si la fila no existe o no se ve) y entrega una función que la deja como estaba.
 */
export async function dissolve(row: HTMLElement | undefined): Promise<() => void> {
  if (!row?.isConnected || document.hidden || !isOnScreen(row)) return () => {};

  const cells = Array.from(row.children) as HTMLElement[];
  const animations: Animation[] = [];
  const boxes: HTMLElement[] = [];
  const animate = (element: HTMLElement, frames: Keyframe[], duration: number) =>
    animations.push(element.animate(frames, { duration, easing: 'ease', fill: 'forwards' }));

  cells.forEach((cell) => animate(cell, [{ opacity: 1 }, { opacity: 0 }], FADE));
  await wait(FADE);

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (const cell of cells) {
      // Una fila no permite animar su alto: se anima una caja dentro de cada celda.
      const box = document.createElement('div');
      box.style.overflow = 'hidden';
      box.append(...cell.childNodes);
      cell.append(box);
      boxes.push(box);
      animate(box, [{ height: `${box.offsetHeight}px` }, { height: '0px' }], COLLAPSE);
      animate(cell, [{ paddingBlock: '0px', borderBottomWidth: '0px' }], COLLAPSE);
    }
    await wait(COLLAPSE);
  }

  return () => {
    animations.forEach((animation) => animation.cancel());
    boxes.forEach((box) => box.replaceWith(...box.childNodes));
  };
}

function isOnScreen(row: HTMLElement): boolean {
  const { height, top, bottom } = row.getBoundingClientRect();
  return height > 0 && bottom > 0 && top < window.innerHeight;
}
