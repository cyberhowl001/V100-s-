// deriv.jsx: live Volatility 100 (1s) SMC chart. Signals only.
// Needs React 18 and Tailwind CSS.
import React, { useState, useEffect, useRef } from 'react';

function analyse(c,S=3){
  const r={trend:0,hi:0,lo:0,obB:null,obS:null,fB:null,fS:null,ev:[]};let high=0,low=0,th=0,tl=0;
  for(let j=2*S;j<c.length;j++){
    const i=j-S,x=c[j];let H=true,L=true;
    for(let k=1;k<=S;k++){
      if(c[i].high<=c[i-k].high||c[i].high<c[i+k].high)H=false;
      if(c[i].low>=c[i-k].low||c[i].low>c[i+k].low)L=false;}
    if(H){high=r.hi=c[i].high;th=c[i].t} if(L){low=r.lo=c[i].low;tl=c[i].t}
    if(r.obB&&x.close<r.obB.bot)r.obB=null; if(r.fB&&x.close<r.fB.bot)r.fB=null;
    if(r.obS&&x.close>r.obS.top)r.obS=null; if(r.fS&&x.close>r.fS.top)r.fS=null;
    if(x.low>c[j-2].high)r.fB={top:x.low,bot:c[j-2].high,t:c[j-1].t};
    if(x.high<c[j-2].low)r.fS={top:c[j-2].low,bot:x.high,t:c[j-1].t};
    for(const d of[1,-1]){
      const lv=d>0?high:low;if(!lv)continue;
      const tip=d>0?x.high:x.low,from=d>0?th:tl;
      if(d*(x.close-lv)>0){
        r.ev.push({from,to:x.t,p:lv,d,name:r.trend===-d?'CHoCH':'BOS'});r.trend=d;
        for(let k=j-1;k>=Math.max(0,j-20);k--)if(d*(c[k].close-c[k].open)<0){
          const z={top:c[k].high,bot:c[k].low,t:c[k].t};d>0?r.obB=z:r.obS=z;break;}
        if(d>0)high=0;else low=0;
      }else if(d*(tip-lv)>0)r.ev.push({to:x.t,p:tip,d,name:'sweep'});
    }
  }
  return r;
}
const atr=c=>{let s=0;for(let i=c.length-14;i<c.length;i++){const p=c[i-1].close;s+=Math.max(c[i].high,p)-Math.min(c[i].low,p)}return s/14};

