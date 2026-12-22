(function(){
  var days=document.getElementById('days'),style=document.getElementById('style'),
      city=document.getElementById('city'),total=document.getElementById('total'),
      per=document.getElementById('perday'),summary=document.getElementById('summary');
  if(!days)return;
  var fmt=new Intl.NumberFormat('en-US');
  function calc(){
    var d=Math.max(1,Math.min(60,parseInt(days.value,10)||1));
    var rate=parseInt(style.value,10);
    var t=d*rate;
    total.textContent='\u20A9'+fmt.format(t);
    per.textContent='\u20A9'+fmt.format(rate)+' \u00D7 '+d;
    summary.textContent=city.options[city.selectedIndex].text+' \u00B7 '+
      style.options[style.selectedIndex].text;
  }
  [days,style,city].forEach(function(el){el.addEventListener('input',calc);el.addEventListener('change',calc);});
  calc();
})();
