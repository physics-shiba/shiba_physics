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
