/** 國語語音：只使用 zh-TW 語音；沒有時改用計時字幕 */
const S = window.speechSynthesis; let voice = null, broken = !S || !window.SpeechSynthesisUtterance, tok = 0, keep = null;
const okTW = v => /^zh[-_]TW\b/i.test(v.lang) && !/hk|hong|cantonese|yue|粵|廣東/i.test(v.name + v.lang);
const pick = () => { if (!S) return; const L = S.getVoices().filter(okTW); voice = L.sort((a, b) => sc(b) - sc(a))[0] || null; }, sc = v => (/natural|online/i.test(v.name) ? 4 : 0) + (/hsiao|xiao|曉|雅|yating|hanhan|mei|google/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0);
pick(); S?.addEventListener?.('voiceschanged', pick);
export const cfg = { on: true, rate: 1, vol: 1 };
export const hasVoice = () => { if (!voice) pick(); return !!voice && !broken; };
export const split = t => t.match(/[^。！？；]+[。！？；」]*/g)?.map(s => s.trim()).filter(Boolean) || [t];
/** 從第 from 句開始朗讀；onS(i, 句, 總數)、onEnd() */
export function speak(text, { from = 0, onS, onEnd } = {}) {
  stop(); const my = ++tok, L = split(text); let i = from;
  const next = () => { if (my !== tok) return; if (i >= L.length) { onEnd?.(); return; } const s = L[i]; onS?.(i, s, L.length); const wait = Math.max(1500, s.length / 4.5 * 1000 / cfg.rate + 350); let done = false; const fin = d => { if (done || my !== tok) return; done = true; clearTimeout(guard); i++; keep = setTimeout(next, d); }; let guard;
    if (!cfg.on || !hasVoice()) { guard = setTimeout(() => fin(0), wait); return; }
    const u = new SpeechSynthesisUtterance(s); u.voice = voice; u.lang = 'zh-TW'; u.rate = cfg.rate; u.volume = cfg.vol; const t0 = performance.now(); let began = false; window.__utt = u;
    u.onstart = () => { began = true; }; u.onend = () => { const el = performance.now() - t0; if (el < 250 && s.length > 5) { broken = true; guard2(wait - el); } else fin(90); }; u.onerror = e => { if (e.error === 'interrupted' || e.error === 'canceled') { if (my !== tok) return; } if (e.error === 'not-allowed') { guard2(wait); return; } fin(60); };
    const guard2 = d => { clearTimeout(guard); guard = setTimeout(() => fin(0), d); }; guard = setTimeout(() => { if (!began) { broken = true; S.cancel(); fin(0); } else guard2(wait * 2.2); }, Math.max(4500, wait)); S.speak(u); };
  next(); return () => i;
}
export function stop() { tok++; clearTimeout(keep); if (S && (S.speaking || S.pending)) S.cancel(); }
