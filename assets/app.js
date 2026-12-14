/* 共通スクリプト（全ページ共通）。data/data.json を読み込み、ページごとに必要な部分だけ描画する。
   デザイン方針：数字（価格・倍率・前回比）を大きく・色分けをはっきり、出典などの細部は小さく薄く。 */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
const yen = n => n==null ? '未確認' : n.toLocaleString('ja-JP') + '円';
const signed = n => (n>0?'+':'−') + Math.abs(n).toLocaleString('ja-JP') + '円';
let DATA=null;
function el(id){return document.getElementById(id);}
/* 倍率バッジ（定価の約○倍） */
function ratioBadge(b){
  if(b.ratio==null) return '';
  return ' <span class="ratio-badge">定価の約'+b.ratio+'倍</span>';
}
/* 前回比（大きく・色分け：上昇=赤系、下落=青系） */
function diffSpan(b){
  if(b.prev_diff==null) return '';
  if(b.prev_diff===0) return ' <span class="diff-big diff-flat">前回比 ±0円</span>';
  if(b.prev_diff>0) return ' <span class="diff-big diff-up">▲ 前回比 +'+b.prev_diff.toLocaleString('ja-JP')+'円</span>';
  return ' <span class="diff-big diff-down">▼ 前回比 '+b.prev_diff.toLocaleString('ja-JP')+'円</span>';
}
function listPriceLine(b){
  if(b.list_price==null) return '<div class="kv">定価：<span class="unknown">未確認</span></div>';
  let src='';
  if(b.list_price_source && b.list_price_source.source_name){
    src=' <span class="fine">（出典：'+(b.list_price_source.source_url?'<a href="'+esc(b.list_price_source.source_url)+'" target="_blank" rel="noopener">'+esc(b.list_price_source.source_name)+'</a>':esc(b.list_price_source.source_name))+(b.list_price_source.kind==='retail'?'・希望小売価格':'')+'／'+esc(b.list_price_source.checked_label||'')+'）</span>';
  }
  return '<div class="kv">定価：<strong>'+yen(b.list_price)+'</strong>'+src+'</div>';
}
function releaseLine(b){
  if(b.release_date) return '<div class="fine">発売日：'+esc(b.release_date_label||b.release_date)+'</div>';
  return '<div class="fine">発売日：未確認</div>';
}
function storeDetails(name){
  const rows=(DATA.store_prices||[]).filter(r=>r.product===name);
  if(!rows.length) return '';
  const trs=rows.map(r=>'<tr><td>'+esc(r.store)+'</td><td>'+(r.price_kind==='buyback'?'買取':'相場')+'</td><td>'+yen(r.price)+'</td><td class="fine">'+esc(r.source||'')+(r.as_of?'／'+esc(r.as_of):'')+'</td></tr>').join('');
  return '<details><summary>買取・相場を店舗別に精査する（'+rows.length+'件）</summary><div class="table-wrap"><table><tr><th>店舗・集約</th><th>種別</th><th>価格</th><th>出典・時点</th></tr>'+trs+'</table></div></details>';
}
/* 買取比較ブロック：最高買取を大きく、相場との差額も見せる */
function buybackBlock(b){
  if(b.buyback_price==null) return '<div class="kv dim">買取価格：未確認</div>';
  let gap='';
  if(b.market_price!=null){
    const g=b.buyback_price-b.market_price;
    if(g>=0) gap=' <span class="gap gap-plus">相場との差 '+signed(g)+'（買取が相場以上）</span>';
    else gap=' <span class="gap">相場との差 '+signed(g)+'</span>';
  }
  let src='';
  if(b.buyback_source) src=' <span class="fine">（出典：'+(b.buyback_source_url?'<a href="'+esc(b.buyback_source_url)+'" target="_blank" rel="noopener">'+esc(b.buyback_source)+'</a>':esc(b.buyback_source))+(b.buyback_as_of?'／'+esc(b.buyback_as_of):'')+'）</span>';
  return '<div class="buyback-box"><span class="k">最高買取</span> <span class="buyback-price">'+yen(b.buyback_price)+'</span>'+gap+src+'</div>';
}
function card(b){
  const hot = b.prev_diff!=null && b.prev_diff>0;
  return '<div class="card'+(hot?' card-hot':'')+'"><div class="card-head"><strong class="card-name">'+esc(b.name)+'</strong>'+(hot?' <span class="badge badge-hot">値上がり中</span>':'')+ratioBadge(b)+'</div>'
    + '<div class="price-row"><span class="price-label">相場</span><span class="price">'+yen(b.market_price)+'</span>'+diffSpan(b)+'</div>'
    + listPriceLine(b)
    + buybackBlock(b)
    + releaseLine(b)
    + (b.series?'<div class="fine">'+esc(b.series)+'シリーズ／'+esc(b.pack_type||'')+'</div>':'')
    + '<div class="fine">出典：'+(b.source_url?'<a href="'+esc(b.source_url)+'" target="_blank" rel="noopener">'+esc(b.source)+'</a>':esc(b.source))+'／確認：'+esc(b.checked_at)+(b.as_of?'／'+esc(b.as_of):'')+(b.note?'／'+esc(b.note):'')+'</div>'
    + storeDetails(b.name) + '</div>';
}
function sortItems(items){
  const sortEl=el('sort'), qEl=el('q'), recentEl=el('recent-only');
  const mode=sortEl?sortEl.value:'release-asc';
  const q=qEl?qEl.value.trim():'';
  let out=items.filter(b=>!q || b.name===q);
  if(recentEl && recentEl.checked) out=out.filter(b=>b.release_date && b.release_date>='2023-01-01');
  const rel=(x)=> x.release_date ? x.release_date : null;
  if(mode==='release-asc') out.sort((a,b)=>{ if(rel(a)&&rel(b)) return rel(a)<rel(b)?-1:rel(a)>rel(b)?1:0; if(rel(a)) return -1; if(rel(b)) return 1; return 0; });
  if(mode==='release-desc') out.sort((a,b)=>{ if(rel(a)&&rel(b)) return rel(a)>rel(b)?-1:rel(a)<rel(b)?1:0; if(rel(a)) return -1; if(rel(b)) return 1; return 0; });
  if(mode==='price-desc') out.sort((a,b)=>(b.market_price||b.buyback_price||0)-(a.market_price||a.buyback_price||0));
  if(mode==='price-asc') out.sort((a,b)=>(a.market_price||a.buyback_price||0)-(b.market_price||b.buyback_price||0));
  if(mode==='buyback-desc') out.sort((a,b)=>(b.buyback_price||0)-(a.buyback_price||0));
  if(mode==='ratio-desc') out.sort((a,b)=>(b.ratio||0)-(a.ratio||0));
  if(mode==='diff-desc') out.sort((a,b)=>(b.prev_diff==null?-Infinity:b.prev_diff)-(a.prev_diff==null?-Infinity:a.prev_diff));
  if(mode==='name') out.sort((a,b)=>a.name.localeCompare(b.name,'ja'));
  return out;
}
function fillProductPulldown(){
  const qEl=el('q');
  if(!qEl || qEl.dataset.filled) return;
  const items = el('limited') ? DATA.limited_sets : null;
  if(!items) return;
  const sorted=[...items].sort((a,b)=>{ const ra=a.release_date||'9999', rb=b.release_date||'9999'; return ra<rb?-1:ra>rb?1:0; });
  const cur=qEl.value;
  qEl.innerHTML='<option value="">すべての商品（'+items.length+'件）</option>'+sorted.map(b=>'<option value="'+esc(b.name)+'">'+esc(b.name)+'</option>').join('');
  qEl.value=cur;
  qEl.dataset.filled='1';
}
function renderPrices(){
  fillProductPulldown();
  if(el('limited')) el('limited').innerHTML = sortItems(DATA.limited_sets).map(card).join('') || '<p class="small">該当する商品がありません。</p>';
  if(el('top-boxes')){
    const top=[...DATA.boxes].sort((a,b)=>(b.market_price||0)-(a.market_price||0)).slice(0,3);
    el('top-boxes').innerHTML = top.map(card).join('');
  }
  if(el('top-risers')){
    const risers=[...DATA.boxes].filter(b=>b.prev_diff!=null && b.prev_diff>0).sort((a,b)=>b.prev_diff-a.prev_diff).slice(0,5);
    el('top-risers').innerHTML = risers.length ? risers.map(b=>'<div class="card riser-row"><div class="riser-main"><strong class="card-name">'+esc(b.name)+'</strong><div class="price-row"><span class="price-label">相場</span><span class="price">'+yen(b.market_price)+'</span>'+diffSpan(b)+'</div></div><a class="btn-sub" href="./box.html">BOX相場で見る</a></div>').join('') : '<p class="small">前回比プラスのBOXは現在ありません。</p>';
  }
}

