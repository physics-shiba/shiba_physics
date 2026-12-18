// シミュレーション共通：$...$ を KaTeX で組む(あとから書きかわる部分も自動で組む)。2026-12-17
(function(){
  var opt = {delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}], throwOnError:false};
  function run(el){ if (window.renderMathInElement) renderMathInElement(el, opt); }
  function start(){
    run(document.body);
    new MutationObserver(function(ms){ ms.forEach(function(m){ var t = m.target;
      if (t.nodeType === 1 && t.textContent.indexOf('$') >= 0 && !(t.closest && t.closest('.katex'))) run(t); }); })
      .observe(document.body, {childList:true, subtree:true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  // canvas の文字に使うので KaTeX のフォントを先に読む
  if (document.fonts) ['italic 16px KaTeX_Math','16px KaTeX_Main','italic 16px KaTeX_Main','bold 16px KaTeX_Main'].forEach(function(f){ document.fonts.load(f); });
})();

// ---- canvas の文字を TeX の字体で書く(2026-12-17) ----
// 英字・ギリシャ小文字・Φ → KaTeX_Math(斜体)，数字・記号・Δ などの大文字ギリシャ → KaTeX_Main(立体)，
// 和文はもとのフォント。₀₁₂… は下つき，² ³ は上つきで小さく。数字＋空白のあとの英字(単位)は立体。
// フォント指定に KaTeX_Main をふくむ文字列(点や極の名前など)は，そのまま立体で書く。
(function(){
  var P = CanvasRenderingContext2D.prototype, F0 = P.fillText, M0 = P.measureText;
  var SUBV = {'ₓ':'x','ᵢ':'i','ⱼ':'j','ₙ':'n','ₜ':'t'};
  var SUB = '₀₁₂₃₄₅₆₇₈₉', SUP = {'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁻':'−'};
  function kind(ch){
    var c = ch.charCodeAt(0);
    if (ch === '′') return 'prime';
    if (SUBV[ch]) return 'subv';
    if (SUB.indexOf(ch) >= 0) return 'sub';
    if (SUP[ch]) return 'sup';
    if (c >= 0x2E80 || (c >= 0x3000)) return 'ja';
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) return 'var';
    if (c >= 0x3B1 && c <= 0x3C9) return 'var';           // ギリシャ小文字
    if (ch === 'Φ') return 'var';
    return 'main';                                          // 数字・記号・Δ・ℓ など
  }
  function runs(text){
    var out = [], cur = null, inUnit = false, br = 0, fn = 0;   // br：〔 〕［ ］[ ] の中(単位)なら立体
    for (var i = 0; i < text.length; i++){
      var ch = text[i], k = kind(ch);
      if ('〔［['.indexOf(ch) >= 0) br++; if ('〕］]'.indexOf(ch) >= 0) br = Math.max(0, br - 1);
      if (k === 'var' && br > 0) k = 'main';
      if (fn > 0){ fn--; k = 'fn'; }                      // sin・cos・tan・log・ln・exp は立体
      else if (k === 'var' && !(i > 0 && /[A-Za-z]/.test(text[i-1]))){ var mm = /^(sin|cos|tan|log|ln|exp)(?![A-Za-z])/.exec(text.slice(i)); if (mm){ fn = mm[1].length - 1; k = 'fn'; } }
      if (ch === 'µ' && i >= 2 && text[i-1] === ' ' && /[0-9]/.test(text[i-2])){ inUnit = true; }   // µm などの単位
      else if (k === 'var' && /[A-Za-z]/.test(ch)){
        if (!inUnit && i >= 2 && text[i-1] === ' ' && /[0-9]/.test(text[i-2])) inUnit = true;
        if (inUnit) k = 'main';
      } else if (k !== 'var') inUnit = false;
      if (ch === ' ' && cur){ cur.t += ch; continue; }
      if (k === 'subv') { out.push({k:'subv', t:SUBV[ch]}); cur = null; continue; }
      if (k === 'prime') { out.push({k:'prime', t:'′'}); cur = null; continue; }
      if (k === 'sub') { if (cur && cur.k === 'sub') cur.t += SUB.indexOf(ch); else { cur = {k:'sub', t:'' + SUB.indexOf(ch)}; out.push(cur); } continue; }
      if (k === 'sup') { if (cur && cur.k === 'sup') cur.t += SUP[ch]; else { cur = {k:'sup', t:SUP[ch]}; out.push(cur); } continue; }
      if (cur && cur.k === k) cur.t += ch; else { cur = {k:k, t:ch}; out.push(cur); }
    }
    return out;
  }
  function fonts(font){
    var m = /(\d+(?:\.\d+)?)px/.exec(font), sz = m ? parseFloat(m[1]) : 12, bold = /bold/.test(font) ? 'bold ' : '';
    return { sz: sz,
      ja:   font,
      var:  'italic ' + bold + (sz*1.08).toFixed(1) + 'px KaTeX_Math, serif',
      main: bold + (sz*1.05).toFixed(1) + 'px KaTeX_Main, serif',
      fn:   bold + (sz*1.05).toFixed(1) + 'px KaTeX_Main, serif',
      small: bold + (sz*0.75).toFixed(1) + 'px KaTeX_Main, serif',
      prime: (sz*0.62).toFixed(1) + 'px KaTeX_Main, serif',
      subv: 'italic ' + (sz*0.78).toFixed(1) + 'px KaTeX_Math, serif' };
  }
  function layout(ctx, text){
    var f = fonts(ctx.font), rs = runs(String(text)), w = 0, save = ctx.font;
    rs.forEach(function(r){ ctx.font = (r.k === 'sub' || r.k === 'sup') ? f.small : f[r.k];
      if (r.k === 'prime') ctx.font = f.prime; if (r.k === 'subv') ctx.font = f.subv; r.w = M0.call(ctx, r.t).width; r.f = ctx.font; w += r.w; });
    ctx.font = save; return {rs: rs, w: w, f: f};
  }
  function plain(ctx){ return /KaTeX_Main/.test(ctx.font); }
  P.fillText = function(text, x, y, maxW){
    if (plain(this) || text === '' || text == null) return F0.call(this, text, x, y, maxW);
    var L = layout(this, text), al = this.textAlign, sf = this.font;
    var x0 = (al === 'center') ? x - L.w/2 : (al === 'right' || al === 'end') ? x - L.w : x;
    this.textAlign = 'left';
    for (var i = 0; i < L.rs.length; i++){ var r = L.rs[i], dy = (r.k === 'sub' || r.k === 'subv') ? L.f.sz*0.28 : r.k === 'sup' ? -L.f.sz*0.42 : r.k === 'prime' ? -L.f.sz*0.5 : 0;
      this.font = r.f; F0.call(this, r.t, x0, y + dy); x0 += r.w; }
    this.textAlign = al; this.font = sf;
  };
  P.measureText = function(text){
    if (plain(this)) return M0.call(this, text);
    var L = layout(this, text), m = M0.call(this, text);
    return {width: L.w, actualBoundingBoxAscent: m.actualBoundingBoxAscent, actualBoundingBoxDescent: m.actualBoundingBoxDescent};
  };
})();
// 1回だけ描くページ(アニメーションしないもの)のために，フォントがそろったら描き直させる
if (document.fonts) document.fonts.ready.then(function(){ window.dispatchEvent(new Event('resize')); });
