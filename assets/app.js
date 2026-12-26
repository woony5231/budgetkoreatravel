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

  /* Share buttons: Web Share API first, clipboard fallback. */
  var shareBtns=document.querySelectorAll('[data-share]');
  for(var s=0;s<shareBtns.length;s++)(function(btn){
    btn.addEventListener('click',function(){
      var url=location.href,title=document.title;
      if(navigator.share){navigator.share({title:title,url:url}).catch(function(){});}
      else if(navigator.clipboard&&navigator.clipboard.writeText){
        navigator.clipboard.writeText(url).then(function(){
          var old=btn.textContent;btn.textContent=btn.getAttribute('data-copied')||'Copied!';
          setTimeout(function(){btn.textContent=old;},2000);
        }).catch(function(){});
      }
    });
  })(shareBtns[s]);

  /* Mobile sticky CTA bar: slide in once the reader has scrolled past
     the hero/top share box, so it never duplicates the first screen. */
  var mobileCta=document.querySelector('.mobile-cta');
  if(mobileCta){
    var onScroll=function(){
      mobileCta.classList.toggle('is-visible',window.scrollY>480);
    };
    window.addEventListener('scroll',onScroll,{passive:true});
    onScroll();
  }

  /* Today in Seoul (KST), regardless of visitor timezone. */
  function seoulToday(){
    try{
      var parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',weekday:'short'}).formatToParts(new Date());
      var o={};parts.forEach(function(p){o[p.type]=p.value;});
      return {iso:o.year+'-'+o.month+'-'+o.day,weekday:o.weekday};
    }catch(e){
      var d=new Date();
      return {iso:d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2),
              weekday:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()]};
    }
  }
  function dayDiff(a,b){ /* b-a in days, ISO dates */
    return Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000);
  }
  var today=seoulToday();

  /* Main banner: hide the "soonest ends ..." note once that date has
     passed (Seoul time), so it never shows a stale deadline between
     weekly refreshes. Date lives in data-banner-deadline. */
  var bd=document.querySelectorAll('[data-banner-deadline]');
  for(var d=0;d<bd.length;d++){
    if(bd[d].getAttribute('data-banner-deadline')<today.iso)bd[d].hidden=true;
  }

  /* Main banner: Wednesday palace-free note. */
  if(today.weekday==='Wed'){
    var bt=document.querySelectorAll('[data-banner-today]');
    for(var b=0;b<bt.length;b++)bt[b].hidden=false;
  }

  /* Free This Week cards: Today badge + move to top, D-day recompute,
     expired cards dimmed. Card dates live in data-dates / data-end
     attributes — update them in the weekly refresh (see README). */
  var cards=document.querySelectorAll('.event-card');
  if(cards.length){
    var holder=document.querySelector('[data-today-label]');
    var todayLabel=holder?holder.getAttribute('data-today-label'):'TODAY';
    var expiredLabel=holder?holder.getAttribute('data-expired-label'):'Ended';
    var grid=cards[0].parentNode,todayCards=[],expiredCards=[];
    cards.forEach(function(card){
      var dates=(card.getAttribute('data-dates')||'').split(',').filter(Boolean);
      var end=card.getAttribute('data-end')||'';
      var weekday=card.getAttribute('data-weekday');
      var isToday=dates.indexOf(today.iso)>=0||
        (weekday==='3'&&today.weekday==='Wed');
      var next=null;
      dates.forEach(function(d){if(d>=today.iso&&(!next||d<next))next=d;});
      if(!next&&end&&end>=today.iso)next=end;
      var expired=!isToday&&!next&&(dates.length||end);
      var badge=card.querySelector('.dday');
      if(isToday){
        card.classList.add('is-today');todayCards.push(card);
        var tb=document.createElement('span');tb.className='today-badge';
        tb.textContent=todayLabel;
        if(badge){badge.parentNode.insertBefore(tb,badge.nextSibling);
          badge.textContent=badge.textContent.replace(/·\s*D-\d+\s*$/,'').trim();}
        else card.insertBefore(tb,card.firstChild);
      }else if(expired){
        card.classList.add('is-expired');expiredCards.push(card);
        if(badge)badge.textContent=expiredLabel;
      }else if(next&&badge){
        var n=dayDiff(today.iso,next);
        var base=badge.textContent.replace(/·\s*D-\d+\s*$/,'').trim();
        badge.textContent=base+' · D-'+n;
      }
    });
    /* Today first (original order), expired last. */
    todayCards.slice().reverse().forEach(function(c){grid.insertBefore(c,grid.firstChild);});
    expiredCards.forEach(function(c){grid.appendChild(c);});
  }

  var days=document.getElementById('days'),style=document.getElementById('style'),
      city=document.getElementById('city'),total=document.getElementById('total'),
      per=document.getElementById('perday'),summary=document.getElementById('summary'),
      fxTotal=document.getElementById('fxTotal');
  if(!days)return;
  var fmt=new Intl.NumberFormat('en-US');
  /* City adjustment (estimates): Busan daily costs run about 10%
     below Seoul; Seoul + Busan adds a KTX round trip at the
     Dec 2026 standard fare of \u20A954,400 each way. */
  var KTX_ROUND_TRIP=54400*2;
  var CITY_NOTE={
    'en':{busan:'Busan \u2248 10% cheaper per day (estimate)',both:'incl. KTX round trip \u20A9108,800'},
    'ko':{busan:'부산 하루 약 10% 저렴 (추정)',both:'KTX 왕복 \u20A9108,800 포함'},
    'ja':{busan:'釜山は1日約10％安い目安',both:'KTX往復\u20A9108,800込み'},
    'zh-cn':{busan:'釜山每天约便宜10%（估算）',both:'含KTX往返\u20A9108,800'},
    'zh-tw':{busan:'釜山每天約便宜10%（估算）',both:'含KTX來回\u20A9108,800'},
    'vi':{busan:'Busan rẻ hơn ~10%/ngày (ước tính)',both:'gồm KTX khứ hồi \u20A9108,800'},
    'th':{busan:'ปูซานถูกกว่า ~10%/วัน (ประมาณ)',both:'รวม KTX ไป-กลับ \u20A9108,800'}
  };
  function calc(){
    var d=Math.max(1,Math.min(60,parseInt(days.value,10)||1));
    var rate=parseInt(style.value,10);
    var where=city.value||'seoul';
    var daily=where==='busan'?Math.round(rate*0.9):rate;
    var t=d*daily+(where==='both'?KTX_ROUND_TRIP:0);
    total.textContent='\u20A9'+fmt.format(t);
    if(fxTotal)fxTotal.textContent=fxFormat(t)+' ('+(FX_NOTE[lang]||FX_NOTE.en)+')';
    per.textContent='\u20A9'+fmt.format(daily)+' \u00D7 '+d+
      (where==='both'?' + \u20A9'+fmt.format(KTX_ROUND_TRIP):'');
    var note=(CITY_NOTE[lang]||CITY_NOTE.en)[where];
    summary.textContent=city.options[city.selectedIndex].text+' \u00B7 '+
      style.options[style.selectedIndex].text+(note?' \u00B7 '+note:'');
  }
  [days,style,city].forEach(function(el){el.addEventListener('input',calc);el.addEventListener('change',calc);});
  /* Quick Answer tier cards are links to #calculator: clicking one
     selects that travel style in the calculator and refreshes the
     result before the browser scrolls there. The selected card is
     kept in sync when the calculator style changes directly. */
  var tierCards=document.querySelectorAll('a.tier[data-tier]');
  function syncTierCards(){
    tierCards.forEach(function(card){
      var selected=card.getAttribute('data-tier')===style.value;
      card.classList.toggle('is-selected',selected);
      if(selected)card.setAttribute('aria-current','true');
      else card.removeAttribute('aria-current');
    });
  }
  tierCards.forEach(function(card){
    card.addEventListener('click',function(){
      style.value=card.getAttribute('data-tier');
      calc();
      syncTierCards();
      /* Move keyboard/screen-reader focus to the style select so the
         new selection is announced; the #calculator anchor still
         handles scrolling. */
      style.focus({preventScroll:true});
    });
  });
  style.addEventListener('change',syncTierCards);
  calc();
  syncTierCards();
})();
