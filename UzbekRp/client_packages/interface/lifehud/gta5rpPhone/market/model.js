(function(root){
const validPages=new Set(['home','history','houses','new','mine','favorites','recent','items','clothing','bags','transport','apartments','mansions','businesses','services','dash','detail','publish','report','confirm']);
function normalize(rows){if(!Array.isArray(rows))return [];const seen=new Set();return (rows||[]).filter(x=>x&&typeof x.id==='string'&&!seen.has(x.id)&&(seen.add(x.id),true)&&typeof x.title==='string'&&Number.isFinite(x.price)&&x.price>=0).map(x=>({...x}));}
function query(rows,{search='',sort='default',min='',max=''}={}){const needle=String(search).toLocaleLowerCase('ru');let items=(rows||[]).filter(x=>(x.title+' '+(x.description||'')).toLocaleLowerCase('ru').includes(needle)&&(min===''||x.price>=Number(min))&&(max===''||x.price<=Number(max)));if(sort==='low')items=items.slice().sort((a,b)=>a.price-b.price);if(sort==='high')items=items.slice().sort((a,b)=>b.price-a.price);return items;}
const api={normalize,query,validPage:p=>validPages.has(p)};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MarketModel=api;
})(typeof window!=='undefined'?window:globalThis);
