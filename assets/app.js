(function(){
  /* Exchange rates: KRW per 1 unit of foreign currency.
     Checked 2026-12-23 (Finnhub mid-market rates, 05:06 UTC).
     Weekly refresh: update these numbers and FX_DATE only — every
     conversion on the site (calculator, tier prices, cost guide)
     is computed from here. Static fallback text in the HTML should
     be refreshed at the same time for no-JS visitors. */
  var FX_DATE='2026-12-23';
  var FX_RATES={USD:1337.9,JPY:8.2775,CNY:199.472,TWD:40.3565,VND:0.0513836,THB:39.1886};
  var FX_ROUND={USD:1,JPY:10,CNY:1,TWD:10,VND:1000,THB:10};
  var FX_BY_LANG={'en':'USD','ko':'USD','ja':'JPY','zh-cn':'CNY','zh-tw':'TWD','vi':'VND','th':'THB'};
  var FX_NOTE={
    'en':'at the Dec 23, 2026 exchange rate, for reference only',
    'ko':'2026-12-23 환율 기준, 참고용',
    'ja':'2026年12月23日の為替レートによる目安',
    'zh-cn':'按2026年12月23日汇率，仅供参考',
    'zh-tw':'依2026年12月23日匯率，僅供參考',
    'vi':'theo tỷ giá 23/12/2026, chỉ để tham khảo',
    'th':'ตามอัตราแลกเปลี่ยนวันที่ 23 ธ.ค. 2026 เพื่ออ้างอิงเท่านั้น'
  };
  var lang=(document.documentElement.lang||'en').toLowerCase();
  var cur=FX_BY_LANG[lang]||'USD';
  function fxFormat(krw){
    var v=Math.round(krw/FX_RATES[cur]/FX_ROUND[cur])*FX_ROUND[cur];
    var n=new Intl.NumberFormat(lang==='vi'?'vi-VN':'en-US').format(v);
    if(cur==='USD')return '\u2248 US$'+n;
    if(cur==='JPY')return '\u2248 \u00A5'+n;
    if(cur==='CNY')return '\u2248 '+n+'\u5143';
    if(cur==='TWD')return '\u2248 NT$'+n;
    if(cur==='VND')return '\u2248 '+n+'\u20AB';
    return '\u2248 \u0E3F'+n; /* THB */
  }
  /* Static amounts marked up as <span data-fx="50000">…</span> */
  var fxEls=document.querySelectorAll('[data-fx]');
  for(var i=0;i<fxEls.length;i++){
    var amt=parseInt(fxEls[i].getAttribute('data-fx'),10);
    if(amt>0){
      var paren=fxEls[i].textContent.trim().charAt(0)==='(';
      fxEls[i].textContent=(paren?'(':'')+fxFormat(amt)+(paren?')':'');
    }
  }

  var days=document.getElementById('days'),style=document.getElementById('style'),
      city=document.getElementById('city'),total=document.getElementById('total'),
      per=document.getElementById('perday'),summary=document.getElementById('summary'),
      fxTotal=document.getElementById('fxTotal');
  if(!days)return;
  var fmt=new Intl.NumberFormat('en-US');
  function calc(){
    var d=Math.max(1,Math.min(60,parseInt(days.value,10)||1));
    var rate=parseInt(style.value,10);
    var t=d*rate;
    total.textContent='\u20A9'+fmt.format(t);
    if(fxTotal)fxTotal.textContent=fxFormat(t)+' ('+(FX_NOTE[lang]||FX_NOTE.en)+')';
    per.textContent='\u20A9'+fmt.format(rate)+' \u00D7 '+d;
    summary.textContent=city.options[city.selectedIndex].text+' \u00B7 '+
      style.options[style.selectedIndex].text;
  }
  [days,style,city].forEach(function(el){el.addEventListener('input',calc);el.addEventListener('change',calc);});
  calc();
})();