const AXIS=76, FOOT=18;
function draw(cv,bars,m,trade,show,gran,epoch,cross){
  if(!bars.length||!m)return;
  const r=window.devicePixelRatio||1,W=cv.clientWidth,H=cv.clientHeight;cv.width=W*r;cv.height=H*r;
  const g=cv.getContext('2d');g.scale(r,r);g.font='12px system-ui';
  const dark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
  const UP='#26a69a',DN='#ef4444',INK=dark?'#e2e8f0':'#0f172a',MUTE='#64748b',GRID=dark?'#334155':'#e2e8f0';
  const v=bars.slice(-show),PW=W-AXIS,PH=H-FOOT,w=PW/(v.length+2);
  let hi=Math.max(...v.map(k=>k.high)),lo=Math.min(...v.map(k=>k.low));
  if(trade){hi=Math.max(hi,trade.sl,trade.tp);lo=Math.min(lo,trade.sl,trade.tp)}
  const pad=(hi-lo)*0.06||1;hi+=pad;lo-=pad;
  const Y=p=>(hi-p)/(hi-lo)*PH,price=y=>hi-y/PH*(hi-lo),X=t=>Math.max(0,((t-v[0].t)/gran+0.5)*w);
  const stroke=(x1,y1,x2,y2,col,dash)=>{g.strokeStyle=col;g.setLineDash(dash||[]);g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.setLineDash([])};
  const stamp=t=>{const d=new Date(t*1000).toISOString();return gran>=3600?`${d.slice(8,10)}/${d.slice(5,7)} ${d.slice(11,16)}`:d.slice(11,16)};

  // price scale: evenly spaced numbers with dashed grid lines
  for(let y=14;y<PH-6;y+=34){stroke(0,y,PW,y,GRID,[6,5]);g.fillStyle=INK;g.fillText(price(y).toFixed(2),PW+6,y+4)}
  stroke(PW,0,PW,PH,GRID);
  const every=Math.max(1,Math.ceil(70/w));
  for(let i=0;i<v.length;i+=every){const x=i*w+w/2;stroke(x,0,x,PH,GRID,[6,5]);g.fillStyle=MUTE;g.fillText(stamp(v[i].t),Math.max(0,x-16),H-4)}

  const label=(x,p,text)=>g.fillText(text,Math.min(x,PW-60),Y(p)-3);
  for(const[z,col,name]of[[m.obB,UP,'Bull OB'],[m.obS,DN,'Bear OB'],[m.fB,'#3b82c4','Bull FVG'],[m.fS,'#a562c9','Bear FVG']]){
    if(!z)continue;g.fillStyle=col;g.globalAlpha=0.18;g.fillRect(X(z.t),Y(z.top),PW-X(z.t),Y(z.bot)-Y(z.top));g.globalAlpha=1;g.fillText(name,PW-58,Y(z.top)+11)}
  v.forEach((k,i)=>{const x=i*w+w/2,col=k.close>=k.open?UP:DN;stroke(x,Y(k.high),x,Y(k.low),col);
    g.fillStyle=col;g.fillRect(x-w*0.35,Y(Math.max(k.open,k.close)),w*0.7,Math.max(1,Math.abs(Y(k.open)-Y(k.close))))});
  for(const e of m.ev){if(e.to<v[0].t)continue;const col=e.d>0?UP:DN;
    if(e.from){stroke(X(e.from),Y(e.p),X(e.to),Y(e.p),col);g.fillStyle=col;label(X(e.to)+2,e.p,e.name)}
    else{g.fillStyle='#d98a00';g.fillText('sweep',X(e.to)-14,Y(e.p)+(e.d>0?-3:12))}}
  if(m.hi>m.lo){const mid=(m.hi+m.lo)/2;stroke(0,Y(mid),PW,Y(mid),MUTE,[2,4]);g.fillStyle=MUTE;label(2,mid,'50%')}

  // coloured price tags on the scale
  const tag=(y,col,lines)=>{const h=lines.length*15+4;y=Math.min(Math.max(y-9,0),PH-h);g.fillStyle=col;g.fillRect(PW,y,AXIS,h);g.fillStyle='#fff';lines.forEach((t,i)=>g.fillText(t,PW+6,y+14+i*15))};
  const level=(p,col,name)=>{stroke(0,Y(p),PW,Y(p),col);g.fillStyle=col;label(2,p,name);tag(Y(p),col,[p.toFixed(2)])};
  if(trade){level(trade.entry,'#3b82c4','Entry');level(trade.sl,DN,'SL');level(trade.tp,'#16a34a','TP')}
  const last=v[v.length-1],col=last.close>=last.open?UP:DN,left=Math.max(0,last.t+gran-epoch),two=n=>String(n).padStart(2,'0');
  const clock=left>=3600?`${Math.floor(left/3600)}:${two(Math.floor(left/60)%60)}:${two(left%60)}`:`${two(Math.floor(left/60))}:${two(left%60)}`;
  stroke(0,Y(last.close),PW,Y(last.close),col);
  tag(Y(last.close),col,[last.close.toFixed(2),clock]);

  // crosshair
  if(cross){
    const x=Math.min(Math.max(cross.x,0),PW),y=Math.min(Math.max(cross.y,0),PH);
    stroke(x,0,x,PH,MUTE,[4,3]);stroke(0,y,PW,y,MUTE,[4,3]);
    tag(y,'#334155',[price(y).toFixed(2)]);
    const i=Math.floor(x/w),k=v[i];
    if(k){const tx=Math.min(Math.max(x-40,0),PW-80);g.fillStyle='#334155';g.fillRect(tx,PH,80,FOOT);g.fillStyle='#fff';g.fillText(stamp(k.t),tx+6,H-4);
      g.fillStyle=INK;g.fillText(`O ${k.open.toFixed(2)}  H ${k.high.toFixed(2)}  L ${k.low.toFixed(2)}  C ${k.close.toFixed(2)}`,4,12)}
  }
}

function findSignal(done,m,big,price,gran,used,useBias){
  const x=done[done.length-1],d=m.trend;
  if(!d||(useBias&&(!big||big.trend!==d))||d*(x.close-x.open)<=0||d*(x.close-(m.hi+m.lo)/2)>0)return null;
  const wick=d>0?x.low:x.high;
  for(const z of d>0?[m.obB,m.fB]:[m.obS,m.fS]){
    if(!z||z.t>=x.t-gran||z.t===used)continue;
    const edge=d>0?z.top:z.bot,other=d>0?z.bot:z.top;
    if(d*(wick-edge)>0||d*(x.close-other)<=0)continue;
    const sl=(d>0?Math.min(wick,other):Math.max(wick,other))-d*atr(done)*0.3,risk=d*(price-sl);
    return risk>0?{d,entry:price,sl,tp:price+d*risk*1.5,zone:z.t}:null;
  }
  return null;
}

