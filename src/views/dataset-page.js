import { mountDatasetPage } from "./datasets.js?v=34";

const main = document.querySelector("main[data-dataset]");
mountDatasetPage(main, main.dataset.dataset);