/* ===== BOXページ：段階ピッカー（シリーズ → 発売年 → BOX名） =====
   最初は選択UIだけを表示し、選ぶたびに該当BOXだけを出す。フリーワードは使わない。 */
const SERIES_LABELS={
  'MEGA':'MEGAシリーズ','SV':'スカーレット＆バイオレット（SV）','S':'ソード＆シールド（S）',
  'SM':'サン＆ムーン（SM）','XY':'XYシリーズ','BW':'ブラック＆ホワイト（BW）',
  'DPt':'DPtシリーズ','DP':'ダイヤモンド＆パール（DP）','LEGEND':'LEGENDシリーズ',
  'ADV':'ADVシリーズ','e':'eシリーズ','neo':'neoシリーズ','初代':'初代シリーズ',
  'ポケモンカードゲーム':'ポケモンカードゲーム（PCG）'
};
let boxView='card';
function seriesLabel(k){ return SERIES_LABELS[k]||k; }
function boxFiltered(){
  const ss=el('series-sel'), ys=el('year-sel'), bs=el('box-sel');
  if(!ss || !ss.value) return null; /* 未選択 = まだ何も出さない */
  let out=DATA.boxes.filter(b=>(b.series||'')===ss.value);
  if(ys && ys.value) out=out.filter(b=>(b.release_date||'').slice(0,4)===ys.value);
  if(bs && bs.value) out=out.filter(b=>b.name===bs.value);
  const recentEl=el('recent-only');
  if(recentEl && recentEl.checked) out=out.filter(b=>b.release_date && b.release_date>='2023-01-01');
  /* 並び替えは sortItems のロジックを流用（#q は無いので名前絞り込みなし） */
  const sortEl=el('sort'); const mode=sortEl?sortEl.value:'release-asc';
  const rel=x=>x.release_date||null;
  if(mode==='release-asc') out.sort((a,b)=>{ if(rel(a)&&rel(b)) return rel(a)<rel(b)?-1:rel(a)>rel(b)?1:0; if(rel(a)) return -1; if(rel(b)) return 1; return 0; });
  if(mode==='release-desc') out.sort((a,b)=>{ if(rel(a)&&rel(b)) return rel(a)>rel(b)?-1:rel(a)<rel(b)?1:0; if(rel(a)) return -1; if(rel(b)) return 1; return 0; });
  if(mode==='price-desc') out.sort((a,b)=>(b.market_price||b.buyback_price||0)-(a.market_price||a.buyback_price||0));
  if(mode==='price-asc') out.sort((a,b)=>(a.market_price||a.buyback_price||0)-(b.market_price||b.buyback_price||0));
  if(mode==='buyback-desc') out.sort((a,b)=>(b.buyback_price||0)-(a.buyback_price||0));
  if(mode==='ratio-desc') out.sort((a,b)=>(b.ratio||0)-(a.ratio||0));
  if(mode==='diff-desc') out.sort((a,b)=>(b.prev_diff==null?-Infinity:b.prev_diff)-(a.prev_diff==null?-Infinity:a.prev_diff));
  if(mode==='name') out.sort((a,b)=>a.name.localeCompare(b.name,'ja'));
  return out;
}
function boxTable(items){
  const rows=items.map(b=>{
    const diff = b.prev_diff==null ? '' : (b.prev_diff>0 ? ' <span class="num-up">▲+'+b.prev_diff.toLocaleString('ja-JP')+'</span>' : (b.prev_diff<0 ? ' <span class="num-down">▼'+b.prev_diff.toLocaleString('ja-JP')+'</span>' : ' <span class="num-unknown">±0</span>'));
    return '<tr><td class="t-name">'+esc(b.name)+'</td>'
      +'<td class="t-date">'+esc(b.release_date_label||b.release_date||'未確認')+'</td>'
      +'<td>'+(b.list_price==null?'<span class="num-unknown">未確認</span>':'<span class="num-gold">'+yen(b.list_price)+'</span>')+'</td>'
      +'<td>'+(b.market_price==null?'<span class="num-unknown">未確認</span>':'<span class="num-gold">'+yen(b.market_price)+'</span>'+diff)+'</td>'
      +'<td>'+(b.buyback_price==null?'<span class="num-unknown">未確認</span>':'<span class="num-buy">'+yen(b.buyback_price)+'</span>')+'</td></tr>';
  }).join('');
  return '<div class="table-wrap"><table class="price-table"><tr><th>BOX名</th><th>発売日</th><th>定価</th><th>相場（前回比）</th><th>最高買取</th></tr>'+rows+'</table></div>'
    +'<p class="fine">出典・確認時点などの詳細は「カード表示」で各商品ごとに確認できます。価格＝金、上昇＝赤、下落＝青、買取＝緑で統一しています。</p>';
}
function renderBoxResults(){
  const box=el('boxes'); if(!box) return;
  const items=boxFiltered();
  if(items===null){ box.innerHTML='<p class="small">上でシリーズを選ぶと、ここにBOXが表示されます。</p>'; return; }
  if(!items.length){ box.innerHTML='<p class="small">該当するBOXがありません。シリーズや発売年を選び直してください。</p>'; return; }
  const head='<p class="result-count">'+items.length+'件のBOXを表示中</p>';
  box.innerHTML = head + (boxView==='table' ? boxTable(items) : items.map(card).join(''));
}
function fillYearsAndNames(){
  const ss=el('series-sel'), ys=el('year-sel'), bs=el('box-sel');
  const inSeries=DATA.boxes.filter(b=>(b.series||'')===ss.value);
  const years=[...new Set(inSeries.map(b=>(b.release_date||'').slice(0,4)).filter(y=>y))].sort();
  ys.innerHTML='<option value="">すべての発売年</option>'+years.map(y=>'<option value="'+y+'">'+y+'年</option>').join('');
  ys.disabled=false;
  fillBoxNames(inSeries);
}
function fillBoxNames(inSeries){
  const ys=el('year-sel'), bs=el('box-sel');
  let pool=inSeries;
  if(ys && ys.value) pool=pool.filter(b=>(b.release_date||'').slice(0,4)===ys.value);
  const sorted=[...pool].sort((a,b)=>{ const ra=a.release_date||'9999', rb=b.release_date||'9999'; return ra<rb?-1:ra>rb?1:0; });
  bs.innerHTML='<option value="">すべてのBOX（'+sorted.length+'件）</option>'+sorted.map(b=>'<option value="'+esc(b.name)+'">'+esc(b.name)+'</option>').join('');
  bs.disabled=false;
}
function initBoxPicker(){
  const ss=el('series-sel'); if(!ss) return;
  /* シリーズは、そのシリーズの最新発売日が新しい順に並べる */
  const keys=[...new Set(DATA.boxes.map(b=>b.series||'').filter(Boolean))];
  keys.sort((a,b)=>{
    const ma=Math.max(...DATA.boxes.filter(x=>(x.series||'')===a).map(x=>x.release_date||''));
    const mb=Math.max(...DATA.boxes.filter(x=>(x.series||'')===b).map(x=>x.release_date||''));
    return ma<mb?1:ma>mb?-1:0;
  });
  ss.innerHTML='<option value="">シリーズを選んでください</option>'+keys.map(k=>{
    const n=DATA.boxes.filter(x=>(x.series||'')===k).length;
    return '<option value="'+esc(k)+'">'+esc(seriesLabel(k))+'（'+n+'件）</option>';
  }).join('');
  ss.addEventListener('change',()=>{ fillYearsAndNames(); renderBoxResults(); });
  el('year-sel').addEventListener('change',()=>{ fillBoxNames(DATA.boxes.filter(b=>(b.series||'')===ss.value)); renderBoxResults(); });
  el('box-sel').addEventListener('change', renderBoxResults);
  const vc=el('view-card'), vt=el('view-table');
  if(vc&&vt){
    vc.addEventListener('click',()=>{ boxView='card'; vc.setAttribute('aria-pressed','true'); vt.setAttribute('aria-pressed','false'); renderBoxResults(); });
    vt.addEventListener('click',()=>{ boxView='table'; vt.setAttribute('aria-pressed','true'); vc.setAttribute('aria-pressed','false'); renderBoxResults(); });
  }
  renderBoxResults();
}

