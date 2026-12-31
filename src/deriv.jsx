// deriv.jsx: live Volatility 100 (1s) SMC chart. Signals only.
// Needs React 18 and Tailwind CSS. Put about.jsx next to this file.
import React, { useState, useEffect, useRef } from 'react';
import About from './about.jsx';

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

function draw(cv,bars,m,trade,cam,gran,epoch,cross){
  if(!bars.length||!m)return;
  const r=window.devicePixelRatio||1,W=cv.clientWidth,H=cv.clientHeight;cv.width=W*r;cv.height=H*r;
  const g=cv.getContext('2d');g.scale(r,r);g.font='11px system-ui';
  const UP='#26a69a',DN='#ef4444',INK='#e2e8f0',MUTE='#94a3b8',GRID='rgba(148,163,184,0.18)';
  // cam.off > 0 leaves space before the numbers, cam.off < 0 looks back in history
  const show=Math.round(cam.show),off=Math.round(cam.off),end=bars.length+Math.min(0,off);
  const v=bars.slice(Math.max(0,end-(show-Math.max(0,off))),end);if(!v.length)return;
  let hi=Math.max(...v.map(k=>k.high)),lo=Math.min(...v.map(k=>k.low));
  if(trade){hi=Math.max(hi,trade.sl,trade.tp);lo=Math.min(lo,trade.sl,trade.tp)}
  const pad=(hi-lo)*0.06||1;hi+=pad;lo-=pad;
  const AXIS=Math.ceil(g.measureText(hi.toFixed(2)).width)+10,PW=W-AXIS,PH=H-18,w=PW/show;
  const Y=p=>(hi-p)/(hi-lo)*PH,price=y=>hi-y/PH*(hi-lo),X=t=>Math.max(0,((t-v[0].t)/gran+0.5)*w);
  const stroke=(x1,y1,x2,y2,col,dash)=>{g.strokeStyle=col;g.setLineDash(dash||[]);g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.setLineDash([])};
  const stamp=t=>{const d=new Date(t*1000).toISOString();return gran>=3600?`${d.slice(8,10)}/${d.slice(5,7)} ${d.slice(11,16)}`:d.slice(11,16)};
  for(let y=14;y<PH-6;y+=34){stroke(0,y,PW,y,GRID,[6,5]);g.fillStyle=INK;g.fillText(price(y).toFixed(2),PW+5,y+4)}
  const every=Math.max(1,Math.ceil(70/w));
  for(let i=0;i<v.length;i+=every){g.fillStyle=MUTE;g.fillText(stamp(v[i].t),Math.max(0,i*w-12),H-4)}

  g.save();g.beginPath();g.rect(0,0,PW,PH);g.clip();
  for(const[z,col,name]of[[m.obB,UP,'Bull OB'],[m.obS,DN,'Bear OB'],[m.fB,'#3b82c4','Bull FVG'],[m.fS,'#a562c9','Bear FVG']]){
    if(!z||X(z.t)>=PW)continue;g.fillStyle=col;g.globalAlpha=0.2;g.fillRect(X(z.t),Y(z.top),PW-X(z.t),Y(z.bot)-Y(z.top));g.globalAlpha=1;g.fillText(name,PW-52,Y(z.top)+11)}
  v.forEach((k,i)=>{const x=i*w+w/2,col=k.close>=k.open?UP:DN;stroke(x,Y(k.high),x,Y(k.low),col);
    g.fillStyle=col;g.fillRect(x-w*0.35,Y(Math.max(k.open,k.close)),Math.max(1,w*0.7),Math.max(1,Math.abs(Y(k.open)-Y(k.close))))});
  for(const e of m.ev){if(e.to<v[0].t)continue;const col=e.d>0?UP:DN;
    if(e.from){stroke(X(e.from),Y(e.p),X(e.to),Y(e.p),col);g.fillStyle=col;g.fillText(e.name,X(e.to)+2,Y(e.p)-3)}
    else{g.fillStyle='#f59e0b';g.fillText('sweep',X(e.to)-14,Y(e.p)+(e.d>0?-3:12))}}
  if(m.hi>m.lo){const p=(m.hi+m.lo)/2;stroke(0,Y(p),PW,Y(p),MUTE,[2,4]);g.fillStyle=MUTE;g.fillText('50%',2,Y(p)-3)}
  g.restore();

  const tag=(y,col,lines)=>{const h=lines.length*14+4;y=Math.min(Math.max(y-9,0),PH-h);g.fillStyle=col;g.fillRect(PW,y,AXIS,h);g.fillStyle='#fff';lines.forEach((t,i)=>g.fillText(t,PW+5,y+13+i*14))};
  if(trade)for(const[p,col,name]of[[trade.entry,'#3b82f6','Entry'],[trade.sl,DN,'SL'],[trade.tp,'#16a34a','TP']]){
    stroke(0,Y(p),PW,Y(p),col);g.fillStyle=col;g.fillText(name,2,Y(p)-3);tag(Y(p),col,[p.toFixed(2)])}
  const last=bars[bars.length-1],col=last.close>=last.open?UP:DN,left=Math.max(0,last.t+gran-epoch),two=n=>String(n).padStart(2,'0');
  const clock=left>=3600?`${Math.floor(left/3600)}:${two(Math.floor(left/60)%60)}:${two(left%60)}`:`${two(Math.floor(left/60))}:${two(left%60)}`;
  stroke(0,Y(last.close),PW,Y(last.close),col);tag(Y(last.close),col,[last.close.toFixed(2),clock]);
  if(cross){
    const x=Math.min(Math.max(cross.x,0),PW),y=Math.min(Math.max(cross.y,0),PH),k=v[Math.floor(x/w)];
    stroke(x,0,x,PH,MUTE,[4,3]);stroke(0,y,PW,y,MUTE,[4,3]);tag(y,'#475569',[price(y).toFixed(2)]);
    if(k){g.fillStyle=INK;g.fillText(`${stamp(k.t)}  O ${k.open.toFixed(2)}  H ${k.high.toFixed(2)}  L ${k.low.toFixed(2)}  C ${k.close.toFixed(2)}`,4,11)}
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
// same as the PC bot: SMC is read from M5 candles, trend from H1
const SMC_TF=300, BIG_TF=3600;
const SERVERS=['wss://api.derivws.com/trading/v1/options/ws/public','wss://ws.derivws.com/websockets/v3?app_id=1089'];
let server=0; // switches to the backup when one fails
const glass='bg-white/10 backdrop-blur-xl border border-white/20 ring-1 ring-inset ring-white/10 shadow-lg shadow-black/30 rounded-2xl';
const icon=(...d)=>h('svg',{viewBox:'0 0 24 24',width:22,height:22,fill:'none',stroke:'currentColor',strokeWidth:2,strokeLinecap:'round'},d.map(p=>h('path',{key:p,d:p})));
const savedFrame=()=>{try{const v=+localStorage.getItem('tf');return FRAMES.some(f=>f[0]===v)?v:300}catch{return 300}};

export default function DerivChart(){
  const sym='1HZ100V';
  const [gran,setGran]=useState(savedFrame),[menu,setMenu]=useState(null),[about,setAbout]=useState(false);
  const [useBias,setBias]=useState(false),bias=useRef(false);bias.current=useBias;
  const [view,setView]=useState({status:'Connecting to Deriv…'}),[sound,setSound]=useState(false),[crossOn,setCrossOn]=useState(false);
  const canvas=useRef(null),audio=useRef(null),data=useRef({bars:[]});
  const cam=useRef({show:60,off:10}),cross=useRef(null),fingers=useRef(new Map()),start=useRef(null);
  const repaint=()=>data.current.paint&&data.current.paint();
  const beep=()=>{
    navigator.vibrate&&navigator.vibrate([300,100,300]);
    const a=audio.current;if(!a)return;const o=a.createOscillator();o.connect(a.destination);o.start();o.stop(a.currentTime+0.6);
  };
  const pick=v=>{setGran(v);setMenu(null);try{localStorage.setItem('tf',String(v))}catch{}};

  // one finger: move candles (or crosshair). two fingers: bigger or smaller
  const at=e=>{const b=e.currentTarget.getBoundingClientRect();return{x:e.clientX-b.left,y:e.clientY-b.top}};
  const remember=()=>{const p=[...fingers.current.values()];
    start.current={x:p[0]&&p[0].x,dist:p[1]?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0,...cam.current}};
  const down=e=>{
    setMenu(null);e.currentTarget.setPointerCapture&&e.currentTarget.setPointerCapture(e.pointerId);
    fingers.current.set(e.pointerId,at(e));remember();
    if(crossOn){cross.current=at(e);repaint()}
  };
  const move=e=>{
    if(!fingers.current.has(e.pointerId))return;
    fingers.current.set(e.pointerId,at(e));
    const p=[...fingers.current.values()],from=start.current,c=cam.current;
    if(p.length>1){
      const dist=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
      c.show=Math.min(200,Math.max(20,from.show*from.dist/(dist||1)));
    }else if(crossOn)cross.current=p[0];
    else c.off=from.off-(p[0].x-from.x)/(e.currentTarget.clientWidth/c.show);
    c.off=Math.min(c.show*0.7,Math.max(Math.min(0,c.show-data.current.bars.length),c.off));
    repaint();
  };
  const up=e=>{fingers.current.delete(e.pointerId);if(fingers.current.size)remember()};

  useEffect(()=>{
        let ws,dead=false,retry;
    const s=data.current={bars:[],m:null,big:null,trade:null,used:0,lastDone:0,price:0,tickAt:0,epoch:0,dp:2,msg:'',opened:0};
    const send=o=>ws&&ws.readyState===1&&ws.send(JSON.stringify(o));
    const history=(g,id)=>send({ticks_history:sym,style:'candles',end:'latest',count:301,granularity:g,req_id:id});
    const paint=()=>{if(canvas.current)draw(canvas.current,s.bars,s.m,s.trade,cam.current,gran,s.epoch,cross.current)};
    s.paint=paint;
    const publish=status=>setView({status,price:s.price?s.price.toFixed(s.dp):'',epoch:s.epoch,trade:s.trade,msg:s.msg,dp:s.dp,
      bias:s.big&&s.big.trend,trend:s.m&&s.m.trend,mid:s.m&&(s.m.hi+s.m.lo)/2,now:s.price,
      left:s.bars.length?Math.max(0,s.bars[s.bars.length-1].t+gran-s.epoch):0});

    function onCandles(a){
      const c=a.candles.map(k=>({t:+k.epoch,open:+k.open,high:+k.high,low:+k.low,close:+k.close}));
      if(c.length<50)return;
      if(a.req_id===2){s.big=analyse(c.slice(0,-1));return}
      if(a.req_id===1){s.bars=c;paint();return} // candles on screen
      s.smcOpen=c[c.length-1].t;
      const done=c.slice(0,-1),t=done[done.length-1].t;
      s.m=analyse(done);
      // signal only when a new candle has just closed
      if(s.lastDone&&t!==s.lastDone&&!s.trade&&s.price){
        const sg=findSignal(done,s.m,s.big,s.price,SMC_TF,s.used,bias.current);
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
        else if(open>last.t){history(gran,1)} // candle closed: fetch Deriv's official candles
      }
      if(s.smcOpen&&s.epoch-s.epoch%SMC_TF>s.smcOpen){history(BIG_TF,2);history(SMC_TF,4)} // M5 candle closed
      const tr=s.trade;
      if(tr){
        if(tr.d*(s.price-tr.sl)<=0){s.msg='Stop loss hit.';s.trade=null;beep()}
        else if(tr.d*(s.price-tr.tp)>=0){s.msg='Take profit hit.';s.trade=null;beep()}
      }
      paint();publish('Live from Deriv');
    }
    function connect(){
      ws=new WebSocket(SERVERS[server]);s.opened=Date.now();s.tickAt=0;
      ws.onopen=()=>{history(BIG_TF,2);history(SMC_TF,4);history(gran,1);send({ticks:sym,subscribe:1,req_id:3})};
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
  },[gran]);
  useEffect(()=>{
    if(typeof ResizeObserver==='undefined')return;
    const o=new ResizeObserver(repaint);o.observe(canvas.current);return()=>o.disconnect();
  },[]);

  const word=v=>v>0?'up':v<0?'down':'unclear',t=view.trade,live=view.status==='Live from Deriv';
  const signal=t?`${t.d>0?'BUY':'SELL'}: entry ${t.entry.toFixed(view.dp)}, SL ${t.sl.toFixed(view.dp)}, TP ${t.tp.toFixed(view.dp)}${live?'':' (not updating)'}`:view.msg||'No signal. Wait.';
  const tone=t?(t.d>0?'text-green-400':'text-red-400'):'';
  const stat=(name,value)=>h('div',{className:glass+' p-2'},h('div',{className:'text-[11px] text-slate-300'},name),h('div',{className:'font-semibold'},value));
  const button=(label,onClick,child,extra='')=>h('button',{'aria-label':label,onClick,className:glass+' h-11 min-w-11 px-3 flex items-center justify-center font-semibold '+extra},child);

  return h('div',{className:'fixed inset-0 flex flex-col gap-2 p-2 overflow-hidden select-none text-white bg-gradient-to-br from-slate-950 via-indigo-950 to-teal-950',style:{touchAction:'none',overscrollBehavior:'none'}},
    h('div',{className:glass+' flex items-center justify-between px-3 py-2'},
      h('div',null,h('div',{className:'text-sm text-slate-300'},'Volatility 100 (1s)'),
        h('div',{className:'text-2xl font-bold tabular-nums leading-tight'},view.price||'…'),
        h('div',{className:'text-[11px] '+(live?'text-green-400':'text-red-400')},view.status)),
      button('Settings',()=>setMenu(menu==='settings'?null:'settings'),
        icon('M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z','M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2'))),
    h('div',{className:'relative flex-1 min-h-0 '+glass},
      h('canvas',{ref:canvas,className:'absolute inset-0 w-full h-full',style:{touchAction:'none'},onPointerDown:down,onPointerMove:move,onPointerUp:up,onPointerCancel:up}),
      t||view.msg?h('div',{className:glass+' absolute left-2 right-2 top-4 p-2 text-sm font-bold pointer-events-none '+tone},signal):null),
    menu==='tf'?h('div',{className:glass+' absolute left-2 right-2 bottom-20 z-10 flex justify-between p-1 bg-slate-900/70'},
      FRAMES.map(([v,n])=>h('button',{key:v,onClick:()=>pick(v),className:'px-3 py-2 rounded-xl font-semibold '+(v===gran?'bg-green-500 text-white':'')},n))):null,
    menu==='settings'?h('div',{className:glass+' absolute right-2 left-2 top-24 z-10 p-3 flex flex-col gap-2 bg-slate-900/80'},
      h('button',{className:glass+' p-3 text-left',onClick:()=>{audio.current=sound?null:new AudioContext();setSound(!sound);beep()}},sound?'Sound on':'Sound off'),
      h('div',{className:glass+' p-3 font-bold '+tone},signal),
      h('label',{className:glass+' p-3 flex items-center gap-2 text-sm'},
        h('input',{type:'checkbox',checked:useBias,onChange:e=>setBias(e.target.checked)}),'Only trade with the higher timeframe trend'),
      h('div',{className:'grid grid-cols-3 gap-2'},
        stat('M5 structure',word(view.trend)),stat('H1 trend',word(view.bias)),
        stat('Price zone',view.mid?(view.now<view.mid?'discount':'premium'):'…')),
      h('button',{className:glass+' p-3 text-left',onClick:()=>{setMenu(null);setAbout(true)}},'About'),
      h('p',{className:'text-xs text-slate-300'},'Signals only. Confirm price in MT5 before trading.')):null,
    h('div',{className:glass+' flex items-center gap-2 p-2'},
      button('Timeframe',()=>setMenu(menu==='tf'?null:'tf'),FRAMES.find(f=>f[0]===gran)[1],'text-green-400'),
      button('Crosshair',()=>{setCrossOn(!crossOn);cross.current=null;repaint()},icon('M12 3v18M3 12h18'),crossOn?'!bg-green-500':''),
      h('div',{className:'flex-1'}),
      button('Zoom',()=>{const c=cam.current;c.show=c.show<=40?60:c.show<=60?120:40;c.off=10;repaint()},'Zoom')),
    about?h(About,{onBack:()=>setAbout(false)}):null);
}
