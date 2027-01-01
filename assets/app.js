(function(){
  /* Exchange rates: KRW per 1 unit of foreign currency.
     USD/KRW checked 2027-01-01 (Finnhub); JPY/CNY/TWD/VND/THB cross rates carried from 2026-12-30 (ECB-based).
     Weekly refresh: update these numbers and FX_DATE only — every
     conversion on the site (calculator, tier prices, cost guide)
     is computed from here. Static fallback text in the HTML should
     be refreshed at the same time for no-JS visitors. */
  var FX_DATE='2027-01-01';
  var FX_RATES={USD:1332.03,JPY:8.178,CNY:199.51,TWD:40.31,VND:0.05124,THB:39.18};
  var FX_ROUND={USD:1,JPY:10,CNY:1,TWD:10,VND:1000,THB:10};
  var FX_BY_LANG={'en':'USD','ko':'USD','ja':'JPY','zh-cn':'CNY','zh-tw':'TWD','vi':'VND','th':'THB'};
  var FX_NOTE={
    'en':'at the Jan 1, 2027 exchange rate, for reference only',
    'ko':'2027-01-01 환율 기준, 참고용',
    'ja':'2027年1月1日の為替レートによる目安',
    'zh-cn':'按2027年1月1日汇率，仅供参考',
    'zh-tw':'依2027年1月1日匯率，僅供參考',
    'vi':'theo tỷ giá 1/1/2027, chỉ để tham khảo',
    'th':'ตามอัตราแลกเปลี่ยนวันที่ 1 ม.ค. 2027 เพื่ออ้างอิงเท่านั้น'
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

  /* Language suggestion banner (2026-12-26): many visitors land on the
     English page from Instagram/Pinterest/search even though the site
     has their language. If the browser's first mappable language is a
     public language different from this page's, offer the same page in
     that language (guide slugs are identical across languages).
     Korean is owner-review only: it is never suggested, a Korean-first
     browser gets no banner, and /ko/ pages never show one. Dismissal is
     remembered in localStorage only (nothing is sent anywhere).
     Clicks count as lang-suggest / lang-dismiss in analytics. */
  (function(){
    var PUBLIC_LANGS=['en','ja','zh-cn','zh-tw','vi','th'];
    if(lang==='ko'||PUBLIC_LANGS.indexOf(lang)<0)return;
    function mapBrowserLang(tag){
      tag=String(tag||'').toLowerCase();
      if(tag.indexOf('ko')===0)return 'ko';
      if(tag.indexOf('zh')===0)
        return /(^|-)(tw|hk|mo|hant)(-|$)/.test(tag)?'zh-tw':'zh-cn';
      var primary=tag.split('-')[0];
      return PUBLIC_LANGS.indexOf(primary)>=0?primary:null;
    }
    var suggested=null;
    var browserLangs=(navigator.languages&&navigator.languages.length)?
      navigator.languages:[navigator.language];
    for(var i=0;i<browserLangs.length;i++){
      var mapped=mapBrowserLang(browserLangs[i]);
      if(mapped==='ko')return;
      if(mapped){suggested=mapped;break;}
    }
    if(!suggested||suggested===lang)return;
    try{if(localStorage.getItem('bkt_lang_dismissed')===suggested)return;}catch(e){}
    var TEXT={
      'en':{msg:'This page is also available in English.',action:'View in English',close:'Close',label:'Language suggestion'},
      'ja':{msg:'このページは日本語でも読めます。',action:'日本語で読む',close:'閉じる',label:'言語の提案'},
      'zh-cn':{msg:'此页面也有简体中文版。',action:'用简体中文查看',close:'关闭',label:'语言建议'},
      'zh-tw':{msg:'此頁面也有繁體中文版。',action:'用繁體中文查看',close:'關閉',label:'語言建議'},
      'vi':{msg:'Trang này cũng có bản tiếng Việt.',action:'Xem bằng tiếng Việt',close:'Đóng',label:'Gợi ý ngôn ngữ'},
      'th':{msg:'หน้านี้มีเวอร์ชันภาษาไทยด้วย',action:'ดูเป็นภาษาไทย',close:'ปิด',label:'แนะนำภาษา'}
    };
    var t=TEXT[suggested];
    if(!t)return;
    var path=location.pathname;
    var prefix=lang==='en'?'':'/'+lang;
    var rest=path;
    if(prefix&&path===prefix)rest='/';
    else if(prefix&&path.indexOf(prefix+'/')===0)rest=path.slice(prefix.length);
    if(rest.charAt(0)!=='/')rest='/'+rest;
    var target=(suggested==='en'?'':'/'+suggested)+rest;
    /* Keep calculator state across the switch; drop campaign tags so a
       language switch is not counted as a new campaign arrival. */
    try{
      var q=new URLSearchParams(location.search),keep=new URLSearchParams();
      ['days','style','city'].forEach(function(k){
        if(q.get(k))keep.set(k,q.get(k));
      });
      var qs=keep.toString();
      if(qs)target+='?'+qs;
    }catch(e){}
    target+=location.hash||'';
    var banner=document.createElement('div');
    banner.className='lang-banner';
    banner.setAttribute('role','region');
    banner.setAttribute('aria-label',t.label);
    banner.lang=suggested;
    var msg=document.createElement('span');
    msg.textContent=t.msg;
    var link=document.createElement('a');
    link.href=target;
    link.textContent=t.action;
    link.setAttribute('hreflang',suggested);
    link.setAttribute('data-track','lang-suggest');
    link.setAttribute('data-track-target',suggested);
    var close=document.createElement('button');
    close.type='button';
    close.className='lang-banner-close';
    close.textContent='\u00D7';
    close.setAttribute('aria-label',t.close);
    close.setAttribute('data-track','lang-dismiss');
    close.setAttribute('data-track-target',suggested);
    close.addEventListener('click',function(){
      try{localStorage.setItem('bkt_lang_dismissed',suggested);}catch(e){}
      if(banner.parentNode)banner.parentNode.removeChild(banner);
    });
    banner.appendChild(msg);
    banner.appendChild(link);
    banner.appendChild(close);
    var header=document.querySelector('header');
    if(header&&header.parentNode)
      header.parentNode.insertBefore(banner,header.nextSibling);
    else if(document.body)
      document.body.insertBefore(banner,document.body.firstChild);
  })();

  /* Homepage guide filter chips: narrow the guide list by topic.
     Category is inferred from each card's guide slug, so card HTML
     needs no data attributes. A card can belong to two topics. */
  var filterChips=document.querySelectorAll('.filter-chip[data-filter]');
  if(filterChips.length){
    var GUIDE_CATS={
      'how-much-does-korea-trip-cost':'money',
      'cheap-flights-to-korea':'money transport',
      'seoul-3-days-budget-itinerary':'places',
      'incheon-airport-to-seoul-cheapest':'transport',
      'tmoney-vs-climate-card':'transport money',
      'where-to-stay-seoul-budget':'stay',
      'seoul-5-days-budget-itinerary':'places',
      'korean-meals-under-10000-won':'food money',
      'korea-convenience-store-guide':'food money',
      'korea-esim-vs-sim-card':'money',
      'busan-2-days-budget-itinerary':'places',
      'jeju-on-a-budget':'places',
      'free-things-to-do-in-seoul':'free places',
      'money-in-korea-exchange-tax-refund':'money',
      'ktx-vs-bus-korea-rail-pass':'transport money',
      'seoul-day-trips-budget':'places transport',
      'seoul-neighborhoods-where-to-stay':'stay',
      'dmz-tour-hanbok-rental-guide':'places',
      'kpop-kdrama-places-seoul-budget':'places free',
      'korean-movie-filming-locations-budget':'places free',
      'korea-essential-apps-naver-map':'transport',
      'late-arrival-luggage-jjimjilbang':'transport stay',
      'jeonju-gyeongju-budget-guide':'places',
      'korea-cherry-blossom-2027':'places free',
      'korea-winter-weather-what-to-wear':'money places',
      'best-time-to-visit-korea':'places money',
      'korea-k-eta-visa-guide':'money',
      'solo-travel-korea':'money stay',
      'seoul-1-day-itinerary':'places money',
      'free-this-week':'free'
    };
    var guideCards=document.querySelectorAll('.guide-list .card');
    filterChips.forEach(function(chip){
      chip.addEventListener('click',function(){
        var f=chip.getAttribute('data-filter');
        filterChips.forEach(function(c){
          var on=c===chip;
          c.classList.toggle('is-active',on);
          c.setAttribute('aria-pressed',on?'true':'false');
        });
        guideCards.forEach(function(card){
          var a=card.querySelector('a[href]');
          var href=a?a.getAttribute('href'):'';
          var slug=href.replace(/\/+$/,'').split('/').pop();
          var cats=(GUIDE_CATS[slug]||'').split(' ');
          card.hidden=!(f==='all'||cats.indexOf(f)>=0);
        });
      });
    });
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
      var start=card.getAttribute('data-start')||'';
      var end=card.getAttribute('data-end')||'';
      var weekday=card.getAttribute('data-weekday');
      /* Running today: a listed date, inside a start–end range, or a
         recurring weekday (3 = Wednesday, e.g. free palace days). */
      var isToday=dates.indexOf(today.iso)>=0||
        (start&&end&&start<=today.iso&&today.iso<=end)||
        end===today.iso||
        (weekday==='3'&&today.weekday==='Wed');
      var next=null;
      dates.forEach(function(d){if(d>today.iso&&(!next||d<next))next=d;});
      /* Range not started yet: count down to its first day. */
      if(!next&&start&&start>today.iso)next=start;
      /* Recurring weekday: count down to its next occurrence, never
         mark it expired between occurrences. */
      if(!next&&weekday==='3'){
        var wd=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(today.weekday);
        var add=(3-wd+7)%7; if(add===0)add=7;
        next=new Date(Date.parse(today.iso+'T00:00:00Z')+add*86400000)
          .toISOString().slice(0,10);
      }
      if(!next&&end&&end>today.iso)next=end;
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
  /* Calculator state in the URL (2026-12-26): ?days=&style=&city=
     restores a shared budget, so a link sent to a friend opens on the
     same result instead of the defaults. Values are validated against
     the real options; anything else falls back to the defaults.
     Changing the calculator updates the URL in place (replaceState),
     so even the generic share buttons carry the current budget. */
  function validOption(select,value){
    if(!value)return false;
    for(var i=0;i<select.options.length;i++)
      if(select.options[i].value===value)return true;
    return false;
  }
  try{
    var calcParams=new URLSearchParams(location.search);
    var paramDays=parseInt(calcParams.get('days'),10);
    if(paramDays>=1&&paramDays<=60)days.value=paramDays;
    if(validOption(style,calcParams.get('style')))
      style.value=calcParams.get('style');
    if(validOption(city,calcParams.get('city')))
      city.value=calcParams.get('city');
  }catch(e){}
  function clampedDays(){
    return Math.max(1,Math.min(60,parseInt(days.value,10)||1));
  }
  function syncCalcUrl(){
    try{
      var url=new URL(location.href);
      url.searchParams.set('days',clampedDays());
      url.searchParams.set('style',style.value);
      url.searchParams.set('city',city.value);
      history.replaceState(null,'',
        url.pathname+'?'+url.searchParams.toString()+url.hash);
    }catch(e){}
  }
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
  [days,style,city].forEach(function(el){
    var onCalcInput=function(){calc();syncCalcUrl();};
    el.addEventListener('input',onCalcInput);
    el.addEventListener('change',onCalcInput);
  });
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
      syncCalcUrl();
      syncTierCards();
      /* Move keyboard/screen-reader focus to the style select so the
         new selection is announced; the #calculator anchor still
         handles scrolling. */
      style.focus({preventScroll:true});
    });
  });
  style.addEventListener('change',syncTierCards);

  /* "Share my budget" button inside the calculator: shares a link that
     restores this exact result, tagged utm_source=share so arrivals
     from shared budgets are counted separately in /admin/ (existing
     UTM separation). Clicks count as calc-share in analytics. */
  var CALC_SHARE={
    'en':{label:'Share my budget',copied:'Link copied!'},
    'ko':{label:'내 예산 공유하기',copied:'링크 복사됨!'},
    'ja':{label:'予算を共有',copied:'リンクをコピーしました'},
    'zh-cn':{label:'分享我的预算',copied:'链接已复制！'},
    'zh-tw':{label:'分享我的預算',copied:'連結已複製！'},
    'vi':{label:'Chia sẻ ngân sách của tôi',copied:'Đã sao chép liên kết!'},
    'th':{label:'แชร์งบของฉัน',copied:'คัดลอกลิงก์แล้ว!'}
  };
  var calcBox=document.querySelector('.calc');
  if(calcBox){
    var shareText=CALC_SHARE[lang]||CALC_SHARE.en;
    var calcShareBtn=document.createElement('button');
    calcShareBtn.type='button';
    calcShareBtn.className='share-btn calc-share-btn';
    calcShareBtn.textContent=shareText.label;
    calcShareBtn.setAttribute('data-track','calc-share');
    calcShareBtn.setAttribute('data-track-target','calculator');
    calcShareBtn.addEventListener('click',function(){
      var url=location.origin+location.pathname+
        '?days='+clampedDays()+
        '&style='+encodeURIComponent(style.value)+
        '&city='+encodeURIComponent(city.value)+
        '&utm_source=share&utm_medium=calculator#calculator';
      var text=summary.textContent+' = '+total.textContent;
      if(navigator.share){
        navigator.share({title:document.title,text:text,url:url})
          .catch(function(){});
      }else if(navigator.clipboard&&navigator.clipboard.writeText){
        navigator.clipboard.writeText(url).then(function(){
          var old=calcShareBtn.textContent;
          calcShareBtn.textContent=shareText.copied;
          setTimeout(function(){calcShareBtn.textContent=old;},2000);
        }).catch(function(){});
      }
    });
    var resultEl=calcBox.querySelector('.result');
    if(resultEl&&resultEl.nextSibling)
      calcBox.insertBefore(calcShareBtn,resultEl.nextSibling);
    else calcBox.appendChild(calcShareBtn);
  }
  calc();
  syncTierCards();
})();
