// 8×8 frame with a lit 3×3 square — shared by the EN and RU figure registries
export function pixelsHTML() {
  let cells = "";
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const on = r >= 2 && r < 5 && c >= 3 && c < 6;
    cells += `<i class="${on ? "on" : ""}"></i>`;
  }
  return `<div class="px" aria-hidden="true">${cells}</div>`;
}