const h=React.createElement;
const FRAMES=[[60,'M1'],[300,'M5'],[900,'M15'],[1800,'M30'],[3600,'H1'],[14400,'H4']];
// higher timeframe used for each chart timeframe
const HIGHER={60:900,300:3600,900:3600,1800:14400,3600:14400,14400:86400};
const NAMES={900:'M15',3600:'H1',14400:'H4',86400:'D1'};
const SERVERS=['wss://api.derivws.com/trading/v1/options/ws/public','wss://ws.derivws.com/websockets/v3?app_id=1089'];
let server=0; // switches to the backup when one fails
export default function DerivChart(){
  const sym='1HZ100V';
  const [gran,setGran]=useState(300),[show,setShow]=useState(60);
  const [swing,setSwing]=useState(2); // candles each side of a swing point
  const [useBias,setBias]=useState(false),bias=useRef(false);bias.current=useBias;
  const [view,setView]=useState({status:'Connecting to Deriv…'}),[sound,setSound]=useState(false);
  const canvas=useRef(null),audio=useRef(null),data=useRef({bars:[]}),zoom=useRef(60);
  zoom.current=show;
  const cross=useRef(null);
  const [crossOn,setCrossOn]=useState(true);
  const point=e=>{
    if(!crossOn)return;
    const box=e.currentTarget.getBoundingClientRect();
    cross.current={x:e.clientX-box.left,y:e.clientY-box.top};
    data.current.paint&&data.current.paint();
  };
  const clear=()=>{cross.current=null;data.current.paint&&data.current.paint()};
  const beep=()=>{
    navigator.vibrate&&navigator.vibrate([300,100,300]);
    const a=audio.current;if(!a)return;const o=a.createOscillator();o.connect(a.destination);o.start();o.stop(a.currentTime+0.6);
  };

  useEffect(()=>{
    const bigGran=HIGHER[gran];
    let ws,dead=false,retry;
    const s=data.current={bars:[],m:null,big:null,trade:null,used:0,lastDone:0,price:0,tickAt:0,epoch:0,dp:2,msg:'',opened:0};
    const send=o=>ws&&ws.readyState===1&&ws.send(JSON.stringify(o));
    const history=(g,id)=>send({ticks_history:sym,style:'candles',end:'latest',count:301,granularity:g,req_id:id});
    const paint=()=>{if(canvas.current)draw(canvas.current,s.bars,s.m,s.trade,zoom.current,gran,s.epoch,cross.current)};
    s.paint=paint;
    const publish=status=>setView({status,price:s.price?s.price.toFixed(s.dp):'',epoch:s.epoch,trade:s.trade,msg:s.msg,dp:s.dp,
      bias:s.big&&s.big.trend,trend:s.m&&s.m.trend,mid:s.m&&(s.m.hi+s.m.lo)/2,now:s.price,
      left:s.bars.length?Math.max(0,s.bars[s.bars.length-1].t+gran-s.epoch):0});

    function onCandles(a){
      const c=a.candles.map(k=>({t:+k.epoch,open:+k.open,high:+k.high,low:+k.low,close:+k.close}));
      if(c.length<50)return;
      if(a.req_id===2){s.big=analyse(c.slice(0,-1),swing);return}
      s.bars=c;const done=c.slice(0,-1),t=done[done.length-1].t;
      s.m=analyse(done,swing);
      // signal only when a new candle has just closed
      if(s.lastDone&&t!==s.lastDone&&!s.trade&&s.price){
        const sg=findSignal(done,s.m,s.big,s.price,gran,s.used,bias.current);
        if(sg){s.trade=sg;s.used=sg.zone;s.msg='';beep()}
      }
      s.lastDone=t;paint();
    }
    function onTick(k){
      s.price=+k.quote;s.epoch=+k.epoch;s.tickAt=Date.now();
      if(k.pip_size!=null){const p=+k.pip_size;s.dp=p>=1?p:Math.round(-Math.log10(p))}
      const last=s.bars[s.bars.length-1];
      if(last){
        const open=s.epoch-s.epoch%gran;
        if(open===last.t){last.close=s.price;last.high=Math.max(last.high,s.price);last.low=Math.min(last.low,s.price)}
        else if(open>last.t){history(bigGran,2);history(gran,1)} // candle closed: fetch Deriv's official candles
      }
      const tr=s.trade;
      if(tr){
        if(tr.d*(s.price-tr.sl)<=0){s.msg='Stop loss hit.';s.trade=null;beep()}
        else if(tr.d*(s.price-tr.tp)>=0){s.msg='Take profit hit.';s.trade=null;beep()}
      }
      paint();publish('Live from Deriv');
    }
    function connect(){
      ws=new WebSocket(SERVERS[server]);s.opened=Date.now();s.tickAt=0;
      ws.onopen=()=>{history(bigGran,2);history(gran,1);send({ticks:sym,subscribe:1,req_id:3})};
      ws.onmessage=e=>{
        const a=JSON.parse(e.data);
        if(a.error){publish('Deriv error: '+a.error.message);if(!s.bars.length)ws.close();return}
        if(a.candles)onCandles(a);else if(a.tick)onTick(a.tick);
      };
      ws.onclose=()=>{if(dead)return;
        if(!s.tickAt)server=(server+1)%SERVERS.length;
        publish(`Disconnected. Trying ${server?'backup':'main'} Deriv server…`);retry=setTimeout(connect,3000)};
    }
    publish('Connecting to Deriv…');connect();
    const watch=setInterval(()=>{
      if(Date.now()-(s.tickAt||s.opened)>10000&&ws.readyState<2){publish('No live prices. Do not trade from this screen.');ws.close()}
    },3000);
    return()=>{dead=true;clearTimeout(retry);clearInterval(watch);ws.close()};
  },[gran,swing]);

  useEffect(()=>{data.current.paint&&data.current.paint()},[show]);

  const word=v=>v>0?'up':v<0?'down':'unclear',t=view.trade,live=view.status==='Live from Deriv';
  const btn='rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm';
  const card='rounded-xl bg-white dark:bg-slate-900 p-3 shadow-sm';
  const stat=(name,value)=>h('div',{className:card},h('div',{className:'text-xs text-slate-500'},name),h('div',{className:'font-semibold'},value));
  return h('div',{className:'min-h-screen max-w-3xl mx-auto p-3 bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100'},
    h('div',{className:'flex flex-wrap items-end justify-between gap-2'},
      h('div',null,h('div',{className:'text-sm text-slate-500'},'Volatility 100 (1s)'),
        h('div',{className:'text-3xl font-bold tabular-nums'},view.price||'…')),
      h('div',{className:'flex flex-wrap gap-2'},
        h('select',{className:btn,value:gran,'aria-label':'Timeframe',onChange:e=>setGran(+e.target.value)},
          FRAMES.map(([v,n])=>h('option',{key:v,value:v},n))),
        h('select',{className:btn,value:swing,'aria-label':'SMC detail',onChange:e=>setSwing(+e.target.value)},
          [[3,'Detail: low'],[2,'Detail: medium'],[1,'Detail: high']].map(([v,n])=>h('option',{key:v,value:v},n))),
        h('button',{className:btn,onClick:()=>{setCrossOn(!crossOn);clear()}},crossOn?'Crosshair on':'Crosshair off'),
        h('button',{className:btn,onClick:()=>setShow(show===60?120:show===120?40:60)},'Zoom'),
        h('button',{className:btn,onClick:()=>{audio.current=sound?null:new AudioContext();setSound(!sound);beep()}},sound?'Sound on':'Sound off'))),
    h('div',{className:'my-2 text-sm '+(live?'text-green-600':'text-red-600')},view.status,
      live?` · ${new Date(view.epoch*1000).toISOString().slice(11,19)} GMT · candle closes in ${Math.floor(view.left/60)}m ${view.left%60}s`:''),
    h('div',{className:card},h('canvas',{ref:canvas,className:'block w-full h-[65vh] select-none cursor-crosshair',style:{touchAction:crossOn?'none':'auto'},
      onPointerDown:point,onPointerMove:point,onPointerLeave:e=>{if(e.pointerType==='mouse')clear()}})),
    h('div',{className:card+' my-3 text-lg font-bold '+(t?(t.d>0?'text-green-600':'text-red-600'):'')},
      t?`${t.d>0?'BUY':'SELL'}: entry ${t.entry.toFixed(view.dp)}, SL ${t.sl.toFixed(view.dp)}, TP ${t.tp.toFixed(view.dp)}${live?'':' (not updating)'}`:view.msg||'No signal. Wait.'),
    h('div',{className:'grid grid-cols-3 gap-2'},
      stat('This chart',word(view.trend)),
      stat(NAMES[HIGHER[gran]]+' trend',word(view.bias)),
      stat('Price zone',view.mid?(view.now<view.mid?'discount':'premium'):'…')),
    h('label',{className:'mt-3 flex items-center gap-2 text-sm'},
      h('input',{type:'checkbox',checked:useBias,onChange:e=>setBias(e.target.checked)}),
      'Only trade with the higher timeframe trend'),
    h('p',{className:'mt-2 text-xs text-slate-500'},'Signals only. Confirm price in MT5 before trading.'));
}
