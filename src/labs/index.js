// Lab instruments: the registry, mounting and the preview thumbnails of the lab list.
// Each tool exports mount(root) → cleanup and preview(ctx, w, h).
import { optLab, optPreview } from "./tools/opt.js?v=32";
import { mlLab, mlPreview } from "./tools/ml.js?v=32";
import { netLab, netPreview } from "./tools/net.js?v=32";
import { cnnLab, cnnPreview } from "./tools/cnn.js?v=32";
import { tensorLab, tensorPreview } from "./tools/tensor.js?v=32";
import { vecLab, vecPreview } from "./tools/vec.js?v=32";
import { tfLab, tfPreview } from "./tools/tf.js?v=32";
import { sampleLab, samplePreview } from "./tools/sample.js?v=32";
import { ctx2d } from "./draw.js?v=32";

const TOOLS = {
  tensor: { mount: tensorLab, preview: tensorPreview },
  opt: { mount: optLab, preview: optPreview },
  net: { mount: netLab, preview: netPreview },
  ml: { mount: mlLab, preview: mlPreview },
  cnn: { mount: cnnLab, preview: cnnPreview },
  vec: { mount: vecLab, preview: vecPreview },
  tf: { mount: tfLab, preview: tfPreview },
  sample: { mount: sampleLab, preview: samplePreview }
};
let disposeFn = null;

export function toolKnown(id) { return !!TOOLS[id]; }
export function disposeLabs() { if (disposeFn) { disposeFn(); disposeFn = null; } }
// after render: mount the open tool (if any) and draw the thumbnails of the lab list
export function mountLabs() {
  disposeLabs();
  const host = document.getElementById("labTool");
  if (host && host.dataset.tool && TOOLS[host.dataset.tool]) disposeFn = TOOLS[host.dataset.tool].mount(host);
  document.querySelectorAll("canvas[data-preview]").forEach((cv) => { if (TOOLS[cv.dataset.preview]) TOOLS[cv.dataset.preview].preview(ctx2d(cv), cv.clientWidth, cv.clientHeight); });
}
