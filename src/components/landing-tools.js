import { netPreview } from "../labs/tools/net.js?v=34";
import { cnnPreview } from "../labs/tools/cnn.js?v=34";
import { ctx2d } from "../labs/draw.js?v=32";

const previews = { net: netPreview, cnn: cnnPreview };
for (const canvas of document.querySelectorAll("[data-landing-tool]")) {
  new ResizeObserver(() => {
    if (canvas.clientWidth) previews[canvas.dataset.landingTool](ctx2d(canvas), canvas.clientWidth, canvas.clientHeight);
  }).observe(canvas);
}
