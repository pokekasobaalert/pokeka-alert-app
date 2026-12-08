/* 共通スクリプト（全ページ共通）。data/data.json を読み込み、ページごとに必要な部分だけ描画する。 */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
const yen = n => n==null ? '未確認' : n.toLocaleString('ja-JP') + '円';
let DATA=null;
function el(id){return document.getElementById(id);}
function priceMeta(b){
  let s='';
  if(b.ratio!=null) s+='（定価の約'+b.ratio+'倍）';
  if(b.prev_diff!=null && b.prev_diff!==0) s+=' <span class="'+(b.prev_diff>0?'diff-up':'diff-down')+'">前回比 '+(b.prev_diff>0?'+':'')+b.prev_diff.toLocaleString('ja-JP')+'円</span>';
  else if(b.prev_diff===0) s+='（前回比 ±0円）';
  return s;
}
function listPriceLine(b){
  if(b.list_price==null) return '<div>定価：未確認</div>';
  let src='';
  if(b.list_price_source && b.list_price_source.source_name){
    src=' <span class="small">（出典：'+(b.list_price_source.source_url?'<a href="'+esc(b.list_price_source.source_url)+'" target="_blank" rel="noopener">'+esc(b.list_price_source.source_name)+'</a>':esc(b.list_price_source.source_name))+(b.list_price_source.kind==='retail'?'・希望小売価格':'')+'／'+esc(b.list_price_source.checked_label||'')+'）</span>';
  }
  return '<div>定価：'+yen(b.list_price)+src+'</div>';
}
function releaseLine(b){
  if(b.release_date) return '<div class="small">発売日：'+esc(b.release_date_label||b.release_date)+'</div>';
  return '<div class="small">発売日：未確認</div>';
}
function storeDetails(name){
  const rows=(DATA.store_prices||[]).filter(r=>r.product===name);
  if(!rows.length) return '';
  const trs=rows.map(r=>'<tr><td>'+esc(r.store)+'</td><td>'+(r.price_kind==='buyback'?'買取':'相場')+'</td><td>'+yen(r.price)+'</td><td class="small">'+esc(r.source||'')+(r.as_of?'／'+esc(r.as_of):'')+'</td></tr>').join('');
  return '<details><summary>店舗別価格（'+rows.length+'件）を精査する</summary><div class="table-wrap"><table><tr><th>店舗・集約</th><th>種別</th><th>価格</th><th>出典・時点</th></tr>'+trs+'</table></div></details>';
}
function buybackLine(b){
  if(b.buyback_price!=null){
    let src='';
    if(b.buyback_source) src=' <span class="small">（出典：'+(b.buyback_source_url?'<a href="'+esc(b.buyback_source_url)+'" target="_blank" rel="noopener">'+esc(b.buyback_source)+'</a>':esc(b.buyback_source))+(b.buyback_as_of?'／'+esc(b.buyback_as_of):'')+'）</span>';
    return '<div>最高買取：'+yen(b.buyback_price)+src+'</div>';
  }
  return '<div>買取価格：未確認</div>';
}
function card(b){
  return '<div class="card"><strong>'+esc(b.name)+'</strong><div class="price">'+yen(b.market_price)+priceMeta(b)+'</div>'
    + listPriceLine(b)
    + buybackLine(b)
    + releaseLine(b)
    + (b.series?'<div class="small">'+esc(b.series)+'シリーズ／'+esc(b.pack_type||'')+'</div>':'')
    + '<div class="small">出典：'+(b.source_url?'<a href="'+esc(b.source_url)+'" target="_blank" rel="noopener">'+esc(b.source)+'</a>':esc(b.source))+'／確認：'+esc(b.checked_at)+(b.as_of?'／'+esc(b.as_of):'')+(b.note?'／'+esc(b.note):'')+'</div>'
    + storeDetails(b.name) + '</div>';
}
function sortItems(items){
  const sortEl=el('sort'), qEl=el('q');
  const mode=sortEl?sortEl.value:'release-asc';
  const q=qEl?qEl.value.trim():'';
  let out=items.filter(b=>!q || b.name===q);
  const rel=(x)=> x.release_date ? x.release_date : null;
  if(mode==='release-asc') out.sort((a,b)=>{ if(rel(a)&&rel(b)) return rel(a)<rel(b)?-1:rel(a)>rel(b)?1:0; if(rel(a)) return -1; if(rel(b)) return 1; return 0; });
  if(mode==='release-desc') out.sort((a,b)=>{ if(rel(a)&&rel(b)) return rel(a)>rel(b)?-1:rel(a)<rel(b)?1:0; if(rel(a)) return -1; if(rel(b)) return 1; return 0; });
  if(mode==='price-desc') out.sort((a,b)=>(b.market_price||b.buyback_price||0)-(a.market_price||a.buyback_price||0));
  if(mode==='price-asc') out.sort((a,b)=>(a.market_price||a.buyback_price||0)-(b.market_price||b.buyback_price||0));
  if(mode==='ratio-desc') out.sort((a,b)=>(b.ratio||0)-(a.ratio||0));
  if(mode==='diff-desc') out.sort((a,b)=>(b.prev_diff==null?-Infinity:b.prev_diff)-(a.prev_diff==null?-Infinity:a.prev_diff));
  if(mode==='name') out.sort((a,b)=>a.name.localeCompare(b.name,'ja'));
  return out;
}
function fillProductPulldown(){
  const qEl=el('q');
  if(!qEl || qEl.dataset.filled) return;
  const items = el('boxes') ? DATA.boxes : (el('limited') ? DATA.limited_sets : null);
  if(!items) return;
  const sorted=[...items].sort((a,b)=>{ const ra=a.release_date||'9999', rb=b.release_date||'9999'; return ra<rb?-1:ra>rb?1:0; });
  const cur=qEl.value;
  qEl.innerHTML='<option value="">すべての商品（'+items.length+'件）</option>'+sorted.map(b=>'<option value="'+esc(b.name)+'">'+esc(b.name)+'</option>').join('');
  qEl.value=cur;
  qEl.dataset.filled='1';
}
function renderPrices(){
  fillProductPulldown();
  if(el('boxes')) el('boxes').innerHTML = sortItems(DATA.boxes).map(card).join('') || '<p class="small">該当する商品がありません。</p>';
  if(el('limited')) el('limited').innerHTML = sortItems(DATA.limited_sets).map(card).join('') || '<p class="small">該当する商品がありません。</p>';
  if(el('top-boxes')){
    const top=[...DATA.boxes].sort((a,b)=>(b.market_price||0)-(a.market_price||0)).slice(0,3);
    el('top-boxes').innerHTML = top.map(card).join('');
  }
}
function renderChecker(){
  if(!el('checker-list')) return;
  el('checker-note').textContent='参照'+DATA.meta.buyback_reference_stores+'店舗＋集約サイトで巡回し、買取掲載を確認できた商品だけを載せています。掲載が確認できなかった店舗については、各商品の「掲載なしについて」をご覧ください。買取価格は条件（シュリンクの有無・宅配など）で変わります。';
  el('checker-list').innerHTML = DATA.buyback_checker.map(c=>{
    const rows=c.rows.map(r=>'<tr><td>'+esc(r.store)+'</td><td>'+(r.price_kind==='buyback'?'買取':'相場')+'</td><td>'+yen(r.price)+'</td><td class="small">'+(r.source_url?'<a href="'+esc(r.source_url)+'" target="_blank" rel="noopener">'+esc(r.source)+'</a>':esc(r.source))+(r.as_of?'／'+esc(r.as_of):'')+'</td></tr>').join('');
    return '<div class="card"><strong>'+esc(c.product)+'</strong>'
      +'<div class="price">最高買取 '+yen(c.max_buyback)+'</div>'
      +'<div>定価：'+yen(c.list_price)+'／買取掲載を確認できた店舗：'+c.buyback_store_count+'件</div>'
      +'<details><summary>店舗別に比較する</summary><div class="table-wrap"><table><tr><th>店舗・集約</th><th>種別</th><th>価格</th><th>出典・時点</th></tr>'+rows+'</table></div>'
      +'<p class="small">掲載なしについて：参照'+DATA.meta.buyback_reference_stores+'店舗＋集約のうち、上記以外の店舗ではこの商品の買取掲載は今回の巡回（2026-12-08）で確認できませんでした。掲載がない場合でも、店頭では買取を行っていることがあります。</p></details></div>';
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
  if(diff<0){ badge=' <span class="badge badge-ended">受付終了</span>'; }
  else{
    const hours=Math.floor(diff/3600000), days=Math.floor(hours/24);
    remain = days>=1 ? 'あと約'+days+'日' : 'あと約'+hours+'時間';
    if(diff<=24*3600*1000) badge=' <span class="badge badge-soon">締切間近</span>';
    else badge=' <span class="badge badge-open">受付中</span>';
  }
  return '<div class="card"><strong>'+esc(e.store)+'：'+esc(e.product)+'</strong>'+badge
    +'<div>締切：'+esc(e.deadline_label)+(remain?' <strong>（'+remain+'）</strong>':'')+'</div>'
    +(e.apply_label?'<div class="small">受付期間：'+esc(e.apply_label)+'</div>':'')
    +(e.price_label?'<div>'+esc(e.price_label)+'</div>':'')
    +(e.purchase_label?'<div class="small">当選・購入：'+esc(e.purchase_label)+'</div>':'')
    +'<div class="small">'+esc(e.note||'')+' 出典：'+(e.source_url?'<a href="'+esc(e.source_url)+'" target="_blank" rel="noopener">'+esc(e.source)+'</a>':esc(e.source))+'（'+esc(e.checked_label||'')+'）</div></div>';
}
function renderEvents(){
  const list=sortedEvents().map(eventCard).join('');
  if(el('events')) el('events').innerHTML = list;
  if(el('today-events')) el('today-events').innerHTML = list;
}
function renderSchedule(){
  if(!el('schedule-list')) return;
  el('schedule-list').innerHTML = '<div class="table-wrap"><table><tr><th>発売日</th><th>商品</th><th>区分</th><th>価格</th><th>出典</th></tr>'
    + DATA.release_schedule.map(r=>{
      const badge = r.kind==='official' ? '<span class="badge badge-official">公式発表</span>' : (r.kind==='leak' ? '<span class="badge badge-leak">リーク・予想</span>' : '<span class="badge badge-none">公式発表なし</span>');
      return '<tr><td>'+esc(r.date_label)+'</td><td>'+esc(r.name)+'</td><td>'+badge+'</td><td>'+esc(r.price_label||'―')+'</td><td class="small">'+(r.source_url?'<a href="'+esc(r.source_url)+'" target="_blank" rel="noopener">'+esc(r.source)+'</a>':esc(r.source))+'</td></tr>';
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
function linkCard(l){
  return `<div class="card link-card">${l.image?`<img src="${esc(l.image)}" alt="${esc(l.image_alt||l.name)}" loading="lazy" onerror="this.remove()">`:''}<div class="body"><strong>${esc(l.name)}</strong><div class="small">${esc(l.product||'')}</div><div>${esc(l.price_text)}／${esc(l.shop)}／${esc(l.reviews||'')}</div><div class="small">${esc(l.note)}</div><a class="btn" href="${esc(l.url)}" target="_blank" rel="sponsored nofollow noopener">${esc(l.label||'楽天市場で見る')}</a></div></div>`;
}
function renderLinks(){
  if(el('links')) el('links').innerHTML = DATA.affiliate_links.map(linkCard).join('');
  if(el('footer-links')) el('footer-links').innerHTML = DATA.affiliate_links.map(linkCard).join('');
  if(el('sources')) el('sources').innerHTML = DATA.sources.map(s=>'<li>'+(s.url?'<a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.name)+'</a>':esc(s.name))+(s.role?' <span class="small">'+esc(s.role)+'</span>':'')+'</li>').join('');
}
async function load(){
  const res = await fetch('./data/data.json');
  const d = await res.json(); DATA=d;
  const c=d.meta.counts;
  if(el('asof')) el('asof').textContent = '最終更新：' + d.meta.updated_at_label + '／BOX ' + c.boxes + '件・限定セット ' + c.limited_sets + '件・抽選 ' + c.events + '件・店舗別価格 ' + c.store_prices + '件・定価確認 ' + c.list_price_confirmed + '/' + c.list_price_total + '件';
  if(el('stats')) el('stats').innerHTML =
    '<span class="stat">BOX <strong>'+c.boxes+'件</strong></span><span class="stat">限定セット <strong>'+c.limited_sets+'件</strong></span><span class="stat">抽選 <strong>'+c.events+'件</strong></span><span class="stat">買取チェッカー <strong>'+c.buyback_checker_products+'商品</strong></span><span class="stat">買取参照 <strong>'+d.meta.buyback_reference_stores+'店舗</strong></span>';
  renderPrices(); renderChecker(); renderEvents(); renderSchedule(); initAlert(); renderLinks();
  if(el('q')) el('q').addEventListener('change', renderPrices);
  if(el('sort')) el('sort').addEventListener('change', renderPrices);
}
load();
