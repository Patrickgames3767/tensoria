// Полоса прогресса (2px, циановая заливка)
export function meter(pct) { return `<i class="meter" aria-hidden="true"><b style="width:${Math.max(0, Math.min(100, pct))}%"></b></i>`; }
