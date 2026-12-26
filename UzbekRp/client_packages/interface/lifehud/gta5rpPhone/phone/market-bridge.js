'use strict';
(()=>{
const game=typeof mp!=='undefined'&&typeof mp.trigger==='function';let frame=null,shown=false,loaded=false,queued=null;
function post(type,payload){if(frame&&loaded)frame.contentWindow.postMessage({channel:'5vito-host',type,payload},'*');}
function vpnOn(){return !!window.PhoneRuntime?.read?.('cyberlizard',{})?.enabled;}
function leave(){shown=false;if(frame)frame.hidden=true;document.querySelector('#phone').hidden=false;}
window.openMarket=()=>{shown=true;const dark=vpnOn();document.querySelector('#phone').hidden=true;document.querySelector('#preview-event').hidden=true;if(!frame){frame=document.createElement('iframe');frame.id='market-frame';frame.title=dark?'DARKVITO':'5VITO';Object.assign(frame.style,{position:'fixed',inset:'0',width:'100%',height:'100%',border:'0',background:'transparent',zIndex:'20'});frame.src='../market/index.html?embedded=1'+(game?'&game=1':'')+(dark?'&dark=1':'');document.body.append(frame);}else{frame.hidden=false;frame.title=dark?'DARKVITO':'5VITO';post('open',{dark});}frame.focus();};
window.addEventListener('message',e=>{if(!frame||e.source!==frame.contentWindow||e.data?.channel!=='5vito')return;const {type,payload}=e.data;if(type==='ready'){loaded=true;if(queued){post('data',queued);queued=null;}return;}if(!shown)return;if(type==='close'){leave();return;}if(type==='action'||type==='favorite'){PhoneRuntime.request('market.action',type==='favorite'?{operation:'favorite',...payload}:payload||{}).then(result=>post('result',result)).catch(error=>post('result',{ok:false,message:error.message}));return;}if(game&&['requestData','select','favorite'].includes(type))mp.trigger('market:'+type,JSON.stringify(payload||{}));});
window.phoneMarket={hide(){shown=false;if(frame)frame.hidden=true;},setData(data){if(typeof data==='string')data=JSON.parse(data);if(!data||typeof data!=='object')return;if(loaded)post('data',data);else queued=data;},close:leave};
const close=window.phoneUI.close,open=window.phoneUI.open;window.phoneUI.close=()=>{shown=false;queued=null;if(frame)frame.hidden=true;close();};window.phoneUI.open=state=>{shown=false;queued=null;if(frame)frame.hidden=true;open(state);};
})();