/* 売り時チェッカー：定価・相場・最高買取を並べ、定価比と相場との差額を見せる */
function renderChecker(){
  if(!el('checker-list')) return;
  el('checker-note').textContent='「今売るといくらか」が一目で分かるページです。各商品に定価・相場・最高買取を並べ、今売ると定価の何倍になるか、相場と最高買取の差額を表示しています。参照'+DATA.meta.buyback_reference_stores+'店舗＋集約サイトで巡回し、買取掲載を確認できた商品を載せています。買取価格は条件（シュリンクの有無・宅配など）で変わります。';
  el('checker-list').innerHTML = DATA.buyback_checker.map(c=>{
    const rows=c.rows.map(r=>'<tr><td>'+esc(r.store)+'</td><td>'+(r.price_kind==='buyback'?'買取':'相場')+'</td><td>'+yen(r.price)+'</td><td class="fine">'+(r.source_url?'<a href="'+esc(r.source_url)+'" target="_blank" rel="noopener">'+esc(r.source)+'</a>':esc(r.source))+(r.as_of?'／'+esc(r.as_of):'')+'</td></tr>').join('');
    let sellRatio='';
    if(c.max_buyback!=null && c.list_price){
      const r=Math.round((c.max_buyback/c.list_price)*10)/10;
      sellRatio='<span class="sell-badge">今売ると定価の約'+r.toLocaleString('ja-JP')+'倍</span>';
    }
    let gapLine='';
    if(c.max_buyback!=null && c.market_price!=null){
      const g=c.max_buyback-c.market_price;
      gapLine = g>=0 ? '<span class="gap gap-plus">相場と最高買取の差 '+signed(g)+'（最高買取が相場を上回っています）</span>' : '<span class="gap">相場と最高買取の差 '+signed(g)+'（相場の方が高い）</span>';
    } else if(c.max_buyback==null){
      gapLine='<span class="gap">最高買取：未確認</span>';
    } else {
      gapLine='<span class="gap">相場：未確認のため差額は表示できません</span>';
    }
    return '<div class="card sell-card"><strong class="card-name">'+esc(c.product)+'</strong>'
      +'<div class="sell-grid">'
      +'<div class="sell-cell"><span class="k">定価</span><span class="v">'+yen(c.list_price)+'</span></div>'
      +'<div class="sell-cell"><span class="k">相場</span><span class="v">'+yen(c.market_price)+'</span></div>'
      +'<div class="sell-cell"><span class="k">最高買取</span><span class="v v-gold">'+yen(c.max_buyback)+'</span></div>'
      +'</div>'
      +'<div class="sell-points">'+sellRatio+gapLine+'</div>'
      +'<div class="fine">買取掲載を確認できた店舗：'+c.buyback_store_count+'件／確認：'+esc(c.checked_at||'')+'</div>'
      +'<details><summary>店舗別に比較する</summary><div class="table-wrap"><table><tr><th>店舗・集約</th><th>種別</th><th>価格</th><th>出典・時点</th></tr>'+rows+'</table></div>'
      +'<p class="fine">掲載なしについて：参照'+DATA.meta.buyback_reference_stores+'店舗＋集約のうち、上記以外の店舗ではこの商品の買取掲載は今回の巡回（2026-12-08）で確認できませんでした。掲載がない場合でも、店頭では買取を行っていることがあります。</p></details></div>';
  }).join('');
}
/* 抽選：締切が近い順（受付終了は末尾）。残り時間と状態バッジを表示する。 */
function sortedEvents(){
  const now=Date.now();
  return [...DATA.events].sort((a,b)=>{
    const da=new Date(a.deadline).getTime(), db=new Date(b.deadline).getTime();
    const ea=da<now, eb=db<now;
    if(ea!==eb) return ea?1:-1;
    return da-db;
  });
}
function eventCard(e){
  const now=Date.now();
  const dl=new Date(e.deadline).getTime();
  const diff=dl-now;
  let badge='', remain='';
  const startMs = e.apply_start ? new Date(e.apply_start).getTime() : null;
  if(startMs && startMs>now){ badge=' <span class="badge badge-soon">受付前</span>'; }
  else if(diff<0){ badge=' <span class="badge badge-ended">受付終了</span>'; }
  else{
    const hours=Math.floor(diff/3600000), days=Math.floor(hours/24);
    remain = days>=1 ? 'あと約'+days+'日' : 'あと約'+hours+'時間';
    if(diff<=24*3600*1000) badge=' <span class="badge badge-soon">締切間近</span>';
    else badge=' <span class="badge badge-open">受付中</span>';
  }
  if(e.found_at && (now - new Date(e.found_at).getTime()) < 72*3600*1000 && (now - new Date(e.found_at).getTime()) >= 0){
    badge += ' <span class="badge badge-new">NEW 新規</span>';
  }
  const hotCls = (diff>=0 && diff<=24*3600*1000) ? ' card-hot card-deadline' : '';
  return '<div class="card'+hotCls+'"><strong class="card-name">'+esc(e.store)+'：'+esc(e.product)+'</strong>'+badge
    +'<div class="deadline-line">締切：'+esc(e.deadline_label)+(remain?' <span class="remain-big">'+remain+'</span>':'')+'</div>'
    +(e.apply_label?'<div class="fine">受付期間：'+esc(e.apply_label)+'</div>':'')
    +(e.price_label?'<div>'+esc(e.price_label)+'</div>':'')
    +(e.purchase_label?'<div class="fine">当選・購入：'+esc(e.purchase_label)+'</div>':'')
    +'<div class="fine">'+esc(e.note||'')+' 出典：'+(e.source_url?'<a href="'+esc(e.source_url)+'" target="_blank" rel="noopener">'+esc(e.source)+'</a>':esc(e.source))+'（'+esc(e.checked_label||'')+'）</div></div>';
}
function renderEvents(){
  if(el('events')) el('events').innerHTML = sortedEvents().map(eventCard).join('');
  if(el('today-events')){
    const now=new Date();
    const isToday = e => { const d=new Date(e.deadline); return d.getTime()>=now.getTime() && d.getFullYear()===now.getFullYear() && d.getMonth()===now.getMonth() && d.getDate()===now.getDate(); };
    const todays=sortedEvents().filter(isToday);
    if(todays.length){
      el('today-events').innerHTML = todays.map(eventCard).join('');
    }else{
      const upcoming=sortedEvents().filter(e=>new Date(e.deadline).getTime()>=now.getTime()).slice(0,2);
      el('today-events').innerHTML = '<p class="small">本日締切の抽選はありません。次に締切が近い抽選はこちらです。</p>' + upcoming.map(eventCard).join('');
    }
  }
}
function renderSchedule(){
  if(!el('schedule-list')) return;
  el('schedule-list').innerHTML = '<div class="table-wrap"><table><tr><th>発売日</th><th>商品</th><th>区分</th><th>価格</th><th>出典</th></tr>'
    + DATA.release_schedule.map(r=>{
      const badge = r.kind==='official' ? '<span class="badge badge-official">公式発表</span>' : (r.kind==='leak' ? '<span class="badge badge-leak">リーク・予想</span>' : '<span class="badge badge-none">公式発表なし</span>');
      return '<tr><td>'+esc(r.date_label)+'</td><td>'+esc(r.name)+'</td><td>'+badge+'</td><td>'+esc(r.price_label||'―')+'</td><td class="fine">'+(r.source_url?'<a href="'+esc(r.source_url)+'" target="_blank" rel="noopener">'+esc(r.source)+'</a>':esc(r.source))+'</td></tr>';
    }).join('') + '</table></div>';
}
/* アラート登録（localStorage） */
const AKEY='pokeka_alert_watches_v1';
function getWatches(){ try{return JSON.parse(localStorage.getItem(AKEY)||'[]');}catch(e){return [];} }
function setWatches(w){ localStorage.setItem(AKEY, JSON.stringify(w)); }
function findProduct(name){
  const all=[...DATA.boxes, ...DATA.limited_sets];
  let hit=all.find(b=>b.name===name);
  if(hit) return hit;
  hit=all.find(b=>b.name.startsWith(name) || name.startsWith(b.name));
  return hit||null;
}
function renderWatches(){
  if(el('alert-list')){
    const w=getWatches();
    el('alert-list').innerHTML = w.length ? w.map((x,i)=>'<div class="card alert-row"><span><strong>'+esc(x.name)+'</strong>'+(x.target?' <span class="small">目標 '+yen(x.target)+'</span>':'')+'</span><button class="btn-sub" type="button" data-del="'+i+'">削除</button></div>').join('') : '<p class="small">まだ登録がありません。</p>';
  }
  if(el('mypage-list')){
    const w=getWatches();
    if(!w.length){
      el('mypage-list').innerHTML='<p class="small">まだ登録がありません。下のフォームから気になる商品を登録すると、ここにその商品だけの相場が並びます。</p>';
    }else{
      el('mypage-list').innerHTML = w.map((x,i)=>{
        const p=findProduct(x.name);
        let head='<div class="alert-row"><span><strong>'+esc(x.name)+'</strong>'
          +(x.target?' <span class="small">目標価格 '+yen(x.target)+'</span>':'')
          +(p && x.target && p.market_price!=null && p.market_price<=x.target ? ' <span class="badge badge-official">目標価格以下</span>' : '')
          +'</span><button class="btn-sub" type="button" data-del="'+i+'">削除</button></div>';
        if(p) return '<div class="card">'+head+card(p)+'</div>';
        return '<div class="card">'+head+'<p class="small">この商品の相場データは現在掲載していません。BOX相場・限定セットのページで近い商品を確認してください。</p></div>';
      }).join('');
    }
  }
  document.querySelectorAll('[data-del]').forEach(btn=>btn.addEventListener('click',()=>{ const w=getWatches(); w.splice(Number(btn.getAttribute('data-del')),1); setWatches(w); renderWatches(); }));
}
function initAlert(){
  renderWatches();
  if(!el('alert-select')) return;
  const sel=el('alert-select');
  sel.innerHTML = DATA.alert_catalog.map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join('') + '<option value="__custom__">その他（自由入力）</option>';
  el('alert-add').addEventListener('click',()=>{
    const custom=el('alert-custom').value.trim();
    const name = custom || sel.value;
    if(!name || name==='__custom__'){ alert('商品名を選ぶか、自由入力に商品名を入れてください。'); return; }
    const p=el('alert-price').value;
    const w=getWatches(); w.push({name:name, target: p?Number(p):null, created_at:new Date().toISOString()}); setWatches(w);
    el('alert-custom').value=''; el('alert-price').value='';
    renderWatches();
  });
}
const GO_SLUGS = {'楽天市場 eyesrail-r':'eyesrail','楽天市場 ohstore':'ohstore','楽天市場 kotakasi0217':'kotakasi','楽天市場 toyger':'toyger'};
function linkHref(l){
  const slug = l.slug || GO_SLUGS[l.shop];
  return slug ? '/go/' + slug : l.url;
}
const AFF_ORDER = ['kotakasi','eyesrail','toyger','ohstore'];
const AFF_BADGE = {'kotakasi':'まとめ買い向き・最安','eyesrail':'UVカット・ブランド品','toyger':'大容量・シングル保管向き','ohstore':'入門向け'};
function sortedLinks(){
  return [...DATA.affiliate_links].sort((a,b)=>{
    const ia=AFF_ORDER.indexOf(a.slug||GO_SLUGS[a.shop]); const ib=AFF_ORDER.indexOf(b.slug||GO_SLUGS[b.shop]);
    return (ia<0?99:ia)-(ib<0?99:ib);
  });
}
function linkCard(l){
  const badge=AFF_BADGE[l.slug||GO_SLUGS[l.shop]];
  return `<div class="card link-card">${l.image?`<img src="${esc(l.image)}" alt="${esc(l.image_alt||l.name)}" loading="lazy" onerror="this.remove()">`:''}<div class="body">${badge?`<span class="badge">${esc(badge)}</span> `:''}<strong>${esc(l.name)}</strong><div class="fine">${esc(l.product||'')}</div><div>${esc(l.price_text)}／${esc(l.shop)}／${esc(l.reviews||'')}</div><div class="fine">${esc(l.note)}</div><a class="btn" href="${esc(linkHref(l))}" target="_blank" rel="sponsored nofollow noopener">${esc(l.label||'楽天市場で見る')}</a></div></div>`;
}
function renderLinks(){
  if(el('links')) el('links').innerHTML = sortedLinks().map(linkCard).join('');
  if(el('footer-links')) el('footer-links').innerHTML = sortedLinks().map(linkCard).join('');
  if(el('context-aff')) el('context-aff').innerHTML = sortedLinks().map(linkCard).join('');
  if(el('sources')) el('sources').innerHTML = DATA.sources.map(s=>'<li>'+(s.url?'<a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.name)+'</a>':esc(s.name))+(s.role?' <span class="fine">'+esc(s.role)+'</span>':'')+'</li>').join('');
}
async function load(){
  const res = await fetch('./data/data.json');
  const d = await res.json(); DATA=d;
  const c=d.meta.counts;
  if(el('asof')) el('asof').textContent = '最終更新：' + d.meta.updated_at_label + '／BOX ' + c.boxes + '件・限定セット ' + c.limited_sets + '件・抽選 ' + c.events + '件・店舗別価格 ' + c.store_prices + '件・定価確認 ' + c.list_price_confirmed + '/' + c.list_price_total + '件';
  if(el('stats')) el('stats').innerHTML =
    '<span class="stat">BOX <strong>'+c.boxes+'件</strong></span><span class="stat">限定セット <strong>'+c.limited_sets+'件</strong></span><span class="stat">抽選 <strong>'+c.events+'件</strong></span><span class="stat">売り時チェッカー <strong>'+c.buyback_checker_products+'商品</strong></span><span class="stat">買取参照 <strong>'+d.meta.buyback_reference_stores+'店舗</strong></span>';
  renderPrices(); renderChecker(); renderEvents(); renderSchedule(); initAlert(); renderLinks(); initBoxPicker();
  if(el('q')) el('q').addEventListener('change', renderPrices);
  if(el('sort')) el('sort').addEventListener('change', ()=>{ renderPrices(); renderBoxResults(); });
  if(el('recent-only')) el('recent-only').addEventListener('change', ()=>{ renderPrices(); renderBoxResults(); });
}
load();
