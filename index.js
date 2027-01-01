// 楼签 · independent implementation inspired by qianzhuowo/ST-Chat-Jumper
// https://github.com/qianzhuowo/ST-Chat-Jumper · GPL-3.0
(function start(){
let w=window;

const d=w.document;
if(!d.body){d.addEventListener('DOMContentLoaded',start,{once:true});return}
const ctx=()=>{try{return w.SillyTavern?.getContext?.()||{}}catch{return {}}},chat=()=>{const data=ctx().chat;return Array.isArray(data)?data:[]},box=()=>d.querySelector('#chat'),id='louqian-st-helper';
const previous=d.getElementById(id);
try{previous?.dispose?.()}catch{}previous?.remove();
const host=d.createElement('div');host.id=id;d.body.append(host);
try{if(typeof host.showPopover==='function'&&w.CSS?.supports?.('selector(:popover-open)'))host.setAttribute('popover','manual')}catch{}
function raiseHost(top=false){
 for(const [k,v] of [['position','fixed'],['inset','0'],['top','0'],['right','0'],['bottom','0'],['left','0'],['width','100%'],['height','100%'],['max-width','none'],['max-height','none'],['margin','0'],['padding','0'],['border','0'],['background','transparent'],['display','block'],['opacity','1'],['visibility','visible'],['pointer-events','none'],['z-index','2147483647'],['transform','none'],['overflow','visible'],['isolation','isolate']])host.style.setProperty(k,v,'important');
 if(d.body&&!host.isConnected)d.body.append(host);
 try{if(host.hasAttribute('popover')&&typeof host.showPopover==='function'){if(top&&host.matches(':popover-open'))host.hidePopover();if(!host.matches(':popover-open'))host.showPopover()}}catch{host.removeAttribute('popover')}
}
raiseHost(true);
for(const [k,v] of Object.entries({position:'fixed',inset:'0',display:'block','pointer-events':'none','z-index':'2147483647','--bg':'#fffaf3','--ink':'#372f2a','--ac':'#80512e','--muted':'#62594f','--font':'system-ui,sans-serif'}))host.style.setProperty(k,v,k.startsWith('--')?'':'important');
const root=host.attachShadow({mode:'open'}),$=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
const read=(k,f)=>{try{return JSON.parse(w.localStorage.getItem(id+k))??f}catch{return f}},
save=(k,v)=>{try{w.localStorage.setItem(id+k,JSON.stringify(v))}catch{toast('未能保存，请检查浏览器存储')}};
const defaults=()=>['mark','edit','num','delete','last','settings'],tools=['first','up','down','last','head','end','prev','next','mark','edit','star','back','fold','rotate','delete','one','two','three','list','num','settings'];
const seed=read('prefs',{side:false});const PAGE_SIZE=50;
const cfg=seed&&typeof seed==='object'&&!Array.isArray(seed)?seed:{};
const clamp=(v,a,b,f)=>Number.isFinite(v)?Math.max(a,Math.min(v,b)):f;
delete cfg.count;delete cfg.page;delete cfg.ring;
cfg.size=clamp(cfg.size,26,54,34);cfg.height=clamp(cfg.height,48,96,78);
const defaultTags=['bbi_image','count','bbs_end','bbs_start'];
if(!Array.isArray(cfg.excluded))cfg.excluded=[...defaultTags];
cfg.excluded=cfg.excluded.filter(k=>typeof k==='string');
if(!cfg.tags171){
 cfg.excluded=[...new Set([...cfg.excluded,...defaultTags.slice(1)])];
 cfg.tags171=true;
}

cfg.opacity=clamp(cfg.opacity,10,100,58);
{
 const old=cfg.bars?.[0],keys=Array.isArray(old?.keys)?[...new Set(old.keys.filter(k=>tools.includes(k)))]:[];
 const useDefault=!keys.length||(!cfg.layout17&&['mark,num,edit,delete,last,settings','up,num,down,mark,list'].includes(keys.join(',')));
 cfg.bars=[{keys:useDefault?defaults():keys,vert:old?.vert!==false,fold:old?.fold===true,x:clamp(old?.x,0,1,undefined),y:clamp(old?.y,0,1,undefined)}];
 cfg.layout17=true;cfg.floating??=true;
}
let bars=cfg.bars,tab='',timer,active=0,history=[],marks={},key='',focusRow=0,origin=null,selection=null,drag=null,busy=0,page=0,query='',peek=-1,stamp='',pending=0;
const icons={
up:'M5 15l7-7 7 7',down:'M5 9l7 7 7-7',first:'M5 13l7-6 7 6M5 20l7-6 7 6',last:'M5 4l7 6 7-6M5 11l7 6 7-6M5 21h14',
list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
head:'M4 4h16M12 20V8m-5 5 5-5 5 5',end:'M4 20h16M12 4v12m-5-5 5 5 5-5',
star:'M6 3h12v18l-6-4-6 4z',mark:'M6 3h12v18l-6-4-6 4zM9 9h6m-3-3v6',
edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',delete:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',back:'M9 4l-6 6 6 6M3 10h11a6 6 0 010 12',
settings:'M3 7h4m4 0h10M3 17h10m4 0h4M7 4v6h4V4zM13 14v6h4v-6z',
close:'M6 6l12 12M6 18 18 6',side:'M3 6h18v13H3zM10 6v13',rotate:'M4 10a8 8 0 0115-2l1 2m0-6v6h-6M20 14a8 8 0 01-15 2l-1-2m0 6v-6h6',
tick:'M4 12l5 5L20 6',plus:'M12 4v16M4 12h16',fold:'M5 12h14',expand:'M6 3h12v18l-6-4-6 4zM10 8h4M10 11h4',
grip:'M9 6h.1M15 6h.1M9 12h.1M15 12h.1M9 18h.1M15 18h.1',eye:'M2 12Q12-3 22 12 12 27 2 12zM15 12a3 3 0 11-6 0 3 3 0 116 0',
find:'M17 10a7 7 0 11-14 0 7 7 0 1114 0M15 15l6 6',go:'M4 12h16m-6-6 6 6-6 6'};
const label={type:'阅读排版',more:'更多操作',returnTab:'返回',up:'上一楼',down:'下一楼',first:'首楼',last:'最新',list:'楼层大纲',num:'跳转楼层',head:'本楼开头',end:'本楼末尾',mark:'点选楼层收藏',star:'收藏',edit:'编辑',delete:'点选楼层删除',prev:'上一版本',next:'下一版本',back:'返回原楼',settings:'设置',close:'关闭',side:'切换左右',rotate:'横竖切换',fold:'收起',expand:'展开',grip:'拖动位置，轻点收起',eye:'预览',one:'倒数一楼',two:'倒数二楼',three:'倒数三楼',go:'跳转'};
const svg=k=>icons[k]?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>':({one:1,two:2,three:3,num:active}[k]??'');
const btn=(k,t='',icon=k,cl='')=>'<button type="button" data-k="'+k+'" class="'+cl+'" aria-label="'+(label[k]||t)+'" title="'+(label[k]||t)+'">'+svg(icon)+t+'</button>';
const esc=v=>String(v??'').replace(/[&<>"']/g,a=>'&#'+a.charCodeAt()+';');
root.innerHTML='<style>:host{all:initial;position:fixed!important;inset:0!important;width:100%!important;height:100%!important;margin:0!important;padding:0!important;border:0!important;background:transparent!important;overflow:visible!important;z-index:2147483647!important;pointer-events:none!important;color:var(--ink);font:14px/1.5 var(--font);--soft:color-mix(in srgb,var(--ac) 10%,var(--bg));--line:color-mix(in srgb,var(--ink) 14%,var(--bg));--low:color-mix(in srgb,var(--ink) 5%,var(--bg));font-variant-numeric:tabular-nums} :host::backdrop{background:transparent!important;pointer-events:none!important} *{box-sizing:border-box;scrollbar-width:thin;scrollbar-color:var(--line) transparent;-webkit-tap-highlight-color:transparent} [hidden]{display:none!important} button,input,select{font:inherit;color:inherit;border:none;border-radius:11px;background:none;min-width:0} button,summary{cursor:pointer;touch-action:manipulation} button,header,form,nav,#meta,footer,.pair,.order,label,.bar,.row{display:flex;align-items:center} button{justify-content:center;min-width:40px;min-height:42px;gap:6px;padding:0 9px;flex-shrink:0} button:disabled,.off{opacity:.4;pointer-events:none} :focus-visible{outline:2px solid var(--ac);outline-offset:-2px} button:active,.chosen,.now,.lit{color:var(--ac);background:var(--soft)} [data-k=pin].lit svg{fill:currentColor} @media(hover:hover){button:hover{background:var(--low);color:var(--ac)}} svg{width:19px;height:19px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round} .bar,section,output{position:absolute;pointer-events:auto;background:var(--bg);border:1px solid var(--line);box-shadow:0 5px 28px #0002,0 1px 4px #0001;border-radius:19px} .bar{z-index:10} section{z-index:20}  #picker{z-index:40} #reader{z-index:50} output{z-index:60} .bar{padding:4px;overflow:auto;max-width:calc(100vw - 14px);max-height:calc(100% - 24px);scrollbar-width:none} .bar.v{flex-direction:column} .bar button{min-width:42px;min-height:44px;padding:4px} .bar [data-k=num]{font-weight:700;color:var(--ac);background:var(--soft)} .bar [data-k=grip]{cursor:grab;touch-action:none;color:var(--muted);min-width:30px;min-height:32px} [data-k=grip] svg{stroke-width:3} section{right:12px;top:50%;transform:translateY(-50%);width:min(390px,calc(100% - 24px));height:min(680px,calc(100% - 44px));display:flex;flex-direction:column;padding:12px 14px 10px;overflow:hidden} section.left{right:auto;left:12px} header{gap:3px;padding-left:6px;font-size:17px;margin-bottom:9px} header strong{margin-left:7px;flex:1} header>svg,#meta button,b{color:var(--ac)} nav{background:var(--low);padding:4px;border-radius:14px;gap:3px} nav button{flex:1;min-height:37px;color:var(--muted);padding:0} nav .chosen{background:var(--bg);box-shadow:0 1px 4px #0001;font-weight:bold} main{margin-top:13px;min-height:0;overflow:auto;overscroll-behavior:contain} main:has(#rows){display:flex;flex-direction:column;overflow:hidden;flex:1} form{background:var(--low);border-radius:13px;padding:2px 3px 2px 12px;gap:8px;flex:none;color:var(--muted)} form:focus-within{box-shadow:inset 0 0 0 1px var(--ac)} input{width:100%;font-size:16px;color:var(--ink);padding:6px} input::placeholder{font-size:14px;color:var(--muted)} form input:focus{outline:none} form button{background:var(--ac);color:var(--bg);min-height:38px} #meta,small,em,p{font-size:13px;color:var(--muted);font-style:normal} #meta{padding:3px 0 2px 6px} #meta span,.order span{flex:1} #meta svg{width:15px} #meta button{padding:0 6px} #rows{overflow:auto;flex:1;overscroll-behavior:contain} .row{flex-wrap:wrap;border-radius:13px;padding-right:3px;margin-bottom:3px} .row button:first-child{flex:1;justify-content:start;text-align:left;padding:10px 5px 10px 9px;gap:10px;align-items:baseline} .row span{min-width:0} em,strong{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} em{margin-top:3px} b{font-size:12px;min-width:28px} .row svg{width:17px} article,.note{width:100%;margin:2px 6px 8px;background:var(--low);padding:10px;border-radius:10px;max-height:175px;overflow:auto;overflow-wrap:anywhere;line-height:1.8} footer{justify-content:center;gap:4px;color:var(--muted)} footer:not(:empty){padding-top:5px;border-top:1px solid var(--line)} footer input{background:var(--low);width:54px;text-align:center;appearance:textfield} footer input::-webkit-inner-spin-button{display:none} .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px} .grid button{flex-direction:column;background:var(--low);padding:10px 1px;font-size:13px} .grid svg{color:var(--ac)} small{display:block;padding:12px 4px} label,.order,summary{padding:6px;gap:10px;justify-content:space-between;border-bottom:1px solid var(--line)} select,.pair button{background:var(--low);padding:9px} option{background:var(--bg)} .prefs nav,.pair{margin-top:10px;gap:6px} .pair button{flex:1} .chips{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px} .chips button{border:1px solid var(--line);font-size:13px;min-height:38px} summary{padding:14px 4px} p{text-align:center;margin-top:40px} output{left:50%;top:50%;transform:translate(-50%,-50%)}    output{top:80%;pointer-events:none;padding:10px 18px;max-width:90%;width:max-content} @media(max-width:520px){section,section.left{transform:none;top:auto;bottom:6px;left:6px;width:calc(100% - 12px);height:min(78%,655px);padding-bottom:max(8px,env(safe-area-inset-bottom))}} #bars:has(~ section:not([hidden])){visibility:hidden} .bar{transition:opacity .25s;border-radius:14px;padding:3px}  .bar button,.bar [data-k=grip]{min-width:var(--unit);min-height:var(--unit);font-size:clamp(12px,calc(var(--unit)*.37),18px);padding:2px;border-radius:9px} .bar svg{width:calc(var(--unit)*.54);height:calc(var(--unit)*.54)} .bar.mini{width:var(--unit);height:var(--unit);overflow:hidden;padding:0;border-radius:26%;color:var(--ac);justify-content:center} .mini button{touch-action:none;cursor:grab} #picker{position:absolute;top:12%;left:50%;transform:translateX(-50%);pointer-events:auto;background:var(--ink);color:var(--bg);border-radius:22px;white-space:nowrap;padding:0 20px;box-shadow:0 3px 14px #0002} section,section.left{height:min(var(--ph),840px)} .prefs label input{flex:1;min-width:40px;accent-color:var(--ac)} .prefs label b{min-width:44px;font-size:13px} .favorite{padding:0;margin:2px 0 9px;border:1px solid var(--line);overflow:hidden} .favorite button:first-child{align-items:center;padding:13px;justify-content:space-between} .favorite button span{flex:1} .favorite strong{font-size:16px} .reading>button{color:var(--ac);background:var(--soft)} .actions{display:flex;width:100%;padding:0 6px;justify-content:space-between;border-bottom:1px solid var(--line);align-items:center} .actions button,.actions button:first-child{font-size:13px;flex:0 0 auto;padding:0 7px;color:var(--muted)} .actions input{background:var(--low)} .favorite article{font-size:16px;max-height:none;margin:0;padding:4px 14px 16px;background:none;line-height:1.95;overflow:visible} .favorite article p{margin:.8em 0;white-space:pre-wrap} .favorite article :is(em,strong,b){display:inline;white-space:normal;color:inherit;font-size:inherit} .favorite article :is(blockquote,q,em,summary){color:var(--ac)} .favorite article em{font-style:italic} .favorite article q{quotes:"「" "」"} .favorite blockquote{border-left:3px solid var(--ac);margin:12px 0;padding:6px 12px;background:var(--soft);border-radius:0 10px 10px 0} .favorite article :is(img,table,pre){max-width:100%;height:auto;display:block;overflow:auto} .favorite article pre{white-space:pre-wrap;background:var(--low);padding:10px} @media(prefers-reduced-motion:reduce){.bar{transition:none}} .favorite article p{text-align:start;font:inherit;color:inherit} .favorite article blockquote p{color:var(--ac)} .favorite article :is(h1,h2,h3){font-size:1.12em;line-height:1.6} .favorite article{min-width:0} .prefs{padding:0 4px 12px} .swatch,.axis,.demo,.bottom,.prefs summary{display:flex;align-items:center} .swatch{gap:12px;min-height:78px;padding:10px 15px;background:var(--soft);border-radius:16px} .swatch span{color:var(--muted);font-size:13px;flex:1} .demo{justify-content:center;color:var(--ac);background:var(--bg);border:1px solid var(--line);width:var(--unit);height:var(--unit);border-radius:27%} .demo svg{width:55%;height:55%} .axis{border-radius:11px;padding:3px;background:var(--bg)} .axis button{font-size:13px;min-height:34px;border-radius:9px} .axis .chosen{background:var(--ac);color:var(--bg)} .prefs label,.prefs summary{min-height:51px;padding:5px 4px;font-weight:500} .prefs summary{justify-content:flex-start;gap:8px} .prefs summary small{margin-left:auto;font-weight:400;padding:0} .prefs summary svg{width:16px;color:var(--muted)} .prefs details[open] summary svg{transform:rotate(180deg)} .prefs select{font-size:14px;padding:5px 9px;border-radius:8px;min-height:36px} .rangebox{margin:9px 0 14px} .rangebox label{border:0;gap:14px} .rangebox input{padding:0;cursor:pointer;min-height:38px} .rangebox b{text-align:right;font-weight:500;color:var(--ac)} .subhead{font-size:12px;color:var(--muted);margin:6px 4px;letter-spacing:1px} .bottom{justify-content:center;margin-top:12px;color:var(--muted);font-size:13px} .bottom svg{width:15px}      .favorite article:has(iframe){padding:10px} #bars.idle .bar{opacity:var(--idle)!important} .bar{will-change:opacity;backface-visibility:hidden;box-shadow:0 1px 5px #0002;border-color:color-mix(in srgb,var(--ink) 30%,var(--bg))} .demo{opacity:var(--idle)} #reader{position:fixed;inset:0;background:var(--bg);color:var(--ink);pointer-events:auto;display:flex;flex-direction:column;overscroll-behavior:none;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)} #rhead,#turn,.rline,.ops,.fonts{display:flex;align-items:center;gap:5px} #rhead,#turn{padding:6px 12px;border-bottom:1px solid var(--line);width:100%;max-width:850px;margin:auto;justify-content:space-between;flex-shrink:0} #rhead span,#turn span{color:var(--muted);font-size:13px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center;flex:1} #rhead button,#turn button{color:var(--ac)} #rhead [data-k=type]{font:600 19px Georgia,serif;background:var(--soft);min-height:36px} #turn{border:0;border-top:1px solid var(--line)} #turn button:last-child{flex-direction:row-reverse} #paper{flex:1;overflow:auto;overscroll-behavior:contain;outline:none;min-height:0} #leaf{padding:32px var(--rd-margin) 65px;max-width:760px;margin:auto;overflow-wrap:anywhere} #leaf small{display:flex;align-items:center;gap:12px;color:var(--ac);font-size:13px;padding:0;letter-spacing:2px} #leaf small:after{content:"";height:1px;width:44px;background:currentColor;opacity:.55} #leaf h2{margin:8px 0 26px;font-size:clamp(23px,1.36em,34px);font-family:var(--rd-face);letter-spacing:.04em} #prose{font:var(--rd-size)/var(--rd-leading) var(--rd-face);letter-spacing:var(--rd-space)} #prose p{text-align:start;margin:0 0 var(--rd-gap);color:inherit;font:inherit;text-indent:var(--rd-indent);white-space:pre-wrap} #drawer{position:absolute;bottom:0;left:50%;transform:translateX(-50%);max-height:65%;overflow:auto;overscroll-behavior:contain;width:min(100%,620px);background:var(--bg);border-radius:22px 22px 0 0;border:1px solid var(--line);box-shadow:0 -8px 32px #0002;padding:10px 20px max(15px,env(safe-area-inset-bottom))} .rline strong{flex:1;font-size:16px} .rline button,.ops button{color:var(--ac)} .fonts{padding:4px;background:var(--low);border-radius:13px;margin:8px 0} .fonts button{flex:1;padding:2px;min-height:36px} .fonts .chosen{background:var(--bg);font-weight:600} #drawer label{height:45px;gap:16px;padding:0;justify-content:space-between;border:0} #drawer input{accent-color:var(--ac);flex:1;min-height:36px} #drawer input[type=checkbox]{flex:none;width:20px} #drawer b{text-align:right;width:52px;font-size:13px;font-weight:500} .ops{justify-content:space-around} .ops input{background:var(--low)} #drawer .filterEntry{width:100%;padding:0 3px;font-size:14px} .filterEntry span{margin-left:auto;color:var(--muted);font-size:13px} .filterEntry svg,#tagset svg{width:15px} #tagset{display:flex;flex-wrap:wrap;gap:7px;margin:6px 0 16px} #tagset button{font-size:14px;max-width:100%;overflow-wrap:anywhere;background:var(--soft);color:var(--ac);padding:0 12px} #tagName{background:var(--low);padding:10px 12px} #drawer [data-k=addTag]{background:var(--ac);color:var(--bg);padding:0 16px} .prefs .about{font-size:14px;line-height:1.8;white-space:pre-line;overflow-wrap:anywhere;padding:12px;color:var(--ink);background:var(--low);border-radius:12px}.prefs label.floatrow{border:0;padding:0 4px 10px;font-weight:600}.prefs .floatrow #floating{flex:none;appearance:none;display:block;width:46px;min-width:46px;height:26px;background:var(--line);border-radius:20px;padding:3px;margin:0;cursor:pointer}.floatrow #floating:before{content:"";display:block;border-radius:50%;width:20px;height:20px;background:var(--bg)}.prefs .floatrow #floating:checked{background:var(--ac)}.floatrow #floating:checked:before{transform:translateX(20px)}#bars[hidden]{display:none!important}#colors{padding-bottom:14px;border-bottom:1px solid var(--line);margin-bottom:7px} .tinthead,.modes,.tones,.tone span,.tinyline,.inkgrid>div{display:flex;align-items:center} .tinthead,.tinyline{justify-content:space-between} .tinthead button,.tinyline button,.tweak{color:var(--ac);font-size:13px;padding:0 6px} .modes{background:var(--low);border-radius:13px;gap:4px;padding:4px} .modes button,.tones button{flex:1;min-width:0;padding:0 3px;font-size:14px} .modes button{min-height:37px;color:var(--muted)} .modes .chosen{background:var(--bg);color:var(--ac);font-weight:bold;box-shadow:0 1px 3px #0001} .tones{gap:8px;margin-top:12px} .tones button{flex-direction:column;padding:12px 0 9px;border:1px solid var(--line);font-size:13px} .tones button[aria-pressed=true]{background:var(--soft);border-color:var(--ac);color:var(--ac);font-weight:bold} .tone span i{width:21px;height:21px;border:1px solid var(--bg);border-radius:50%} .tone span i+i{margin-left:-4px} .tweak{margin:6px auto -10px} .inkgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0 4px} .inkgrid>div{border:1px solid var(--line);padding:6px;border-radius:12px;gap:6px;font-size:13px} .inkgrid input[type=color]{width:40px;height:40px;padding:0;border:1px solid var(--line);cursor:pointer;flex:none} .inkgrid input::-webkit-color-swatch-wrapper{padding:0} .inkgrid input::-webkit-color-swatch{border:none;border-radius:10px} .inkgrid input[data-hex]{display:block;border-radius:4px;font:13px monospace;color:var(--muted);padding:2px 0} .tinyline{margin-bottom:-10px}  #colors .tones{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px} #colors .tone{flex-direction:row;justify-content:flex-start;padding:0 10px;min-height:46px;gap:10px;color:var(--type);background:var(--paper);border:1px solid color-mix(in srgb,var(--type) 15%,var(--paper));font-size:14px} #colors .tone[aria-pressed=true]{border-color:var(--tint);box-shadow:inset 0 0 0 1px var(--tint);color:var(--tint)} #colors .tone u{text-decoration:none;visibility:hidden;margin-left:auto;font:bold 15px sans-serif} #colors .tone[aria-pressed=true] u{visibility:visible} #colors .tone span i{width:19px;height:19px;border:1px solid var(--paper);box-shadow:0 0 0 .5px #0001} #colors .tone span i+i{margin-left:-6px} #colors .tweak{color:var(--ac);width:100%;background:var(--soft);margin:10px 0 0} #colors .tone:active{background:var(--wash)} @media(max-width:355px){#colors .tone{gap:6px;padding:0 7px}#colors .tone span i{width:16px;height:16px}}  #colors .tones{grid-template-columns:1fr;gap:5px} #colors .tone{justify-content:space-between;height:45px;border-radius:10px;gap:12px;flex-direction:row} #colors .tone span{order:1;margin-left:auto;gap:5px} #colors .tone span i{width:19px;height:19px;border:0;border-radius:5px;box-shadow:inset 0 0 0 1px #0001} #colors .tone:last-child span i{border-radius:50%} #colors .tone span i+i{margin:0} #colors .tone u{margin:0;order:2;width:14px} :host([data-paper]) input[type=range]{accent-color:var(--stroke)} :host([data-paper]) .prefs .floatrow #floating:checked{background:var(--knob)} :host([data-paper]) #leaf small:after{background:var(--rule);opacity:1} :host([data-paper]) #rhead,:host([data-paper]) #turn{border-color:color-mix(in srgb,var(--trim) 44%,var(--bg))} :host([data-paper]) .favorite{border-color:color-mix(in srgb,var(--trim) 53%,var(--bg))} :host([data-paper]) .favorite button:first-child{border-left:3px solid var(--rule)} :host([data-paper]) .bar [data-k=num]{box-shadow:inset 0 -2px var(--rule)} :host([data-paper]) #colors .tweak{border-left:3px solid var(--rule)} :host([data-paper]) .chosen{color:var(--ink)} :host([data-paper]) .axis .chosen{color:var(--bg)} @media(max-width:350px){#colors .tone span i{width:16px;height:16px}#colors .tone{gap:5px}} #paintBox{border-bottom:1px solid var(--line);margin:0}#paintBox summary{min-height:52px;cursor:pointer;padding:0 4px}#colorNow,.chips{display:flex;align-items:center;gap:8px}#colorNow{font-size:13px;color:var(--muted)}.chips{gap:0}.chips i{background:var(--ink);border:1px solid var(--bg);height:14px;width:14px;border-radius:50%}.chips i+i{margin-left:-3px;background:var(--ac)}.chips i:last-child{background:var(--soft);box-shadow:inset 0 0 0 1px var(--line)}#paintBox #colors{padding:0 0 4px;border:0;margin:0}#colors .modes button{font-size:13px;white-space:nowrap}#colors .tones{display:grid;grid-template-columns:1fr;gap:0;margin:8px 0 0}#colors .tones .tone{width:100%;min-height:44px;height:auto;padding:0 12px;border:0;background:transparent;color:var(--ink);box-shadow:none;border-radius:10px;font-size:14px}#colors .tones .tone[aria-pressed=true]{background:var(--soft);color:var(--ac)}#colors .tone span{gap:4px}#colors .tone span i{width:15px;height:15px;border-radius:5px;box-shadow:inset 0 0 0 1px #0001}#colors .tinyline button{min-height:40px;padding:0 8px}#colors .inkgrid>div>div{min-width:0}#colors .inkgrid input[data-hex]{width:100%;min-width:0}#colors .inkgrid input[type=color]{width:32px;height:32px}#colors button:focus-visible,#paintBox summary:focus-visible{outline:2px solid var(--ac);outline-offset:-2px}#excerpt{box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:12px 16px;width:min(96vw,480px);height:min(92vh,840px);height:min(92dvh,840px);max-height:96vh;max-width:100vw;pointer-events:auto;background:var(--bg);color:var(--ink);font:inherit;border:1px solid var(--line);border-radius:20px;overflow:hidden}#excerpt[open]{display:flex;flex-direction:column;gap:8px}#excerpt::backdrop{background:#0006}#excerpt [hidden]{display:none!important}#exhead,#exfoot,#exnav{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:none}#excerpt button{min-height:42px;padding:0 12px;color:var(--ac);font:inherit;cursor:pointer}#exview,#exedit{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;background:var(--low);border-radius:12px;padding:12px}#exview canvas{display:block;max-height:100%;max-width:100%;width:auto;height:auto;object-fit:contain;box-shadow:0 2px 12px #0001;pointer-events:auto;-webkit-touch-callout:default;user-select:auto}#exedit{flex-direction:column;gap:12px}#exedit input,#exedit textarea{font:inherit;font-size:16px;border:0;background:var(--bg);border-radius:8px;padding:12px;width:100%;color:var(--ink);user-select:text;touch-action:pan-y}#exedit textarea{flex:1;min-height:0;resize:none;overflow:auto;line-height:1.8}#exnav{justify-content:center;color:var(--muted);font-size:14px}#exnav button{font-size:24px;min-width:48px}#exfoot button{flex:1;background:var(--soft);border-radius:12px}#exfoot #onePage{background:var(--ac);color:var(--bg)}#excerpt small{text-align:center;color:var(--muted);font-size:12px}#excerpt small:empty{display:none}#rhead [data-k=excerpt]{width:40px;min-width:40px;padding:0}#exopts{display:flex;flex-wrap:wrap;justify-content:space-between;width:100%}#excerpt #exopts button{padding:0 6px;font-size:14px}.upInner,#upFlash{display:flex;align-items:center;justify-content:space-between;gap:8px}.upInner{padding:12px 4px;border-bottom:1px solid var(--line)}.upInner strong{font-weight:500}.upInner small{display:block;color:var(--muted);font-size:12px;padding:4px 0 0;line-height:1.5}.upInner button,#upFlash button{flex:none;min-height:40px;font-weight:600;color:var(--ac);background:var(--soft);padding:0 12px;border-radius:12px}#upFlash{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(24px + env(safe-area-inset-bottom));width:min(360px,94vw);background:var(--ink);color:var(--bg);padding:8px 8px 8px 16px;border-radius:16px;pointer-events:auto;z-index:2147483647;font-size:14px;box-shadow:0 4px 16px #0002}#upFlash[hidden]{display:none!important}#drawer .fonts{display:grid;grid-template-columns:repeat(4,1fr)}#drawer .fonts button:last-child{grid-column:span 2}#excerpt #exhead button{padding:0 5px}#excerpt #exhead strong{padding:0}#excerpt #exview.full{position:absolute;inset:0;background:var(--bg);z-index:5}#excerpt #exview.full img{max-width:100%}#excerpt #onePage:not([href]){opacity:.5;pointer-events:none}#excerpt #exStyles .extra182{position:relative;display:flex;gap:4px;grid-column:1/-1;min-width:0;overflow:auto;scrollbar-width:none;border-top:1px solid var(--muted);padding-top:4px}#excerpt #exStyles .extra182 button{flex:none;padding-inline:12px;max-width:180px;overflow:hidden;text-overflow:ellipsis}#excerpt #exStyles{display:grid;grid-template-columns:repeat(5,1fr);gap:2px;background:var(--low);border-radius:12px;padding:4px}#excerpt #exStyles button{font-size:13px;min-width:0;padding:0;min-height:38px;white-space:nowrap;border-radius:9px;color:var(--muted)}#excerpt #exStyles button[aria-pressed=true]{background:var(--bg);color:var(--ink);font-weight:bold;box-shadow:0 1px 4px #0001}#excerpt #exfoot>*{display:flex;align-items:center;justify-content:center;text-decoration:none;min-height:44px;font-size:14px;flex:1;white-space:nowrap;padding:0 6px;border-radius:12px;cursor:pointer}#excerpt #onePage{flex:1.6}#excerpt #exhead button{padding:0 8px;font-size:14px}#excerpt #exhead strong{margin-right:auto;padding-left:8px}#exPick{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px}#exPick>div:first-child{display:flex;align-items:center;justify-content:space-between;padding-left:8px}#partList{min-height:0;flex:1;overflow:auto;overscroll-behavior:contain;touch-action:pan-y}#excerpt #partList .part{display:flex;align-items:flex-start;gap:12px;text-align:left;padding:12px 8px;line-height:1.8;width:100%;border-bottom:1px solid var(--line);border-radius:0;color:var(--ink);overflow-wrap:anywhere;white-space:pre-wrap;justify-content:flex-start;touch-action:pan-y}#excerpt .part:before{content:"";display:block;flex:none;width:19px;height:19px;margin-top:4px;border:1px solid var(--muted);border-radius:6px;font:15px/19px sans-serif;text-align:center}#excerpt .part[aria-pressed=true]:before{content:"✓";background:var(--ac);color:var(--bg);border-color:var(--ac)}#excerpt #partList .part[aria-pressed=true]{background:var(--soft)}#excerpt #exApply{background:var(--ac);color:var(--bg);border-radius:12px}#excerpt #exApply:disabled{opacity:.45}#excerpt img{cursor:zoom-in;-webkit-user-select:auto;touch-action:auto}#printFont{width:100%;min-height:36px;background:var(--low);color:var(--ink);font:inherit;border:0;border-radius:10px;padding:0 12px}#excerpt #exStyles button{min-height:34px}#prose,#prose p{user-select:text!important;-webkit-user-select:text!important;-webkit-touch-callout:default}#excerpt #partList{overscroll-behavior:contain;touch-action:pan-y}#excerpt #exview.full #exitFull{display:block!important;position:absolute;top:6px;right:8px;background:var(--bg);border-radius:12px}#excerpt #exview.full{padding:48px 4px}#excerpt #exview canvas{min-width:0;min-height:0;object-fit:contain;max-width:100%;max-height:100%}#excerpt[open]{overflow-y:auto}@media(max-height:570px){#excerpt #exview{min-height:180px}}#reader .syFaces,#excerpt .syFaces{box-sizing:border-box;position:fixed;inset:0;width:min(92vw,420px);max-height:88vh;max-height:88dvh;overflow:auto;overscroll-behavior:contain;margin:auto;padding:16px 20px 20px;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:20px;font:inherit;pointer-events:auto}.syFaces::backdrop{background:#0005}.syFaces header{display:flex;align-items:center;justify-content:space-between;background:none;padding:0 0 8px;border:0;height:44px}.syFaces header button,#excerpt .syFaces header button{min-width:40px;font-size:22px;color:var(--muted)}.syFaces div{display:grid;grid-template-columns:1fr 1fr;gap:8px}.syFaces small,#excerpt .syFaces small{display:block;margin:12px 0 8px;text-align:left;font-size:13px;color:var(--muted)}.syFaces div button,#excerpt .syFaces div button,.syFaces .syImport{display:flex;justify-content:space-between;align-items:center;border-radius:12px;min-height:44px;padding:0 12px;background:var(--low);font-size:14px;color:var(--ink)}.syFaces div button[aria-pressed=true],#excerpt .syFaces div button[aria-pressed=true]{background:var(--soft);box-shadow:inset 0 0 0 1px var(--ac);color:var(--ac);font-weight:600}.syFaces button[aria-pressed=true]::after{content:"✓"}.syFaces .syImport{width:100%;margin-top:12px;justify-content:center}#excerpt #printFont{display:flex;align-items:center;justify-content:space-between;font-size:14px;color:var(--ink);padding:0 12px}#printFont span{margin-left:auto;color:var(--muted);margin-right:8px}#excerpt .syFaces div button:nth-child(3):last-child{grid-column:span 2}.prefs .kEntry{width:100%;display:flex;gap:8px;align-items:center;justify-content:flex-start;border-bottom:1px solid var(--line);padding:4px;min-height:52px;border-radius:0}.prefs .kEntry small{margin:0 0 0 auto;color:var(--muted);font-weight:400}.prefs .kEntry svg{width:16px;color:var(--muted)}#paintBox #colorNow,#paintBox .chips{display:inline-flex;align-items:center;align-self:center;line-height:1.4;flex-wrap:nowrap;padding:0;white-space:nowrap}#paintBox .chips{margin:0;gap:0}#paintBox #colorNow{margin:0 0 0 auto;gap:8px}#paintBox summary{align-items:center}#paintBox summary>svg{display:block;margin:0;align-self:center}#keySheet{box-sizing:border-box;position:fixed;inset:0;margin:auto;max-width:100vw;max-height:96vh;height:min(692px,91vh);height:min(692px,91dvh);width:min(412px,96vw);padding:0 16px;background:var(--bg);color:var(--ink);font:inherit;pointer-events:auto;border:1px solid var(--line);border-radius:22px;overflow:hidden;box-shadow:0 8px 40px #0002}#keySheet[open]{display:flex;flex-direction:column}#keySheet::backdrop{background:#0004}#keySheet button{font-size:14px;padding:0 6px;color:inherit;background:transparent;min-height:44px;border-radius:12px;line-height:1.4}#keySheet button:active{background:var(--soft)}#keySheet .kHead,#kPreview,#kTabs,#keySheet .kRow,#keySheet .kGrid button,#keySheet i{display:flex;align-items:center}#keySheet .kHead{justify-content:space-between;min-height:60px;padding:0 4px;font-size:17px}#keySheet #kDone{color:var(--ac);font-weight:600}#keySheet i{justify-content:center;width:24px;flex:none;font:600 14px/1 var(--font);color:var(--ac)}#keySheet svg{width:18px;height:18px;flex:none}#kPreview{min-height:54px;overflow-x:auto;gap:12px;justify-content:safe center;padding:0 8px;background:var(--low);border-radius:14px}#kPreview i{width:32px;height:32px}#kPreview i:first-child{color:var(--muted)}#kPreview i.ki-num{background:var(--bg);border-radius:9px}#kTabs{border-bottom:1px solid var(--line);gap:24px;padding:8px 4px 0}#keySheet #kTabs button{color:var(--muted);border-radius:0;border-bottom:2px solid transparent;padding:0 2px}#keySheet #kTabs button[aria-pressed=true]{color:var(--ink);font-weight:600;border-color:var(--ac)}#kBody{flex:1;overflow:auto;min-height:0;overscroll-behavior:contain;touch-action:pan-y}#keySheet .kRow{min-height:54px;gap:4px;border-bottom:1px solid var(--line);font-size:14px}#keySheet .kRow span{flex:1;margin-left:4px}#keySheet .kRow button{width:40px;color:var(--muted)}#keySheet .kRow button:disabled{opacity:.2}#kBody h4{font-size:13px;color:var(--muted);font-weight:500;margin:16px 4px 8px}#keySheet .kGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#keySheet .kGrid button{justify-content:flex-start;gap:4px;background:var(--low);padding:0 8px;white-space:nowrap}#keySheet .kGrid button>svg{margin-left:auto;width:15px;color:var(--muted)}#keySheet .kGrid button[aria-pressed=true]{background:var(--soft);color:var(--ac);box-shadow:inset 0 0 0 1px var(--ac)}#keySheet #kFoot{display:flex;justify-content:center;border-top:1px solid var(--line);padding:4px 0}#keySheet #kFoot button{color:var(--muted);font-size:13px}@media(max-width:365px){#keySheet{padding:0 12px}#kPreview{gap:6px}#keySheet .kGrid button{font-size:13px;padding:0 5px}}.bar button[data-saving]{position:relative;background:var(--line)}.bar button[data-saving]::after{content:"";position:absolute;bottom:15%;right:11%;width:7px;height:4px;border:solid currentColor;border-width:0 0 2px 2px;transform:rotate(-45deg)}#shelfTools{flex:none;margin-top:8px;display:grid;gap:4px;min-width:0}.sl{display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none;min-width:0}.sl i{flex:1}.sl button,#meta [data-s]{flex:none;padding:0 10px;font-size:13px;min-height:36px;color:var(--muted);border-radius:12px;white-space:nowrap}.sl button[aria-pressed=true],#meta button[aria-pressed=true]{background:var(--soft);color:var(--ac);font-weight:600}.sl:first-child button{font-size:14px}.sl:first-child button[aria-pressed=true]{background:var(--ink);color:var(--bg)}#shelfTools+.x{display:none}#meta{flex:none;gap:4px}#rows{overflow-anchor:none;min-height:0}#rows .favorite strong,#rows .favorite small,#rows .favorite em{display:block;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}#rows .favorite small{margin:4px 0}#rows .favorite button{min-width:0;width:100%}.pick18{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;border:1px solid var(--line);color:var(--ac);flex:none}#rows .outline18{margin:0;align-content:start;overflow:hidden}#rows .outline18 button:first-child{min-width:0;height:68px}#rows .outline18 article{height:148px;max-height:148px;margin:0 8px;overflow:auto;width:100%}.sheet18,#excerpt .sheet18{margin:auto;background:var(--bg);color:var(--ink);font:inherit;width:min(340px,90vw);padding:16px;border-radius:20px;border:1px solid var(--line);pointer-events:auto;max-height:72dvh;overflow:auto}.sheet18::backdrop{background:#0004;pointer-events:auto}.sheet18>div{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}.sheet18>button,#excerpt .sheet18>button{justify-content:flex-start;width:100%;min-height:44px;padding:8px 12px;font:inherit;overflow-wrap:anywhere}.sheet18>input{background:var(--low);color:var(--ink);font:inherit;width:100%;min-height:44px;border:0;border-radius:12px;padding:8px}.sheet18>button:hover{background:var(--soft)}#drawer .ops{flex-wrap:wrap}#bars .edge18{width:32px;height:48px;border-radius:12px}#bars .edge18 button{height:100%;width:100%}#exPair{display:flex;gap:8px;flex:none}#exPair #printFont{flex:1;min-width:0}#exPair #printFont span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#exPair #custom18{padding:0 12px;background:var(--low);font-size:13px}:is(#excerpt dialog.tmpl181,dialog.tmpl181) .tmplNav{display:grid;grid-template-columns:1.45fr 1fr 1fr;gap:8px;margin:8px 0}:is(#excerpt dialog.tmpl181,dialog.tmpl181) .tmplNav button{background:var(--low);font:inherit;font-size:14px;border-radius:12px;color:var(--ink);height:40px;min-width:0;padding:0 4px;white-space:nowrap}:is(#excerpt dialog.tmpl181,dialog.tmpl181) .tmplNav button:first-child{background:var(--ink);color:var(--bg)}:is(#excerpt dialog.tmpl181,dialog.tmpl181) .tmplItems{display:block;max-height:48dvh;overflow-y:auto;overscroll-behavior:contain;margin:0}:is(#excerpt dialog.tmpl181,dialog.tmpl181) .tmplItems>div{display:flex;align-items:center;border-bottom:1px solid var(--line)}:is(#excerpt dialog.tmpl181,dialog.tmpl181) .tmplItems button:first-child{flex:1;text-align:left;align-items:start;flex-direction:column;min-width:0;padding:12px 4px;gap:4px}:is(#excerpt dialog.tmpl181,dialog.tmpl181) .tmplItems b{color:var(--ink);font-size:15px;white-space:normal;overflow-wrap:anywhere}:is(#excerpt dialog.tmpl181,dialog.tmpl181) .tmplItems button:last-child{width:40px;height:44px;color:var(--muted)}:is(#excerpt dialog.tmpl181,dialog.tmpl181) .tmplItems svg{width:16px}:is(#excerpt dialog.tmpl181,dialog.tmpl181) small{display:block;color:var(--muted);font:inherit;font-size:12px}:is(#excerpt dialog.tmpl181,dialog.tmpl181) small:empty{display:none}</style><div id="bars"></div><button id="picker" hidden data-k="cancelPick">点选要收藏的楼层　×</button><section hidden role="dialog" aria-label="拾页 · 五色"></section><output role="status" hidden></output>';
const panel=$('section');
function toast(s){raiseHost(false);let o=$('output');o.textContent=s;o.hidden=false;clearTimeout(timer);timer=setTimeout(()=>o.hidden=true,2000)}
let c;try{c=d.createElement('canvas').getContext('2d',{willReadFrequently:true})}catch{}
function rgb(s,f){c.clearRect(0,0,1,1);c.fillStyle=f;c.fillStyle=s;c.fillRect(0,0,1,1);let a=[...c.getImageData(0,0,1,1).data];return a[3]?a.slice(0,3):null}
const lum=a=>a.map(x=>x/255).reduce((s,x,i)=>s+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4),0);
const palettes=[{"name": "水墨画", "bg": "#F9F5F0", "ink": "#292C2B", "ac": "#697B6E", "soft": "#E4DED5", "dots": ["#292C2B", "#697B6E", "#A8937A", "#C2B9A8", "#F9F5F0"]}, {"name": "枯山水", "bg": "#F5F3EF", "ink": "#485646", "ac": "#777161", "soft": "#E3DFD5", "dots": ["#485646", "#8B9A79", "#C5BCAA", "#777161", "#F5F3EF"]}, {"name": "自然有机", "bg": "#FBF8F2", "ink": "#5C4033", "ac": "#5C4033", "soft": "#EEE8DD", "dots": ["#5C4033", "#8B9C76", "#D3A474", "#E7E0D3", "#FBF8F2"]}, {"name": "北欧极简", "bg": "#F4F0ED", "ink": "#3D3D3D", "ac": "#5B7B6A", "soft": "#DCE0E3", "dots": ["#3D3D3D", "#5B7B6A", "#7AA2B9", "#CAA88A", "#F4F0ED"]}, {"name": "韩式极简", "bg": "#FBF9F7", "ink": "#3A4A59", "ac": "#3A4A59", "soft": "#F2E5E3", "dots": ["#3A4A59", "#D5A5A5", "#AAC5B7", "#E9D6B8", "#FBF9F7"]}];
if(cfg.toneVersion!==3){cfg.tone=0;cfg.toneVersion=3}
const fields={bg:'背景',ink:'正文',ac:'强调',soft:'选中底色'};
const validHex=s=>typeof s==='string'&&/^#[a-f\d]{6}$/i.test(s);
const validPack=p=>p&&Object.keys(fields).every(k=>validHex(p[k]));
const decodeRGB=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
const hexOf=a=>'#'+a.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
const cleanPack=p=>Object.fromEntries(Object.keys(fields).map(k=>[k,p[k].toUpperCase()]));
if(!['follow','preset','custom'].includes(cfg.paint))cfg.paint='follow';
if(!Number.isInteger(cfg.tone)||!palettes[cfg.tone])cfg.tone=0;
if(!validPack(cfg.userColors)){cfg.userColors=null;if(cfg.paint==='custom')cfg.paint='follow'}
let displayed,corrected=false;
function theme(){
 const s=w.getComputedStyle(d.body),v=k=>s.getPropertyValue('--SmartTheme'+k).trim();
 const set=cfg.paint==='preset'?palettes[cfg.tone]:cfg.paint==='custom'?cfg.userColors:null;
 const sig=JSON.stringify([set,v('BodyColor'),v('BlurTintColor'),v('QuoteColor'),s.color,s.fontFamily]);if(sig===stamp)return;
 const get=(x,y)=>{try{return c?rgb(x,y):null}catch{return null}};
 let ink=set?decodeRGB(set.ink):get(v('BodyColor')||s.color,'#222')||[33,33,33];
 const bg=set?decodeRGB(set.bg):get(v('BlurTintColor'),'transparent')||(lum(ink)>.35?[30,30,34]:[250,249,246]);
 let ac=set?decodeRGB(set.ac):get(v('QuoteColor'),'transparent')||ink;
 const mix=(a,b,t)=>a.map((x,i)=>Math.round(x*(1-t)+b[i]*t));
 const ratio=(a,b)=>{const r=(lum(a)+.05)/(lum(b)+.05);return Math.max(r,1/r)};
 const end=lum(bg)>.179?[0,0,0]:[255,255,255];
 function fit(a,b=bg,min=4.5){for(let i=0;i<40&&ratio(a,b)<min;i++)a=mix(a,end,.12);return ratio(a,b)>=min?a:end}
 ink=fit(ink);ac=fit(ac);
 let soft=set?decodeRGB(set.soft):mix(bg,ac,.10);
 for(let i=0;i<40&&Math.min(ratio(soft,ink),ratio(soft,ac))<3.6;i++)soft=mix(soft,bg,.15);
 if(set?.dots){
 const [deep,primary,secondary,edge,base]=set.dots;
 const rootStyle=host.style;
 rootStyle.setProperty('--knob',cfg.tone===4?secondary:primary);
 rootStyle.setProperty('--stroke',cfg.tone===4?deep:primary);
 rootStyle.setProperty('--rule',cfg.tone===4?primary:secondary);
 rootStyle.setProperty('--trim',edge);
 host.setAttribute('data-paper',String(cfg.tone));
}else{host.removeAttribute('data-paper');for(const k of ['knob','stroke','rule','trim'])host.style.removeProperty('--'+k)}
 displayed={ink:hexOf(ink),ac:hexOf(ac),bg:hexOf(bg),soft:hexOf(soft)};
 corrected=!!set&&Object.keys(fields).some(k=>displayed[k]!==set[k].toLowerCase());
 for(let [k,a] of Object.entries({ink,bg,ac,soft,muted:fit(mix(ink,bg,.35)),low:mix(bg,ink,.05),line:mix(bg,ink,.14)}))host.style.setProperty('--'+k,'rgb('+a.join(',')+')');
 host.style.setProperty('--font',s.fontFamily);host.style.colorScheme=lum(bg)>.35?'light':'dark';stamp=sig
}
function swatches(){
 const label=cfg.paint==='follow'?'跟随酒馆':cfg.paint==='custom'?'自定义':palettes[cfg.tone].name;
 return '<span class="chips" aria-hidden="true"><i></i><i></i><i></i></span>'+label
}
function colorUI(){
 const mode=cfg.paint;
 const modes=['follow','preset','custom'].map((x,j)=>'<button data-k="paint-'+x+'" aria-pressed="'+(mode===x)+'" class="'+(mode===x?'chosen':'')+'">'+['跟随酒馆','预设','自定义'][j]+'</button>').join('');
 const picks=palettes.map((p,j)=>'<button class="tone" style="--paper:'+p.bg+';--type:'+p.ink+';--tint:'+p.ac+';--wash:'+p.soft+'" data-k="tone-'+j+'" aria-pressed="'+(mode==='preset'&&cfg.tone===j)+'"><span>'+p.dots.map(h=>'<i style="background:'+h+'"></i>').join('')+'</span>'+p.name+'<u>✓</u></button>').join('');
 const editor=mode==='custom'?'<div class="inkgrid">'+Object.entries(fields).map(([k,name])=>'<div><input type="color" aria-label="选择'+name+'颜色" data-color="'+k+'" value="'+cfg.userColors[k]+'"><div>'+name+'<input aria-label="'+name+'色值" data-hex="'+k+'" maxlength="7" spellcheck="false" value="'+cfg.userColors[k]+'"></div></div>').join('')+'</div><small id="contrast" '+(corrected?'':'hidden')+'>已自动调整显示对比度，保留原色值。</small>':'';
 return '<input type="file" id="themefile" hidden accept=".json,application/json"><div class="modes">'+modes+'</div>'+(mode==='custom'?editor:mode==='preset'?'<div class="tones">'+picks+'</div>':'')+'<div class="tinyline"><button data-k="paint-load">导入配色</button>'+(mode==='custom'?'<button data-k="paint-save">导出配色</button><button data-k="paint-reset">恢复预设</button>':'')+(mode==='preset'?'<button data-k="paint-copy">微调当前色</button>':'')+'</div>'
}
function applyColors(refresh=true){
 theme();save('prefs',cfg);
 const preview=$('#colorNow');if(preview)preview.innerHTML=swatches();const box=$('#colors');if(box&&refresh)box.innerHTML=colorUI();
 const hint=$('#contrast');if(hint)hint.hidden=!corrected
}
function chooseTone(k){
 if(k==='paint-load')return $('#themefile').click();
 if(k==='paint-save'){
 const file=new w.Blob([JSON.stringify({format:'louqian-theme-1',name:'自定义',colors:cfg.userColors},null,2)],{type:'application/json'});
 const url=w.URL.createObjectURL(file),a=d.createElement('a');a.download='拾页-自定义配色.json';a.href=url;d.body.append(a);a.click();a.remove();setTimeout(()=>w.URL.revokeObjectURL(url),30000);return
 }
 if(k.startsWith('tone-')){cfg.tone=Number(k.slice(5));cfg.paint='preset'}
 else if(k==='paint-reset'||k==='paint-copy'){
 if(cfg.userColors&&!w.confirm('用「'+palettes[cfg.tone].name+'」替换已保存的自定义配色？'))return;
 cfg.userColors=cleanPack(palettes[cfg.tone]);cfg.paint='custom'
 }else{
 cfg.paint=k.slice(6);
 if(cfg.paint==='custom'&&!cfg.userColors)cfg.userColors=cleanPack(displayed||palettes[cfg.tone])
 }
 applyColors()
}
root.addEventListener('input',e=>{
 const x=e.target,k=x.dataset.color||x.dataset.hex;if(!k||cfg.paint!=='custom')return;
 let h=x.value.trim().replace(/^#?/,'#');
 if(!validHex(h))return;
 cfg.userColors[k]=h.toUpperCase();
 if(x.dataset.color)$('[data-hex="'+k+'"]').value=cfg.userColors[k];
 else $('[data-color="'+k+'"]').value=h;
 applyColors(false)
});
root.addEventListener('change',async e=>{
 const x=e.target;
 if(x.dataset.hex&&cfg.userColors){x.value=cfg.userColors[x.dataset.hex];return}
 if(x.id!=='themefile'||!x.files.length)return;
 const f=x.files[0];x.value='';
 try{
 if(f.size>16384)throw Error();
 const o=JSON.parse(await f.text());
 if(o?.format!=='louqian-theme-1'||!validPack(o.colors))throw Error();
 const index=palettes.findIndex(p=>Object.keys(fields).every(k=>p[k].toLowerCase()===o.colors[k].toLowerCase()));
 if(index>=0){cfg.tone=index;cfg.paint='preset'}
 else{if(cfg.userColors&&!w.confirm('替换已保存的自定义配色？'))return;cfg.userColors=cleanPack(o.colors);cfg.paint='custom'}
 applyColors();toast('配色已应用')
 }catch{toast('请选择拾页配色 JSON 文件')}
})

let folded18=false,foldTimer;
function position(el,b,i){
 if(!el.offsetWidth||!el.offsetHeight)return;
 const v=w.visualViewport,top=v?.offsetTop||0,bottom=top+(v?.height||w.innerHeight);
 el.style.maxHeight=Math.max(36,bottom-top-20)+'px';
 let x=w.innerWidth-el.offsetWidth-8,y=w.innerHeight-el.offsetHeight-10;
 const edge=(b.x??1)<.5?0:w.innerWidth-el.offsetWidth;
 el.style.left=Math.round(folded18?edge:Math.max(6,Math.min(x,(b.x??1)*x)))+'px';
 el.style.top=Math.round(Math.max(top+6,Math.min(bottom-el.offsetHeight-10,(b.y??.55)*y)))+'px'
}
let prior='list';let picking=false,idleTimer;
function arm18(){
 clearTimeout(foldTimer);
 if(cfg.auto18===false||folded18||bars[0].fold||!cfg.floating)return;
 foldTimer=setTimeout(()=>{
 if(!host.isConnected)return;
 if(tab||picking||drag||book>=0||editTarget()||$('#bars :hover')&&w.matchMedia('(hover:hover)').matches)return arm18();
 folded18=true;render()
 },15000)
}
function wake(){
 $('#bars').classList.remove('idle');clearTimeout(idleTimer);arm18();
 idleTimer=setTimeout(()=>{if(!drag&&!picking)$('#bars').classList.add('idle')},2500)
}
let deleting=false, candidates=null, pendingDelete=null;
const confirmBox=d.createElement('dialog');
confirmBox.id='removeFloor';confirmBox.setAttribute('aria-labelledby','removeTitle');
confirmBox.innerHTML=`<style>
#removeFloor{pointer-events:auto;position:fixed;inset:0;margin:auto;width:min(372px,calc(100vw - 32px));max-height:88dvh;overflow:auto;background:var(--bg);color:var(--ink);font:inherit;padding:21px;border:1px solid var(--line);border-radius:21px;box-shadow:0 10px 42px #0002;overflow-wrap:anywhere}
#removeFloor::backdrop{background:rgba(18,20,23,.32);pointer-events:auto}
#removeTitle{font-size:18px;font-weight:650}
#removeFloor article{background:var(--low);border-radius:13px;margin:16px 0 12px;padding:13px 15px;line-height:1.8}
#removeFloor article b{color:var(--ac);display:block;margin-bottom:4px}
#removeFloor small{display:block;font-size:13px;line-height:1.65}
#removeFloor div:last-child{display:flex;gap:10px;margin-top:19px}
#removeFloor button{flex:1;min-height:44px;background:var(--soft);font-weight:600}
#removeFloor #erase{background:#983E40;color:white}
</style><div id="removeTitle"></div><article><b></b><span></span></article><small></small><div><button autofocus id="keep">取消</button><button id="erase">确认删除</button></div>`;
root.append(confirmBox);
function dismissDelete(){pendingDelete=null;if(confirmBox.open)confirmBox.close()}
$('#keep').onclick=dismissDelete;
confirmBox.oncancel=dismissDelete;
confirmBox.onclick=e=>{if(e.target===confirmBox){let r=confirmBox.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismissDelete()}};
function requestDelete(n,node,refs){
 const list=chat(),m=list[n];
 if(!Number.isSafeInteger(n)||n<0||!m||msg(n)!==node||refs?.[n]!==m)return toast('楼层已变化，请重新点选');
 pendingDelete={n,key,m,source:m.mes,who:m.name,swipe:m.swipe_id,len:list.length,after:list[n+1]};
 $('#removeTitle').textContent='删除第 '+n+' 楼？';
 $('#removeFloor b').textContent=m.name||'未命名';
 const preview=textOnly(stripSelected(String(m.mes??''))).replace(/\s+/g,' ').trim();
 $('#removeFloor span').textContent=preview?preview.slice(0,94)+(preview.length>94?'…':''):'（暂无可预览的正文）';
 $('#removeFloor small').textContent='将删除这一整楼'+(m.swipes?.length>1?'及其所有版本':'')+(n in marks?'，同时移除该楼收藏':'')+'。此操作无法撤销。';
 confirmBox.showModal();
}
$('#erase').onclick=async()=>{
 const p=pendingDelete;if(!p||deleting)return;
 dismissDelete();sync();
 const {n,m,len}=p;
 if(key!==p.key||chat().length!==len||chat()[n]!==m||m.mes!==p.source||m.name!==p.who||m.swipe_id!==p.swipe)return toast('聊天或楼层已变化，已取消删除');
 const helper=[window.TavernHelper,w.TavernHelper].find(h=>typeof h?.deleteChatMessages==='function');
 const remove=typeof deleteChatMessages==='function'?deleteChatMessages:helper?.deleteChatMessages.bind(helper);
 if(!remove)return toast('未找到删除接口，请更新酒馆助手');
 deleting=true;
 try{
  await remove([n]);
  sync();
  if(key!==p.key||chat().length!==len-1||chat()[n]===m||chat()[n]!==p.after)return toast('未能核实结果，请先检查聊天记录');
  const shift=i=>i>n?i-1:i;
  reindex();
  history=history.filter(i=>i!==n).map(shift);selection=null;busy++;close();active=-1;refreshFloor();
  toast('已删除第 '+n+' 楼')
 }catch(err){console.warn('[楼签] 删除异常',err);toast('删除接口异常，请检查聊天记录')}finally{deleting=false}
};

function pick(on){
 if(picking===on)return;
 if(on)raiseHost(true);
 candidates=on==='delete'?chat().slice():null;
 $('#picker').textContent=on==='delete'?'点选要删除的楼层　×':'点选要收藏的楼层　×';
 picking=on;$('#picker').hidden=!on;visibleBars();wake()
}
cfg.opacity??=58;cfg.floating??=true;
const baseType={size:18,leading:1.95,gap:0.9,space:0,margin:24,font:0,indent:false};
cfg.type={...baseType,...cfg.type};
const reader=d.createElement('div');reader.id='reader';reader.hidden=true;reader.setAttribute('role','dialog');reader.setAttribute('aria-label','收藏阅读');root.append(reader);
let book=-1,positions=new Map(),returnY=0;

cfg.filterOn??=true;
function stripSelected(input){
 if(!cfg.filterOn||!cfg.excluded.length)return input;
 const stacks=new Map(cfg.excluded.map(k=>[k,[]])),cuts=[];
 const tokens=/<(\/?)([\p{L}_][\p{L}\p{N}_.:-]*)(?=[\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>/gu;
 for(const m of input.matchAll(tokens)){
 const stack=stacks.get(m[2].toLowerCase());if(!stack)continue;
 if(m[1]&&stack.length)cuts.push([stack.pop(),m.index+m[0].length]);
 else if(!m[1]&&!/\/\s*>$/.test(m[0]))stack.push(m.index);
 else cuts.push([m.index,m.index+m[0].length]);
 }
 for(const stack of stacks.values())for(const start of stack)cuts.push([start,input.indexOf('>',start)+1]);
 let cursor=0,result='';
 for(const [a,b] of cuts.sort((x,y)=>x[0]-y[0])){if(a>=cursor)result+=input.slice(cursor,a);cursor=Math.max(cursor,b)}
 return result+input.slice(cursor)
}
function tagPage(){
 const a=$('#drawer');a.hidden=false;a.dataset.mode='filters';
 a.innerHTML='<div class="rline">'+btn('type','','prev')+'<strong>排除标签</strong>'+btn('done','完成')+'</div><label>隐藏标签及其中的内容<input id="filterOn" type="checkbox" '+(cfg.filterOn?'checked':'')+'></label><div id="tagset">'+cfg.excluded.map((v,i)=>'<button data-k="removeTag'+i+'" aria-label="移除 '+esc(v)+'">'+esc('<'+v+'>')+svg('close')+'</button>').join('')+'</div><div class="ops"><input id="tagName" maxlength="240" placeholder="输入标签名，如 status" aria-label="标签名" autocapitalize="off" spellcheck="false">'+btn('addTag','添加')+'</div><small id="tagHint" role="status">仅影响收藏阅读，不会修改聊天原文。</small>';
 $('#filterOn').onchange=e=>{cfg.filterOn=e.target.checked;refreshTags()};
 $('#tagName').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();bookAct('addTag')}};
 a.scrollTop=0
}
function refreshTags(){
 save('prefs',cfg);
 let paper=$('#paper'),pos=paper.scrollTop;
 const text=textOnly(stripSelected(String(vault.items[book]?.mes||'')));
 $('#prose').innerHTML=(text||'过滤后暂无正文，可以在排除标签中关闭过滤。').split('\n').map(x=>'<p>'+esc(x)+'</p>').join('');
 paper.scrollTop=pos;tagPage()
}

function textOnly(raw){
 let s=String(raw||'').replace(/<(think|thinking|analysis|style|script|head|iframe|svg|noscript|statusbar|status_bar|summary_data|metadata|options|choices|memory|cot|reasoning)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
 s=s.replace(/<details\b[^>]*>\s*<summary[^>]*>[^<]*(?:状态栏|人物状态|思考过程|思维链|剧情摘要|本轮总结|选项|记忆区|小剧场)[^<]*<\/summary>[\s\S]*?<\/details>/gi,'');
 const body=[...s.matchAll(/<(content|正文|story|maintext|main_text|text_content|narrative)\b[^>]*>([\s\S]*?)<\/\1>/gi)];
 if(body.length)s=body.map(x=>x[2]).join('\n');
 s=s.replace(/```([^\n]*)\n([\s\S]*?)```/g,(_,lang,v)=>/^(html5?|text|markdown|md|xml|htm)?$/i.test(lang.trim())?v:'')
 .replace(/<!--[^]*?-->/g,'').replace(/<\/?(?:br|p|div|section|li|article|h[1-6]|tr|blockquote|hr)\b[^>]*>/gi,'\n');
 if(/[<&]/.test(s)){
 const t=d.createElement('template');t.innerHTML=s;
 t.content.querySelectorAll('script,style,button,select,textarea,iframe,svg,nav,aside,header,footer,summary,code,pre,[hidden],[aria-hidden="true"],.status,.status-bar,.metadata,.toolbar,.choices,.options').forEach(x=>x.remove());
 const main=t.content.querySelector('main,article,.story-content,.novel-content,.main-text,.正文');
 s=(main&&t.content.querySelectorAll('main,article,.story-content,.novel-content,.main-text,.正文').length===1?main:t.content).textContent
 }
 return s.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/^[.#][\w-]+[^{}\n]*\{[^{}]*\}/gm,'').replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/\*\*([^*]+)\*\*/g,'$1').replace(/\*([^*\n]+)\*/g,'$1').replace(/`/g,'').split(/\r?\n/).map(x=>x.trim().replace(/^#{1,6}\s+|^>\s*|^[-*_]{3,}$/g,'')).filter(Boolean).join('\n')
}
let storeDB, vault={items:[],groups:[],rev:0,seen:[]},ready=false,writing=false,scope=read('cross18',false),role='',folder='',manage=false,selected=new Set(),linked={},loadedKey='',loadedLen=-1,byTime=new Map();
const libraryBody=x=>textOnly(stripSelected(x.mes));
function matchFloor(x){
 if(!x||x.chat!==key)return -1;
 const same=m=>m&&String(m.mes??'')===x.mes&&String(m.name??'')===x.name&&(!x.time||String(m.send_date??'')===x.time);
 const a=chat();if(same(a[x.n]))return x.n;
 if(!x.time)return -1;
 return byTime.get(x.time)?.find(n=>same(a[n]))??-1
}
function reindex(){
 marks={};linked={};loadedKey=key;const currentChat=chat();loadedLen=currentChat.length;
 byTime=new Map();
 if(vault.items.some(x=>x.chat===key&&x.time&&String(currentChat[x.n]?.send_date??'')!==x.time)){
 currentChat.forEach((m,n)=>{if(m?.send_date==null)return;const t=String(m.send_date);if(!byTime.has(t))byTime.set(t,[]);byTime.get(t).push(n)})
 }
 vault.items.forEach((x,i)=>{if(x.chat!==key)return;const n=matchFloor(x);if(n>=0){marks[n]=x.note;linked[n]=i}})
}
function snap(n,note=''){
 const m=chat()[n],c=ctx(),card=c.characters?.[c.characterId],group=c.groups?.find(g=>String(g.id)===String(c.groupId));
 const name=String(c.groupId!=null?group?.name||'群聊':card?.name||c.name2||chat().find(x=>!x.is_user)?.name||'未命名');
 return {uid:Date.now().toString(36)+Math.random().toString(36).slice(2),chat:key,role:name,rid:String(c.groupId!=null?'group:'+c.groupId:card?.avatar||name),n,name:String(m.name??''),time:String(m.send_date??''),mes:String(m.mes??''),note:String(note||''),group:''}
}
function redraw(){
 reindex();if(book<0&&$('#rows')&&tab){const y=$('#rows').scrollTop;rows();$('#rows').scrollTop=y}
}
function updateVault(edit,success){
 if(!ready)return toast('收藏库尚未就绪');
 if(writing)return;
 const next={...vault,rev:vault.rev+1,groups:vault.groups.slice(),seen:vault.seen.slice(),items:vault.items.slice()};
 edit(next);writing=true;
 try{
 const tr=storeDB.transaction('shelf','readwrite'),db=tr.objectStore('shelf'),req=db.get('all');
 let conflict;
 req.onsuccess=()=>{if((req.result?.rev||0)!==vault.rev){conflict=req.result;tr.abort();return}db.put(next,'all')};
 tr.oncomplete=()=>{writing=false;vault=next;reindex();success?.();redraw()};
 tr.onabort=()=>{writing=false;if(conflict){vault=conflict;close();redraw();toast('收藏已在其他窗口更新，请重试')}else toast('未保存，请检查存储空间')};
 }catch{writing=false;toast('无法写入收藏库')}
}
function migrate(){
 if(!ready||writing||!key||!chat().length||vault.seen.includes(key))return;
 const legacy=read('marks'+key,{}),list=Object.keys(legacy||{}).filter(n=>/^\d+$/.test(n));
 if(!list.length)return;
 const pending=list.filter(n=>chat()[+n]&&!(n in linked)&&!vault.items.some(x=>x.chat===key&&x.n===+n));
 if(!pending.length&&list.some(n=>!chat()[+n]))return;
 updateVault(v=>{for(const n of pending)v.items.push(snap(+n,legacy[n]));if(list.every(n=>chat()[+n]))v.seen.push(key)})
}
function loadShelf(){
 const fail=()=>toast('收藏库打开失败，请检查浏览器存储权限');
 try{
 const req=w.indexedDB.open('louqian-shelf-v1',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('shelf');
 req.onerror=fail;req.onsuccess=()=>{storeDB=req.result;if(!host.isConnected){storeDB.close();return}
 const r=storeDB.transaction('shelf').objectStore('shelf').get('all');
 r.onerror=fail;r.onsuccess=()=>{vault=r.result||vault;ready=true;redraw();migrate()}
 }
 }catch{fail()}
}
function pin(n){
 if(!chat()[n])return toast('请先打开聊天');
 if(writing)return;
 reindex();const i=linked[n];
 if(i!=null&&!w.confirm('取消收藏并删除这份快照？'))return;
 updateVault(v=>{if(i!=null)v.items.splice(i,1);else v.items.push(snap(n))},()=>{if(i!=null)positions.clear();toast(i!=null?'已取消收藏':'已收藏 #'+n)})
}
function changeItem(i,fields,done){
 updateVault(v=>v.items[i]={...v.items[i],...fields},done)
}
const chip=(op,label,on=false,i=0)=>'<button type="button" data-s="'+op+'" data-i="'+i+'" aria-pressed="'+on+'">'+esc(label)+'</button>';
let roles=[];
function tools18(){
 const a=$('#shelfTools');if(!a)return;
 const cards=new Map();for(const x of vault.items)if(!cards.has(x.rid))cards.set(x.rid,x.role);
 roles=[...cards.keys()];if(!cards.has(role))role='';
 if(folder&&!vault.groups.includes(folder)&&folder!=='*')folder='';
 const groupRow=chip('folder','所有分组',!folder,-1)+chip('folder','未分组',folder==='*',-2)+vault.groups.map((g,i)=>chip('folder',g,g===folder,i)).join('');
 a.innerHTML='<div class="sl">'+chip('local','本聊天',!scope)+chip('cross','全部角色',scope)+'<i></i>'+chip('admin',manage?'完成':'管理',manage)+chip('more18','更多')+'</div>'+
 (scope&&roles.length?'<div class="sl cards">'+chip('role','全部',!role,-1)+roles.map((r,i)=>chip('role',cards.get(r),r===role,i)).join('')+'</div>':'')+
 '<div class="sl">'+groupRow+chip('new','＋ 分组')+'</div>';
}
function favorite(i){
 const x=vault.items[i],isOld=x.chat===key&&matchFloor(x)<0;
 return '<div class="row favorite" data-n="'+i+'"><button data-k="read"><span><strong>'+esc(x.note||x.name||x.role)+'</strong><small>'+esc([scope&&(x.note||x.role!==x.name)?x.role:'',x.group,'#'+x.n,isOld?'快照':''].filter(Boolean).join(' · '))+'</small><em>'+esc(libraryBody(x).slice(0,92)||'暂无正文')+'</em></span>'+(manage?'<i class="pick18">'+(selected.has(i)?svg('tick'):'')+'</i>':svg('next'))+'</button></div>'
}
function shelfRows(){
 tools18();const q=query.toLowerCase();
 ids=[];vault.items.forEach((x,i)=>{
 if((scope?role&&role!==x.rid:x.chat!==key)||(folder&&(folder==='*'?!!x.group:folder!==x.group)))return;
 if(!q||[x.name,x.note,x.role,x.group,'#'+x.n].join(' ').toLowerCase().includes(q)||libraryBody(x).toLowerCase().includes(q))ids.push(i)
 });ids.reverse();
 for(const i of selected)if(!ids.includes(i))selected.delete(i);
 $('#meta').innerHTML=manage?chip('all',selected.size===ids.length&&ids.length?'清空':'全选')+'<span>已选 '+selected.size+'</span>'+chip('move','移动')+chip('txt','TXT')+chip('md','MD'):'<span>'+(ready?ids.length+' 条':'读取中…')+'</span>'+btn('mark','点选收藏');
 const total=Math.max(1,Math.ceil(ids.length/PAGE_SIZE));page=Math.min(total-1,Math.max(0,page));
 const r=$('#rows');r.onscroll=null;r.innerHTML=ids.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE).map(favorite).join('')||'<p>'+(query?'没有匹配的收藏':'暂无收藏')+'</p>';pager18(total)
}
function download18(data,ext){
 const a=d.createElement('a'),url=w.URL.createObjectURL(new w.Blob([data],{type:ext==='json'?'application/json':'text/plain;charset=utf-8'}));
 a.href=url;a.download='拾页-收藏-'+new Date().toISOString().slice(0,10)+'.'+ext;root.append(a);a.click();a.remove();w.setTimeout(()=>w.URL.revokeObjectURL(url),60000)
}
function export18(ext){
 const list=ids.filter(i=>selected.has(i));if(!list.length)return toast('请先选择收藏');
 const md=ext==='md',safe=s=>md?s.replace(/[\\`*_{}\[\]<>#+!|~]/g,'\\$&'):s;
 download18((md?'':'\ufeff')+list.map(i=>{const x=vault.items[i];return (md?'## ':'')+safe([x.role,x.name,'第 '+x.n+' 楼',x.note,x.group].filter(Boolean).join(' · '))+'\n\n'+safe(libraryBody(x)).split('\n').join(md?'\n\n':'\n')}).join('\n\n---\n\n'),ext)
}
function backup18(){download18(JSON.stringify({format:'shiyeshelf1',items:vault.items,groups:vault.groups}),'json')}
async function import18(file){
 if(!file)return;
 try{
 const data=JSON.parse(await file.text());
 const valid=x=>x&&Number.isSafeInteger(x.n)&&x.n>=0&&['uid','chat','role','rid','name','time','mes','note','group'].every(k=>typeof x[k]==='string')&&x.uid&&x.chat&&x.rid;
 if(data.format!=='shiyeshelf1'||!Array.isArray(data.items)||!data.items.every(valid)||!Array.isArray(data.groups)||!data.groups.every(g=>typeof g==='string'&&g&&g!=='*'))throw Error();
 const seen=new Set(vault.items.map(x=>x.uid)),added=[];
 for(const x of data.items)if(!seen.has(x.uid)){seen.add(x.uid);added.push(x)}
 if(!w.confirm('合并备份中的 '+added.length+' 条新收藏？已有记录将保留。'))return;
 updateVault(v=>{v.items=v.items.concat(added);v.groups=[...new Set([...v.groups,...data.groups,...added.map(x=>x.group).filter(g=>g&&g!=='*')])]},()=>toast('已合并 '+added.length+' 条收藏'))
 }catch{toast('请选择拾页收藏备份 JSON')}
}
function sheet18(parent,title,items,action,input){
 const a=d.createElement('dialog');a.className='sheet18';
 a.innerHTML='<div><strong>'+esc(title)+'</strong><button aria-label="关闭">×</button></div>'+(input!=null?'<input maxlength="32" placeholder="名称">':'')+items.map((x,i)=>'<button data-idx="'+i+'">'+esc(x)+'</button>').join('');
 parent.append(a);const field=a.querySelector('input');if(field)field.value=input;
 a.onclose=()=>a.remove();a.onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=b.dataset.idx;a.close();if(i!=null)action(+i,field?.value.trim())};
 if(field)field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();a.querySelector('[data-idx]').click()}};
 a.showModal();field?.focus()
}
function move18(list){
 if(!list.length)return toast('请先选择收藏');
 const apply=g=>updateVault(v=>{if(g&&!v.groups.includes(g))v.groups.push(g);for(const i of list)v.items[i]={...v.items[i],group:g}},()=>{selected.clear();manage=false;if(book>=0)$('#drawer').hidden=true;toast(g?'已移至「'+g+'」':'已移至未分组')});
 sheet18(root,'移动至',['未分组',...vault.groups,'＋ 新建分组'],i=>{if(i===vault.groups.length+1)return new18(apply);apply(i?vault.groups[i-1]:'')})
}
function new18(apply){
 sheet18(root,'新建分组',['创建'],(_,g)=>{if(!g||g==='*'||['所有分组','未分组',...vault.groups].includes(g))return toast('名称不可用或已存在');apply(g)},'')
}
let lastOp='',lastMs=0;
function fast18(k){const t=Date.now();if(lastOp===k&&t-lastMs<360)return true;lastOp=k;lastMs=t;return false}
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-s]');if(!b)return;
 const op=b.dataset.s,i=+b.dataset.i;if(!ready||writing||fast18(op+i))return;
 const reset=()=>{page=0;selected.clear();$('#rows').scrollTop=0;rows()};
 if(op==='cross'||op==='local'){scope=op==='cross';save('cross18',scope);role='';folder='';reset()}
 if(op==='role'){role=roles[i]||'';reset()}
 if(op==='folder'){folder=i===-2?'*':vault.groups[i]||'';reset()}
 if(op==='admin'){manage=!manage;selected.clear();rows()}
 if(op==='all'){selected=selected.size===ids.length?new Set():new Set(ids);rows()}
 if(op==='move')move18([...selected]);
 if(op==='new')new18(g=>updateVault(v=>v.groups.push(g),()=>{folder=g;reset()}));
 if(['txt','md'].includes(op))export18(op);
 if(op==='more18')sheet18(root,'收藏管理',['备份全部收藏','合并恢复备份','管理分组'],j=>{
 if(j===0)return backup18();
 if(j===1){const f=d.createElement('input');f.type='file';f.accept='.json,application/json';f.onchange=()=>import18(f.files[0]);f.click();return}
 if(!vault.groups.length)return toast('暂无分组');
 sheet18(root,'管理分组',vault.groups,h=>{const g=vault.groups[h];sheet18(root,g,['重命名','解散分组'],p=>{
 const rename=name=>updateVault(v=>{v.groups=v.groups.map(x=>x===g?name:x).filter(Boolean);v.items=v.items.map(x=>x.group===g?{...x,group:name}:x)},()=>{if(folder===g)folder=name});
 if(p===1){if(w.confirm('解散分组？收藏将移至未分组。'))rename('');return}
 sheet18(root,'重命名',['保存'],(_,name)=>{if(!name||['*','所有分组','未分组',...vault.groups].includes(name))return toast('名称不可用或已存在');rename(name)},g)
 })})
 })
});
const layouts182=["two-column-archival-ledger", "chapter-opener-asymmetric", "lunar-arc-centered-portrait", "oscillogram-staggered-bilingual", "woodblock-emblem-centered-ruby", "flush-left-letterpress-bilingual", "classical-seal-commentary-and-vertical-ci", "dual-spread-mountain-ink", "monumental-left-headline-right-verse"];
function presets18(parent,kind,get,apply,notice=''){
 const k='saved18'+kind,print=kind==='print',title=print?'书摘模板':'阅读模板';
 const readAll=()=>read(k,[]),arr=readAll(),list=arr.map(x=>x.name);
 const show=msg=>{if(parent.isConnected)presets18(parent,kind,get,apply,msg)};
 function commit(items,msg){
  try{w.localStorage.setItem(id+k,JSON.stringify(items))}catch{return show('存储不足，保存失败')}
  if(print)parent.dispatchEvent(new w.Event('presets182'));show(msg)
 }
 function clean(item){
  if(typeof item?.name!=='string'||!item.name.trim()||item.name.length>32||/[\u0000-\u001f]/.test(item.name))throw Error();
  const name=item.name.trim(),x=item.value,value={};
  function number(field,min,max,integer=false){
   const v=x[field];if(!Number.isFinite(v)||v<min||v>max||(integer&&!Number.isInteger(v)))throw Error();value[field]=v
  }
  if(print){
   number('style',0,9,true);number('printIndex',0,printLabels.length-1,true);
   if(x.scale!==1&&x.scale!==2/3)throw Error();value.scale=x.scale;
   if(x.spec!=null){
    const sp=x.spec;
    if(!layouts182.includes(sp.layout)||sp.aspectRatio!=='3:4'||!['background','primaryInk','secondaryInk'].every(k=>/^#[0-9a-f]{6}$/i.test(sp.palette?.[k])))throw Error('spec');
    value.spec=sp
   }
   if(x.printIndex===1)number('readerFont',0,fontLabels.length-1,true)
  }else{
   for(const [key,,min,max] of typeFields)number(key,min,max);
   number('font',0,fontLabels.length-1,true);
   if(typeof x.indent!=='boolean')throw Error();value.indent=x.indent
  }
  return {name,value,...(typeof item.subtitle==='string'?{subtitle:item.subtitle.slice(0,100)}:{})}
 }
 function send(items){
  try{
   const pack={format:'shiye-template',version:1,kind,templates:items.map(clean)};
   const url=w.URL.createObjectURL(new w.Blob([JSON.stringify(pack,null,2)],{type:'application/json'})),a=d.createElement('a');
   a.download='拾页-'+title+'-'+(items.length===1?pack.templates[0].name.replace(/[\\/:*?"<>|]/g,'_'):'全部')+'.json';
   a.href=url;parent.append(a);a.click();a.remove();w.setTimeout(()=>w.URL.revokeObjectURL(url),60000)
  }catch{show('无法导出，请检查模板')}
 }
 function choose(){
  const f=d.createElement('input');f.type='file';f.accept='.json,application/json';f.hidden=true;parent.append(f);
  f.oncancel=()=>{f.remove();show()};
  f.onchange=async()=>{
   const file=f.files[0];f.remove();if(!file)return show();
   try{
    if(file.size>1048576)return show('请选择 1 MB 以内的模板');
    const pack=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
    if(!parent.isConnected)return;
    if(pack?.format!=='shiye-template'||pack.version!==1||!Array.isArray(pack.templates)||!pack.templates.length||pack.templates.length>1000)throw Error();
    if(pack.kind!==kind)return show(print?'请在阅读排版中导入阅读模板':'请在书摘中导入书摘模板');
    const items=pack.templates.map(clean),next=readAll(),before=next.length;
    const known=new Map(next.map(x=>[x.name,JSON.stringify(clean(x).value)]));
    let renamed=0,repaired=0;
    for(const item of items){
     const raw=item.name,value=JSON.stringify(item.value);let name=raw,n=2;
     if(item.value.spec&&known.has(raw)){
      const j=next.findIndex(t=>t.name===raw),old=next[j]?.value;
      if(old&&!old.spec&&old.style===item.value.style&&old.scale===item.value.scale&&old.printIndex===item.value.printIndex){
       next[j]=item;known.set(raw,value);repaired++;continue
      }
     }
     while(known.has(name)&&known.get(name)!==value){const suffix=' ('+(n++)+')';name=Array.from(raw).slice(0,32-suffix.length).join('');while(name.length+suffix.length>32)name=Array.from(name).slice(0,-1).join('');name+=suffix}
     if(known.has(name))continue;
     if(name!==raw)renamed++;
     known.set(name,value);next.push({...item,name})
    }
    const added=next.length-before;
    if(!added&&!repaired)return show('模板已存在');
    if(next.length>1000)return show('模板数量超过 1000 个');
    commit(next,(added?'已导入 '+added+' 个':'')+(repaired?' 已修复 '+repaired+' 个':'')+(renamed?' · 同名另存 '+renamed+' 个':''))
   }catch(e){show(e.message==='spec'?'该版式或配色暂不支持，未导入':'模板格式不正确，未导入')}
  };f.click()
 }
 const dlg=d.createElement('dialog');dlg.className='sheet18 tmpl181';dlg.setAttribute('aria-label',title);
 dlg.innerHTML='<div><strong>'+title+'</strong><button aria-label="关闭">×</button></div><div class="tmplNav"><button>＋ 保存当前</button><button>导入</button><button>导出</button></div><small role="status"></small><div class="tmplItems"></div>';
 const wrap=dlg.querySelector('.tmplItems');
 const leave=()=>{dlg.close();dlg.remove()};
 dlg.oncancel=leave;dlg.querySelector('button').onclick=leave;
 dlg.querySelector('small').textContent=notice;
 const [add,imp,exp]=dlg.querySelectorAll('.tmplNav button');
 add.onclick=()=>{leave();sheet18(parent,'保存模板',['保存'],(_,name)=>{
 if(!name)return show('请填写名称');
 const found=list.indexOf(name);if(found>=0&&!w.confirm('覆盖同名模板？'))return show();
 if(found<0&&arr.length>=1000)return show('模板数量已达上限');
 const item=clean({name,value:get()});if(found>=0)arr[found]=item;else arr.push(item);commit(arr,'已保存')
 },'')};
 imp.onclick=()=>{leave();choose()};
 exp.onclick=()=>{leave();sheet18(parent,'导出'+title,['当前排版',...(arr.length?['全部已保存',...list]:[])],i=>send(i===0?[{name:print?get().templateName||['随馆','旧书','折痕','朱砂','月相','雨线','票根','铅印','诗笺','山海'][get().style]:'阅读排版',value:get()}]:i===1?arr:[arr[i-2]]))};
 arr.forEach((x,i)=>{
  const line=d.createElement('div');
  line.innerHTML='<button><b></b><small></small></button><button aria-label="删除模板">'+svg('delete')+'</button>';
  const v=x.value;
  line.querySelector('b').textContent=x.name;
  line.querySelector('small').textContent=print?[v.spec?(x.subtitle||'自定义版式'):['随馆','旧书','折痕','朱砂','月相','雨线','票根','铅印','诗笺','山海'][v.style],v.printIndex===1?fontLabels[v.readerFont]:printLabels[v.printIndex],v.scale===1?'高清':'标准'].join(' · '):fontLabels[v.font]+' · '+v.size+' px';
  line.firstChild.onclick=()=>{leave();apply(v,x.name)};
  line.lastChild.onclick=()=>{if(w.confirm('删除「'+x.name+'」？')){leave();arr.splice(i,1);commit(arr,'已删除')}};
  wrap.append(line)
 });
 parent.append(dlg);dlg.showModal()
}

const fontFiles=[new URL("fonts/ZCOOLXiaoWei.woff2",import.meta.url).href,new URL("fonts/MaShanZheng.woff2",import.meta.url).href,new URL("fonts/LongCang.woff2",import.meta.url).href],packFaces=[];
const webType=['KingHwaOldSong','Huiwen-mincho','ChillKai','LXGW WenKai'],webId=[309,256,5,292],sheets=new Map();
const fontLabels=['跟随酒馆','宋体','黑体','楷体','仿宋','圆体','自定义','小薇体','马善政','龙藏体','京华老宋体','汇文明朝体','寒蝉正楷体','霞鹜文楷'];
const printLabels=['模板字体','阅读字体',...fontLabels.slice(7)];
function webFont(j,sample){
 const i=j-3;
 if(!sheets.has(i)){
  const link=d.createElement('link');link.rel='stylesheet';link.referrerPolicy='no-referrer';
  link.href='https://fontsapi.zeoseven.com/'+webId[i]+'/main/result.css';
  const ready=new Promise((resolve,reject)=>{
   const timer=w.setTimeout(()=>reject(Error()),12000);
   link.onload=()=>{w.clearTimeout(timer);resolve()};
   link.onerror=()=>{w.clearTimeout(timer);reject(Error())}
  }).catch(err=>{link.remove();sheets.delete(i);throw err});
  sheets.set(i,{link,ready});d.head.append(link)
 }
 return sheets.get(i).ready.then(async()=>{
  const text=Array.from(new Set('明'+(sample||''))).join('');
  let timer;
  try{const loaded=await Promise.race([d.fonts.load('32px "'+webType[i]+'"',text),new Promise((_,reject)=>{timer=w.setTimeout(()=>reject(Error()),20000)})]);if(!loaded.length)throw Error()}
  finally{w.clearTimeout(timer)}
 })
}
function showTypes(parent,current,choose,print=false){
 const panel=d.createElement('dialog');panel.className='syFaces';panel.setAttribute('aria-label','选择字体');
 const labels=print?printLabels:fontLabels;
 const sections=print?[['',[0,1]],['在线字体',[5,6,7,8]],['内置字体',[2,3,4]]]:[['在线字体',[10,11,12,13]],['本地字体',[7,8,9,6]],['系统字体',[0,1,2,3,4,5]]];
 panel.innerHTML='<header><strong>字体</strong><button aria-label="关闭">×</button></header>';
 const close=()=>{panel.close();panel.remove()};
 panel.querySelector('button').onclick=close;panel.oncancel=e=>{e.preventDefault();close()};
 for(const [group,items] of sections){
  if(group){const h=d.createElement('small');h.textContent=group;panel.append(h)}
  const grid=d.createElement('div');panel.append(grid);
  for(const k of items){
   const b=d.createElement('button');b.textContent=!print&&k===6?"＋ 导入字体":labels[k];b.dataset.face=k;b.setAttribute('aria-pressed',String(k===current));
   b.onclick=()=>{close();choose(k)};grid.append(b)
  }
 }
 panel.onclick=e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)close()}};
 parent.append(panel);panel.showModal()
}
 function ensureFont(j,sample){
  if(j>=3)return webFont(j,sample);
 
  if(!packFaces[j]){const f=new w.FontFace('ShiyePrint'+j,'url("'+fontFiles[j]+'")');packFaces[j]=f;d.fonts.add(f)}
  return packFaces[j].load()
 }
 const faces=['var(--font)','"Noto Serif CJK SC","Songti SC",SimSun,serif','"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif','"Kaiti SC",KaiTi,STKaiti,"AR PL UKai CN",serif','FangSong,STFangsong,"Songti SC",serif','"YouYuan","Yuanti SC",ui-rounded,sans-serif','"ShiyeLocal",var(--font)'];
faces.push(...fontFiles.map((_,j)=>"ShiyePrint"+j+",serif"));faces.push(...webType.map(n=>'"'+n+'",serif'));
 if(!read('facesV2',false)){if(cfg.type.font===10){cfg.type.font=0;save('prefs',cfg)}save('facesV2',true)}
 if(cfg.type.font>=7)ensureFont(cfg.type.font-7).catch(()=>toast("字体未加载"));let loadedFace,faceTicket=0;
function fontDB(file){
 return new Promise((resolve,reject)=>{
 const req=w.indexedDB.open('shiyereader-font',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('fonts');
 req.onerror=()=>reject(req.error);
 req.onsuccess=()=>{
 const db=req.result,tx=db.transaction('fonts',file?'readwrite':'readonly'),store=tx.objectStore('fonts');
 const op=file?store.put(file,'current'):store.get('current');
 tx.oncomplete=()=>{db.close();resolve(op.result)};tx.onabort=()=>{db.close();reject(tx.error)}
 }
 })
}
async function setLocal(file){
 const id=++faceTicket,restore=!file;
 try{
 file=file||await fontDB();
 if(!file||file.size>32*1024*1024)throw Error();
 const face=await new w.FontFace('ShiyeLocal',await file.arrayBuffer()).load();
 if(id!==faceTicket||!host.isConnected)return;
 if(loadedFace)d.fonts.delete(loadedFace);loadedFace=face;d.fonts.add(face);
 if($('#paper')&&!reader.hidden)reflow(()=>cfg.type.font=6);
 else{cfg.type.font=6;save('prefs',cfg)}
 if($('#drawer')?.dataset.mode==='type'&&!$('#drawer').hidden)drawer('type',true);
 if(!restore)try{await fontDB(file)}catch{toast('字体仅本次可用')}
 }catch{if(id===faceTicket){if(restore){cfg.type.font=0;typeStyle()}toast('请重新选择 32 MB 内的字体文件')}}
}
if(cfg.type.font===6)setLocal();
function typeStyle(){
 let t=cfg.type;
 for(let [k,v] of Object.entries({size:t.size+'px',leading:t.leading,gap:t.gap+'em',space:t.space+'px',margin:t.margin+'px',face:faces[t.font]||faces[0],indent:t.indent?'2em':'0'}))reader.style.setProperty('--rd-'+k,v)
}
function remember(){if(book>=0&&$('#paper'))positions.set(book,$('#paper').scrollTop)}
function exitRead(){
 if(book<0)return;remember();book=-1;reader.hidden=true;reader.innerHTML='';raiseHost(true);panel.hidden=false;
 rows();$('#rows').scrollTop=returnY;visibleBars()
}
let heldExcerpt=null;
function readRange(){
 const sel=root.getSelection?.()||w.getSelection(),box=$('#prose');
 if(!sel||!box||sel.isCollapsed)return '';
 if([sel.anchorNode,sel.focusNode].every(n=>n&&box.contains(n)))return sel.toString().trim();
 const r=sel.getComposedRanges?.({shadowRoots:[root]})?.[0];
 if(!r||!box.contains(r.startContainer)||!box.contains(r.endContainer))return '';
 const range=d.createRange();range.setStart(r.startContainer,r.startOffset);range.setEnd(r.endContainer,r.endOffset);return range.toString().trim()
}
function excerpt(){
 const src=Array.from(all('#prose p'),p=>p.textContent).join('\n').trim();
 if(!src||src==='没有提取到正文。')return toast('没有可导出的正文');
 const selected=readRange()||(heldExcerpt?.box===$('#prose')&&Date.now()-heldExcerpt.at<1600?heldExcerpt.text:'');
 heldExcerpt=null;
 let pickingFirst=!selected,initialText=selected;
  const origTitle=String(vault.items[book].note||'').slice(0,32);
 const card=d.createElement('dialog');card.id='excerpt';card.setAttribute('aria-label','书摘');
 card.innerHTML=`<div id="exhead"><button id="quit">关闭</button><strong>书摘</strong><button id="exHD">标准</button><button id="exChoose">选段</button><button id="editDraft">编辑</button></div>
 <div id="exview"><canvas aria-label="书摘预览"></canvas><button id="exitFull" hidden>返回</button></div>
 <div id="exedit" hidden><input aria-label="书摘标题" maxlength="32" placeholder="标题（选填）"><textarea aria-label="书摘正文" placeholder="填写书摘正文"></textarea><div id="exopts"><button id="resetDraft">还原选段</button><button id="cutDraft">仅保留选段</button></div></div>
 <div id="exPick" hidden><div><strong>点选段落</strong><button id="pickAll">全选</button></div><div id="partList"></div><button id="exApply"></button></div><div id="exStyles"></div><div id="exPair"><button id="printFont">字体<span></span>⌄</button><button id="custom18">我的模板</button></div><div id="exnav"><button aria-label="上一页">‹</button><span></span><button aria-label="下一页">›</button></div>
 <div id="exfoot"><a id="onePage" download>保存图片</a><button id="exShare">分享</button><button id="allPages">全部打包</button></div><small role="status"></small>`;
 reader.append(card);
 const el=q=>card.querySelector(q),title=el('input'),body=el('textarea'),one=el('#onePage'),zip=el('#allPages'),edit=el('#editDraft'),status=el('small');
 title.value=origTitle;body.value=selected||src;
 let page=0,pages=[],busySave=false,editing=false;
 const can=el('#exview canvas');let scale=2/3;
 const g=can.getContext('2d'),serif='"Noto Serif CJK SC","Songti SC","Source Han Serif SC",serif';
 const css=w.getComputedStyle(host),color=k=>css.getPropertyValue('--'+k).trim();
 const ink=color('ink'),bg=color('bg'),accent=color('ac'),muted=color('muted');
 const names=['随馆','旧书','折痕','朱砂','月相','雨线','票根','铅印','诗笺','山海'];
 let style=read('styleV2',[0,1,2,3,0,0,4,5][read('excerptStyle',0)]||0);
 if(!Number.isInteger(style)||!names[style])style=0;
 let paper,heads;
 const num=n=>String(n).padStart(2,'0');
 const palettes=[[bg,ink,accent],['#f5f2ea','#272520','#9b3428'],['#f1eee7','#25251f','#db462c'],['#94121c','#fff4db','#ffd1ad']];
 const graphemes=w.Intl?.Segmenter?new w.Intl.Segmenter('zh',{granularity:'grapheme'}):null;
 const chars=s=>graphemes?Array.from(graphemes.segment(s),a=>a.segment):Array.from(s);
 let printFace=serif,request=0;
 const face=(size,bold=false)=>(bold?'bold ':'')+size+'px '+printFace;
 function wrap(s,max,size,bold){
  g.font=face(size,bold);const out=[];let line='';
  for(const ch of chars(s)){
   if(line&&g.measureText(line+ch).width>max){
    if('，。！？、：；》」』”’…）,.!?'.includes(ch)&&g.measureText(line+ch).width<=max+size){line+=ch;continue}
    let last='《「『“‘（'.includes(line.slice(-1))&&line.length>1?line.slice(-1):'';
    out.push(last?line.slice(0,-1):line);line=last
   }line+=ch
  }if(line)out.push(line);return out
 }
  let spec=null,selectedName='';
 const variant=()=>layouts182.indexOf(spec?.layout);
 function compose182(paras){
  const n=variant(),sz=[45,49,50,53,47,64,47,43,42][n],width=[820,935,0,1120,1070,1120,0,1000,640][n];
  let top=[560,702,578,610,625,460,460,385,490][n],y=top,col=0;
  const step=Math.round(sz*[1.45,1.9,1.38,1.46,1.8,1.48,1.46,1.57,1.8][n]);
  function next(){pages.push([]);y=top;col=0}
  for(const s of paras){
   if(n===2||n===6){
    const units=chars(s);
    for(let j=0;j<units.length;j+=15){
     if(col===11)next();
     pages.at(-1).push({seq:units.slice(j,j+15),col:col++,sz,step})
    }
   }else{
    for(const line of wrap(s,width,sz,false)){
     if(y>[1650,1670,0,1640,1590,1660,0,1215,1570][n])next();
     pages.at(-1).push({line,y,sz});y+=step
    }
    y+=n===0?36:26
   }
  }
 }
 function art182(i,rows,title,put,rect){
  const n=variant(),p=spec.palette,A=p.primaryInk,B=p.secondaryInk,C=p.pageSurface||p.background;
  const mid='center',right='right',folio=num(i+1)+'   /   '+num(pages.length);
  const text=(s,x,y,z,m=1150,align='left',color=A,b=false)=>put(s,x,y,face(z,b),color,m,align);
  const latin=(s,x,y,z=28,a='left',c=B)=>put(s,x,y,z+'px Georgia,serif',c,750,a);
  const line=(x,y,l,c=B)=>rect(x,y,l,2,c);
  function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  const vertical=(s,x,y,z)=>chars(s).forEach((v,k)=>text(v,x,y+k*z*1.18,z,z,mid));
  let seed=217;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  g.save();g.textBaseline='alphabetic';rect(0,0,1440,1920,p.background);
  if(n===7){rect(44,44,1352,1832,C);rect(44,953,1352,14,p.background)}
  if([0,1,3,4,6,7].includes(n)){
   g.globalAlpha=.065;for(let j=0;j<22000;j++)rect(rand()*1440,rand()*1920,rand()*4+1,2,A);g.globalAlpha=1
  }
  const head=title||selectedName;
  if(n===0){
   latin('COLLECTION   /   ARCHIVE',120,157);latin('Nº   '+num(i+1),1310,157,30,right);
   line(120,200,1190);rect(110,245,1210,156,p.accentFill||'#dcdcd3');
   latin('TITLE',367,340,32,right);text(head,428,350,65,845,'left',A,true);
   latin('EXCERPT',367,560,32,right);rect(399,478,2,1210,B);line(120,1720,1190)
  }else if(n===1){
   vertical('拾頁抄錄',1185,150,36);rect(1110,115,2,396,B);latin('Chapter    '+num(i+1),190,205,46);
   text(head,185,439,97,860);line(190,552,125)
  }else if(n===2){
   for(let j=-4;j<=4;j++){const x=720+j*122,y=157+9*j*j;dot(x,y,39,A);if(j)dot(x+Math.sign(j)*(5-Math.abs(j))*17,y,39,C)}
   text(head,720,410,68,1050,mid);line(665,468,110)
  }else if(n===3){
   latin('VOICES   FROM   ELSEWHERE',120,140);text(head,1310,295,110,1160,right,A,true);
   for(let j=0;j<193;j++){const h=10+Math.abs(Math.sin(j*.064)*Math.cos(j*.027))*165*rand();rect(124+j*6.2,423-h/2,3,h,A)}
   line(120,1710,1200)
  }else if(n===4){
   for(let j=0;j<36;j++){g.save();g.translate(720,276);g.rotate(j*Math.PI/18);g.strokeStyle=A;g.lineWidth=4;g.beginPath();g.ellipse(0,-73,22,88,0,0,7);g.stroke();g.restore()}
   text(head,720,517,52,1100,mid);latin('WOODCUT',720,1700,28,mid)
  }else if(n===5){
   latin('ULTRAMARINE',126,140,36);line(120,192,1190);text(head,120,326,74,1150);
   rect(120,1762,48,15,A)
  }else if(n===6){
   rect(1210,132,93,93,p.sealRed||'#b33121');text('拾',1256,200,54,74,mid,C);
   text(head,1100,241,79,950,right);line(149,319,1150);vertical('摘錄',1260,451,31)
  }else if(n===7){
   for(const base of [950,1876])for(let k=0;k<3;k++){
    g.globalAlpha=.12+k*.21;g.beginPath();g.moveTo(44,base);
    for(let x=44;x<=1396;x+=4)g.lineTo(x,base-20-(.5+.5*Math.sin(x/128+k*2))*(135-k*30)-rand()*15);
    g.lineTo(1396,base);g.closePath();g.fillStyle=A;g.fill()
   }g.globalAlpha=1;latin('I   /   LANDSCAPE',132,160);text(head,720,270,58,1120,mid);
   latin('II   /   LANDSCAPE',132,1060)
  }else{
   dot(1130,243,87,p.jadeCircle||'#5cb896');
   const seq=chars(head),z=Math.min(157,1000/Math.min(8,seq.length));
   for(let j=0;j<Math.min(8,seq.length);j++)text(seq[j],215,318+j*z*1.12,z,208,mid,A,true);
   if(seq.length>8)text(head,980,396,45,650,mid);
   for(let k=0;k<18;k++){g.globalAlpha=.06;g.fillStyle=A;g.beginPath();g.ellipse(295+rand()*120,1480+rand()*100,235,89,-.44,0,7);g.fill()}
   g.globalAlpha=1;g.strokeStyle=A;g.lineWidth=4;g.beginPath();g.moveTo(485,1465);g.quadraticCurveTo(320,1540,365,1800);g.stroke()
  }
  for(const r of rows){
   if(r.seq){r.seq.forEach((ch,k)=>text(ch,(n===2?1195:1140)-r.col*92,(n===2?586:460)+k*r.step,r.sz,r.sz,mid));continue}
   const x=[440,196,0,120,720,120,0,720,622][n],m=[838,992,0,1190,1130,1190,0,1120,685][n];
   const yy=n===7&&r.y>=730?r.y+415:r.y;
   text(r.line,x,yy,r.sz,m,n===4||n===7?mid:'left')
  }
  latin(folio,1300,n===7?1060:1790,28,right,B);
  g.restore()
 }

 function zlayout(paras){
  const n=style-4;
  const width=[1170,930][n],top=[830,610][n],end=[1710,1640][n];
  let y=top,col=0;
  const short=chars(paras.join('').slice(0,140)).length<68;
  for(const [k,p] of paras.entries()){
   const sz=[short?71:55,short?80:59][n];
   const step=Math.round(sz*[1.52,1.56][n]);
   for(const s of wrap(p,width,sz,false)){
    if(y>end){pages.push([]);y=top}
    pages[pages.length-1].push({s,col,y,sz,k});y+=step
   }y+=46
  }
 }
 function zpaint(i,rows,head,folio,put,rect){
  const n=style-4,c=['#382472','#542991'][n],bg=['#f2f0f1','#f4f2f0'][n];
  let seed=499;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const txt=(s,x,y,size,max=1180,align='left',color=c)=>put(s,x,y,face(size),color,max,align);
  const line=(x,y,X,Y,t=2,color=c)=>{g.strokeStyle=color;g.lineWidth=t;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()};
  const dot=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
  const v=(s,x,y,max,h)=>{const a=chars(s),t=Math.min(max,h/Math.max(a.length,1));a.forEach((ch,j)=>txt(ch,x,y+t*j,t*.91,t,'center'))};
  g.save();rect(0,0,1440,1920,bg);
  if(n===0){
   dot(930,416,313,'#d1c9e3');
   for(let j=0;j<6800;j++){let a=rand()*6.283,r=312*Math.sqrt(rand()),x=Math.cos(a)*r,y=Math.sin(a)*r;
    g.globalAlpha=.19*rand();dot(x+930,y+416,rand()*9,Math.sin(x/52+Math.cos(y/23))+Math.cos(y/63)+x/165>.65?c:'#fff')}
   g.globalAlpha=1;put(num(i+1),106,230,'154px Georgia,serif',c);txt(head,108,530,136,1170);
   for(let j=0;j<5;j++){dot(138+j*87,668,24,c);if(j)dot(138+j*87+35-j*8,668,24,bg)}
  }
  if(n===1){
   for(let j=0;j<4;j++){g.strokeStyle=c;g.globalAlpha=.68-j*.14;g.lineWidth=2;g.beginPath();g.moveTo(-60,135+j*46);g.bezierCurveTo(590,790,280,-480,470+j*37,545);g.bezierCurveTo(590,900,10,1370,390+j*11,1550);g.stroke()}
   g.globalAlpha=1;
   for(let j=0;j<3;j++){g.save();g.translate(220+j*29,770+150*j);g.fillStyle='#9675bb';g.beginPath();g.moveTo(0,-61);g.bezierCurveTo(-97,76,97,76,0,-61);g.fill();g.restore()}
   txt(head,1330,335,196,824,'right');line(715,425,1330,425)
  }
  for(let j=0;j<23000;j++){rect(rand()*1440,rand()*1920,rand()*10+1,rand()*2+.5,j%2?'#ffffff31':'#3c231015')}
  if(n<2)for(let j=0;j<23;j++){
   const x=rand()*1440,y=rand()*1920;g.beginPath();g.moveTo(x,y);g.lineTo(x+236,y-450);g.lineTo(x+75,y-95);g.fillStyle='#67508208';g.fill()
  }
  const shift=pages.length===1?Math.min(255,Math.max(0,(1600-rows[rows.length-1].y)*.4)):0;
  for(const r of rows){
   const x=[110,1320][n];
   txt(r.s,x,r.y+([0,1,4].includes(n)?shift:0),r.sz,[1210,975][n],n===1?'right':'left')
  }
  put('拾  頁',104,1820,face(33),c);
  put(folio,1330,1820,'34px Georgia,serif',c,364,'right');g.restore()
 }
 function typeset(paras){
  const n=style-6,short=body.value.trim().length<65;
  const width=[734,1224,1190,782][n],end=[1630,1860,1480,1600][n];
  let y=[885,headTop(),765,1110][n];
  function headTop(){return title.value.trim()?430:245}
  for(const [k,p] of paras.entries()){
   const sz=[short?57:47,46,short?88:59,k===0?55:41][n];
   const leading=Math.round(sz*[1.55,1.46,1.35,1.47][n]);
   let text=p;
   if(n===1)text='　　'+p;
   const saved=printFace;if(n===3&&printIndex===0)printFace=serif;const lines=wrap(text,width,sz,false);printFace=saved;
   for(const [j,s] of lines.entries()){
    if(y>end||(j===0&&lines.length>1&&y+leading>end&&pages[pages.length-1].length)){
     pages.push([]);y=[790,216,570,340][n]
    }
    pages[pages.length-1].push({s,y,sz,k});y+=leading
   }
   y+=[18,46,short?0:28,k===0?55:28][n]
  }
 }
 function renderPage(i,rows,title,put,rect){
  const n=style-6,ink=['#204f8b','#262421','#1e2583','#161719'][n],folio=num(i+1)+'  /  '+num(pages.length);
  const label=(s,x,y,size,width=1190,align='left',f=face(size),c=ink)=>put(s,x,y,f,c,width,align);
  const latin=(s,x,y,size,width,align)=>label(s,x,y,size,width,align,size+'px Georgia,serif');
  const line=(x,y,X,Y,t=2,c=ink)=>{g.beginPath();g.lineWidth=t;g.strokeStyle=c;g.moveTo(x,y);g.lineTo(X,Y);g.stroke()};
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()};
  let seed=1288;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const paper=(h)=>{for(let j=0;j<29000;j++)rect(1440*rand(),h*rand(),1+rand()*6,rand()*2+.5,j%2?'#6246320b':'#ffffff44')};
  g.save();g.textBaseline='alphabetic';
  if(n===0){
   const b=g.createLinearGradient(0,0,0,2400);b.addColorStop(0,'#404d86');b.addColorStop(1,'#292934');
   rect(0,0,1440,2400,b);rect(252,84,936,2232,'#f8f5e9');
   for(let j=0;j<10;j++)for(const y of [84,2316])dot(299+j*93.6,y,30,b);
   for(const x of [252,1188])dot(x,1850,33,b);
   for(let j=0;j<22;j++)dot(310+j*39,1850,6,'#3e3832');
   label('拾 页   |   '+num(i+1),329,196,25);
   const heading=chars(title);if(heading.length>13){const mid=Math.ceil(heading.length/2);label(heading.slice(0,mid).join(''),325,314,66,777);label(heading.slice(mid).join(''),325,414,66,777)}else label(title,325,370,110,777);
   latin('A moment in time.',330,539,35,760);line(330,585,1108,585,1,'#8599b2');
   g.save();g.translate(363,657);g.rotate(-.14);
   for(let j=0;j<4;j++){
    g.rotate(Math.PI/2);g.beginPath();g.moveTo(0,0);g.lineTo(0,-80);g.quadraticCurveTo(6,-5,69,0);g.fillStyle=['#777a86','#f4f3ef','#878997','#fff'][j];g.strokeStyle='#56565c';g.lineWidth=2;g.fill();g.stroke()
   }g.restore();
   const gap=Math.max(0,Math.min(155,(1420-rows[rows.length-1].y)*.45));
   for(const r of rows)label(r.s,329,r.y+gap,r.sz,785);
   g.save();g.translate(910,1704);const k=Math.min(.59,(1680-rows[rows.length-1].y-gap)/345);g.scale(k,k);
   function coral(x,y,a,l,t){
    const X=x+Math.sin(a)*l,Y=y-Math.cos(a)*l;
    g.lineCap='round';line(x,y,X,Y,t+9,'#fff');line(x,y,X,Y,t,'#b5b1ae');line(x-4,y,X-4,Y,t*.55,'#dedbd4');
    if(t>10){coral(X,Y,a-.21-rand()*.48,l*.77,t*.69);coral(X,Y,a+.18+rand()*.56,l*.8,t*.73)}
   }
   for(let j=-1;j<=1;j++)coral(j*24,0,j*.78,108,43);g.restore();
   g.save();g.translate(431,1810);g.rotate(-.23);g.strokeStyle='#343331';g.lineWidth=5;
   for(const R of [76,102]){g.beginPath();g.arc(0,0,R,0,7);g.stroke()}
   g.stroke(new w.Path2D('M-65 0 L-42 -14 L-50 -57 L-27 -57 L5 -16 L75 -8 L98 1 L75 11 L4 14 L-25 55 L-47 55 L-43 14 Z'));g.restore();
   latin('ADMIT ONE',328,1968,49,376);label('一场日常的放映',330,2030,26);
   latin('ROW  '+num(i+1)+'    /    SEAT  '+num(pages.length),330,2110,23,370);
   latin('NO.  '+String(vault.items[book].n).padStart(6,'0'),330,2222,27,390);
   for(let x=792;x<1100;){const t=2+Math.floor(rand()*7);rect(x,1930,t,242,ink);x+=t+3+rand()*6}
  }else if(n===1){
   rect(0,0,1440,2034,'#f7f6f3');
   g.save();g.translate(1440,0);g.scale(-1,1);g.globalAlpha=.032;
   for(let j=0;j<28;j++)label(rows[j%rows.length].s,80,86+j*71,46,1260);
   g.restore();paper(2034);
   if(!i){if(title)label(title,96,168,89,1240,'left',face(89,true));line(649,title?270:99,791,title?270:99,3);latin('1',186,title?351:172,54,120)}
   else{label(title,98,101,31,1100);line(98,133,1342,133,1)}
   for(const r of rows)label(r.s,96,r.y,46,1250);
   latin(String(i+1),720,1967,33,200,'center')
  }else if(n===2){
   rect(0,0,1440,1920,'#f4f1ed');
   g.save();g.translate(405,-76);g.rotate(.42);g.scale(1,.32);
   for(let j=0;j<6;j++){const x=j*344-600,y=140+Math.sin(j*1.8)*350;const grad=g.createRadialGradient(x,y,40,x,y,710);grad.addColorStop(0,'#63575132');grad.addColorStop(1,'#69564900');dot(x,y,712,grad)}
   g.restore();paper(1920);
   latin('NOTHING',96,141,76,374);line(488,116,826,116,1);latin('BUT POETRY',1340,141,76,487,'right');
   label('拾 页    /    诗 笺',100,213,33);label(title,1340,361,53,1180,'right');
   const y=i?459:619;latin('Fragments of a day',98,y,31,380);line(396,y-9,1150,y-9,1);latin('NO. '+num(i+1),1340,y,32,168,'right');
   for(const r of rows)label(r.s,91,r.y,r.sz,1256);
   g.save();g.globalAlpha=.12;dot(278,1746,131,'#5457d7');label('詩',-42,1900,359,500);g.restore();
   label('拾  页   ·   '+folio,1335,1760,32,490,'right');latin('COLLECTED VERSES',1335,1816,34,570,'right');rect(1282,1860,53,11,ink)
  }else{
   rect(0,0,1440,1920,'#e7e6e4');
   const vertical=(s,x,y,sz)=>chars(s).forEach((a,j)=>label(a,x,y+j*sz,sz*.91,sz*1.18,'center',''+sz*.91+'px '+serif));
   if(!i){
    vertical('拾页',420,330,34);line(420,395,420,649,2);vertical('随笔集',420,712,34);
    const seq=chars(title),cols=Math.max(1,Math.ceil(seq.length/8)),per=Math.ceil(seq.length/cols),step=Math.min(184,792/Math.max(1,per),470/cols);
    seq.forEach((ch,j)=>label(ch,823+(cols-1)*step*.56-Math.floor(j/per)*step*1.12,197+step*(1+j%per),step,step*1.2,'center'));
   }else label(title,379,183,55,800);
   for(const r of rows)label(r.s,380,r.y,r.sz,827,'left',printIndex===0?r.sz+'px '+serif:face(r.sz));
   latin('F i e l d   N o t e s',380,1740,34,502);latin(folio,380,1803,29,360)
  }
  g.restore()
 }
 function layout(){
  const paras=body.value.split(/\n+/).map(p=>p.trim()).filter(Boolean);
  pages=[[]];page=0;
  if(spec){can.width=1440*scale;can.height=1920*scale;g.scale(scale,scale);return compose182(paras)}
  const vertical=style===2,large=style===3;
  can.width=1440*scale;can.height=(vertical||style===6?2400:style===7?2034:1920)*scale;g.scale(scale,scale);
  if(style>=6)return typeset(paras);
  if(style>=4)return zlayout(paras);
  heads=wrap(title.value.trim(),1100,large?100:76,true);
  if(vertical){
   for(const p of paras){
    const seq=chars(p);
    for(let j=0;j<seq.length;j+=26){
     if(pages[pages.length-1].length===8)pages.push([]);
     pages[pages.length-1].push({seq:seq.slice(j,j+26),start:j===0})
    }
   }
  }else{
   let y=style===1?220:270;
   if(heads.length)y+=heads.length*(large?134:104)+56;
   for(let k=0;k<paras.length;k++){
    const emph=large&&k%3===0,sz=emph?72:style===1?51:54,step=Math.round(sz*(large?1.48:1.72));
    const lines=wrap(paras[k],large?925:1088,sz,emph);
    for(let j=0;j<lines.length;j++){
     if((y>1680||j===0&&lines.length>1&&y+step>1680)&&pages[pages.length-1].length){pages.push([]);y=250}
     pages[pages.length-1].push({s:lines[j],k,y,sz,emph});y+=step
    }y+=style===1?24:42
   }
  }
  paper=null
 }
 function draw(i){
  const [bgc,fg,ac]=palettes[style]||palettes[0],H=style===2?2400:1920,rows=pages[i],head=title.value.trim(),bold=style===3;
  const put=(s,x,y,font,c,max=1180,align='left')=>{g.textAlign=align;g.fillStyle=c;g.font=font;g.fillText(s,x,y,max)};
  const rect=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)};
  const rule=(x,y,width)=>{g.globalAlpha=.35;rect(x,y,width,2,fg);g.globalAlpha=1};
  if(spec)return art182(i,rows,head,put,rect);if(style>=6)return renderPage(i,rows,head,put,rect);
  if(style>=4)return zpaint(i,rows,head,num(i+1)+"   /   "+num(pages.length),put,rect);
  if(!paper){
   rect(0,0,1440,H,bgc);
   if(style){
    let seed=3822;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    g.globalAlpha=.085;for(let n=0;n<6400;n++)rect(rand()*1440,rand()*H,1+rand()*8,1,fg);g.globalAlpha=1;
   }
  }
  const folio=num(i+1)+'   /   '+num(pages.length);
  if(style===2){
   const vertical=(str,x,y,sz,c,step)=>{for(let ch of str){const map={'，':'︐','。':'︒','「':'﹁','」':'﹂','！':'︕','？':'︖','、':'︑','：':'︓','《':'︽','》':'︾'};put(map[ch]||ch,x,y,face(sz),c,sz*1.18,'center');y+=step}};
   rect(1195,0,4,2070,fg+'40');rect(1134,246,124,216,ac);
   vertical(['拾','页'],1196,328,42,'#fff8ea',64);
   if(head)vertical(chars(head),1288,536,43,fg,52);
   const start=rows.length<5?895:1065;
   rows.forEach((r,j)=>vertical(r.seq,start-j*122,352+(r.start?[0,166,74][j%3]:0),51,fg,62));
   put('拾 頁   /   '+folio,108,2250,'32px monospace',fg);
   return
  }
  if(bold){
   g.globalAlpha=.092;
   const ghost=chars(head||rows[0].s).filter(c=>/[\p{L}\p{N}]/u.test(c)).slice(0,4);
   ghost.forEach((c,j)=>put(c,j%2?800:-60,535+j*421,face(630,true),fg,730));g.globalAlpha=1;
   put('拾 頁    /    抄 錄',120,122,'32px '+serif,ac);rule(560,112,740)
  }else if(style===0){
   put('拾   页     /     书   摘',150,143,face(36),ac);rule(150,190,1140);
   g.fillStyle=ac;g.beginPath();g.moveTo(1195,0);g.lineTo(1275,0);g.lineTo(1275,150);g.lineTo(1235,120);g.lineTo(1195,150);g.fill()
  }else{
   g.globalAlpha=.036;for(let j=0;j<rows.length;j++)put(rows[j].s,100,245+j*108,face(52),fg);g.globalAlpha=1;
   rect(1214,104,90,90,ac);put('摘',1259,168,face(48),'#fff9ec',80,'center')
  }
  const shift=pages.length===1?Math.max(0,(1670-rows[rows.length-1].y)*(style===1?.14:.37)):0;
  if(!i){
   const x=140,top=style===1?195:245;
   heads.forEach((s,j)=>put(s,x,top+j*(bold?134:104)+shift,face(bold?100:76,true),style===1?fg:ac,1170));
   if(style===1&&heads.length)rect(145,top+shift+heads.length*104-42,96,3,fg)
  }
  for(const r of rows){
   const x=bold?[120,330,208][r.k%3]:150;
   put(r.s,x,r.y+shift,face(r.sz,r.emph),fg,1340-x)
  }
  if(!bold)rule(145,1775,1150);
  put(style===1?'拾 頁':'✦',145,1850,face(32),ac);
  put(folio,1290,1850,'34px Georgia,serif',fg,350,'right')
 }
 const picker=el('#exPick'),styles=el('#exStyles'),share=el('#exShare'),pick=el('#exChoose');
 let chosen=new Set(),parts=[],lastText=null,currentFile;
 let revision=0,picURL='',running=false;
 const view=el('#exview');
 function closeFull(){
  view.classList.remove('full');
 }
 function full(){
  if(busySave)return;if(view.classList.contains('full'))return closeFull();
  view.classList.add('full');
 }
 view.onclick=full;
 function encode(done){
  let ended=false;
  const finish=b=>{if(!ended){ended=true;w.clearTimeout(timer);done(b)}};
  const fallback=()=>{
   if(ended)return;
   try{
    const s=w.atob(can.toDataURL('image/png').split(',')[1]),arr=new Uint8Array(s.length);
    for(let j=0;j<s.length;j++)arr[j]=s.charCodeAt(j);
    finish(new w.Blob([arr],{type:'image/png'}))
   }catch{finish(null)}
  };
  const timer=w.setTimeout(fallback,4500);
  try{can.toBlob(b=>b&&b.size?finish(b):fallback(),'image/png')}catch{fallback()}
 }
 function renderBlob(){
  ++revision;one.removeAttribute('href');currentFile=null;closeFull();
  if(running)return;
  running=true;const ticket=revision;
  status.textContent='正在排版…';
  styles.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(b.dataset.saved?b.dataset.saved===selectedName:!selectedName&&i===style)));
  const active=styles.querySelector('.extra182 [aria-pressed=true]');if(active)active.parentNode.scrollLeft=active.offsetLeft-10;
  try{
   draw(page);
   encode(blob=>{
    running=false;if(!card.isConnected)return;
    if(ticket!==revision){if(!zip.disabled&&!busySave&&!editing&&picker.hidden)preview();return}
    if(!blob){status.textContent='PNG 生成失败，可点图全屏截图';return}
    if(picURL)w.URL.revokeObjectURL(picURL);
    picURL='';
    try{picURL=w.URL.createObjectURL(blob)}catch{}
    one.href=picURL||'#';one.download='拾页-'+(selectedName||names[style]).replace(/[\\/:*?"<>|]/g,'_')+'-'+num(page+1)+'.png';
    currentFile=blob;status.textContent='';
    share.textContent=w.navigator.share?'分享':w.navigator.clipboard?.write&&w.ClipboardItem?'复制图片':'原图';
   })
  }catch{running=false;status.textContent='排版失败，请切换标准尺寸'}
 }
 el('#exHD').onclick=e=>{if(busySave)return;scale=scale===1?2/3:1;e.currentTarget.textContent=scale===1?'高清':'标准';const n=page;layout();page=n;preview()};
 function deliver(url,name){
  const a=d.createElement('a');a.href=url;a.download=name;
  a.click()
 }
 one.onclick=e=>{
  e.preventDefault();
  if(busySave||!currentFile||fast18('picture'))return;
  try{
   deliver(picURL||can.toDataURL('image/png'),one.download);
   status.textContent='请查看系统保存提示'
  }catch{status.textContent='无法下载，请使用分享或复制'}
 };
 view.oncontextmenu=e=>{e.preventDefault();if(currentFile)one.click()};
 share.onclick=async()=>{
  if(busySave||!currentFile||fast18('picture'))return;
  const blob=currentFile;
  try{
   if(w.navigator.share){
    const data={files:[new w.File([blob],one.download,{type:'image/png'})]};
    if(!w.navigator.canShare||w.navigator.canShare(data))return await w.navigator.share(data)
   }
   if(w.navigator.clipboard?.write&&w.ClipboardItem){
    await w.navigator.clipboard.write([new w.ClipboardItem({'image/png':blob})]);status.textContent='已复制图片';return
   }
  }catch(err){if(err.name==='AbortError')return}
  status.textContent='长按图片可下载';full()
 };
 const fontBox=el('#printFont');
 let readerFont=cfg.type.font,printIndex=read('printV2',Math.min(4,read('printChoice',0))===read('printChoice',0)?read('printChoice',0):0);
 function labelFont(){fontBox.querySelector('span').textContent=printLabels[printIndex]}
 el('#custom18').onclick=()=>{if(!busySave)presets18(card,'print',()=>({style,printIndex,scale,readerFont,spec,templateName:selectedName}),apply182)};
 function apply182(x,name){spec=x.spec||null;selectedName=name;
 style=x.style;printIndex=x.printIndex;readerFont=x.readerFont??cfg.type.font;scale=x.scale;el('#exHD').textContent=scale===1?'高清':'标准';labelFont();save('styleV2',style);save('printV2',printIndex);refreshPrint()
 }
 labelFont();fontBox.onclick=()=>showTypes(card,printIndex,k=>{readerFont=cfg.type.font;printIndex=k;labelFont();save('printV2',k);refreshPrint()},true);
 async function refreshPrint(){
  const id=++request,k=printIndex;
  const j=k===1?readerFont-7:k>=2?k-2:spec?-1:([0,2,-1,3,-1,2][style-4]??-1);
  one.removeAttribute('href');currentFile=null;++revision;
  zip.disabled=true;el('#exHD').disabled=true;el('#exnav').hidden=true;
  printFace=spec&&k===0&&[0,7].includes(variant())?'Inter, "Noto Sans CJK SC", sans-serif':serif;
  try{
   if(j>=0){status.textContent='正在载入字体…';await ensureFont(j,title.value+body.value+"拾頁抄錄书摘");if(id!==request)return;printFace=faces[j+7]}
   else if(k===1)printFace=faces[readerFont].replace('var(--font)',w.getComputedStyle(host).getPropertyValue('--font').trim()||'serif')
  }catch{if(id===request)toast('字体未加载，已使用默认字体')}
  if(id!==request||!card.isConnected)return;
  zip.disabled=false;el('#exHD').disabled=false;
  layout();preview()
 }
 names.forEach((n,i)=>{
  const b=d.createElement('button');b.textContent=n;b.onclick=()=>{if(busySave)return;spec=null;selectedName='';style=i;save('styleV2',style);refreshPrint()};styles.append(b)
 });
 function updateStrip(){
  styles.querySelector('.extra182')?.remove();
  const items=read('saved18print',[]);if(!items.length)return;
  const strip=d.createElement('div');strip.className='extra182';
  for(const item of items){
   const b=d.createElement('button');b.type='button';b.dataset.saved=item.name;b.textContent=item.name;
   b.setAttribute('aria-pressed',String(selectedName===item.name));b.onclick=()=>{if(!busySave)apply182(item.value,item.name)};
   strip.append(b)
  }
  styles.append(strip)
 }
 updateStrip();card.addEventListener('presets182',updateStrip);
 function showActions(){
  el("#exHD").hidden=el('#exPair').hidden=styles.hidden=editing||!picker.hidden;pick.hidden=editing||!picker.hidden;
  share.hidden=editing||!picker.hidden;
 }
 function count(){
  el('#exApply').textContent='生成书摘 · '+chosen.size+' 段';
  el('#exApply').disabled=!chosen.size;
  el('#pickAll').textContent=chosen.size===parts.length?'清空':'全选';
  picker.querySelectorAll('.part').forEach((b,i)=>b.setAttribute('aria-pressed',String(chosen.has(i))))
 }
 function endPick(apply){
  if(pickingFirst&&!apply){card.close();card.remove();return}
  if(apply&&!chosen.size)return;
  if(apply){
   body.value=parts.filter((_,i)=>chosen.has(i)).join('\n');lastText=body.value;if(pickingFirst)initialText=body.value;pickingFirst=false
  }
  picker.hidden=true;edit.hidden=false;el('#quit').textContent='关闭';mode(false)
 }
 pick.onclick=()=>{
  if(busySave)return;
  if(lastText!==body.value){
   parts=body.value.split(/\n+/).map(p=>p.trim()).filter(Boolean);
   chosen.clear();lastText=body.value
  }
  ++revision;++request;clearTimeout(previewTimer);can.width=0;currentFile=null;if(picURL){w.URL.revokeObjectURL(picURL);picURL=''}picker.hidden=false;edit.hidden=true;el('#quit').textContent='返回';
  el('#exview').hidden=el('#exnav').hidden=el('#exfoot').hidden=true;
  showActions();status.textContent='';
  const list=el('#partList');list.replaceChildren();
  parts.forEach((p,i)=>{
   const b=d.createElement('button');b.className='part';b.textContent=p;
   b.onclick=()=>{if(chosen.has(i))chosen.delete(i);else chosen.add(i);count()};list.append(b)
  });count();list.scrollTop=0
 };
 el('#pickAll').onclick=()=>{chosen=chosen.size===parts.length?new Set():new Set(parts.keys());count()};
 el('#exApply').onclick=()=>endPick(true);
 let previewTimer;
 function preview(){
  clearTimeout(previewTimer);++revision;currentFile=null;one.removeAttribute('href');
  if(picURL){w.URL.revokeObjectURL(picURL);picURL=''}
  previewTimer=setTimeout(()=>{if(card.isConnected&&!editing&&picker.hidden&&!busySave&&!zip.disabled)renderBlob()},100);
  el('#exnav span').textContent=(page+1)+' / '+pages.length;
  el('#exnav button').disabled=page===0;el('#exnav button:last-child').disabled=page===pages.length-1;
  el('#exnav').hidden=zip.hidden=pages.length<2;one.textContent=zip.hidden?'保存图片':'保存本页'
 }
 function mode(on){
  if(busySave)return;
  if(!on&&!body.value.trim()){status.textContent='请填写正文';body.focus();return}
  editing=on;showActions();status.textContent='';edit.textContent=on?'预览':'编辑';
  el('#exedit').hidden=!on;el('#exview').hidden=el('#exfoot').hidden=el('#exnav').hidden=on;
  if(on){++revision;++request;clearTimeout(previewTimer);can.width=0;currentFile=null;if(picURL){w.URL.revokeObjectURL(picURL);picURL=''}body.focus()}else{refreshPrint()}
 }
 function quit(){if(view.classList.contains('full'))return closeFull();if(!picker.hidden)return endPick(false);
  if(busySave)return;
  if((title.value!==origTitle||body.value!==initialText)&&!w.confirm('关闭后将丢弃书摘草稿，确定关闭？'))return;
  clearTimeout(previewTimer);++revision;if(picURL)w.URL.revokeObjectURL(picURL);can.width=0;card.close();card.remove()
 }
 card.release18=()=>{clearTimeout(previewTimer);++revision;++request;if(picURL)w.URL.revokeObjectURL(picURL);can.width=0};card.oncancel=e=>{e.preventDefault();quit()};
 el('#quit').onclick=quit;edit.onclick=()=>mode(!editing);
 el('#cutDraft').onclick=()=>{const part=body.value.slice(body.selectionStart,body.selectionEnd).trim();if(!part){status.textContent='请先在编辑框内选中文字';return}body.value=part;status.textContent=''};
 el('#resetDraft').onclick=()=>{if(w.confirm('还原最初摘录和标题？')){body.value=initialText;title.value=origTitle;status.textContent=''}};
 el('#exnav button').onclick=()=>{if(!busySave&&page>0){page--;preview()}};
 el('#exnav button:last-child').onclick=()=>{if(!busySave&&page+1<pages.length){page++;preview()}};
 async function savePic(multi){
  if(busySave||running||fast18('zip'))return;
  fontBox.disabled=true;busySave=true;status.textContent='正在生成…';
  try{
   const png=()=>new Promise((resolve,reject)=>can.toBlob(b=>b?resolve(b):reject(),'image/png'));
   let file;
   if(multi){
    const parts=[],dir=[];let offset=0,size=0;
    const u16=n=>new Uint8Array([n,n>>>8]),u32=n=>new Uint8Array([n,n>>>8,n>>>16,n>>>24]);
    for(let i=0;i<pages.length;i++){
     if(!card.isConnected)return;
     if(offset>32000000){status.textContent="文件太大，请逐页保存";return}
     status.textContent='正在打包 '+(i+1)+' / '+pages.length;
     draw(i);const b=await png(),bytes=new Uint8Array(await b.arrayBuffer());
     let crc=-1;for(const v of bytes){crc^=v;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
     const name=new TextEncoder().encode('page-'+String(i+1).padStart(3,'0')+'.png');
     const shared=[u16(20),u16(0),u16(0),u16(0),u16(33),u32(~crc),u32(b.size),u32(b.size),u16(name.length),u16(0)];
     parts.push(u32(0x04034b50),...shared,name,b);
     dir.push(u32(0x02014b50),u16(20),...shared,u16(0),u16(0),u16(0),u32(0),u32(offset),name);
     offset+=30+name.length+b.size;size+=46+name.length
    }
    file=new w.Blob([...parts,...dir,u32(0x06054b50),u16(0),u16(0),u16(pages.length),u16(pages.length),u32(size),u32(offset),u16(0)],{type:'application/zip'})
   }else{draw(page);file=await png()}
   if(!card.isConnected)return;
   const url=w.URL.createObjectURL(file),a=d.createElement('a');a.href=url;a.download='拾页-书摘'+(multi?'.zip':'-'+(page+1)+'.png');a.textContent='下载 ZIP';a.onclick=e=>{e.preventDefault();deliver(url,a.download)};status.replaceChildren(a);deliver(url,a.download);w.setTimeout(()=>w.URL.revokeObjectURL(url),180000)
  }catch{status.textContent='导出失败，请长按预览图保存'}finally{busySave=false;fontBox.disabled=false;if(card.isConnected)draw(page)}
 }
 zip.onclick=()=>savePic(true);
 card.showModal();if(pickingFirst)pick.onclick();else mode(false)
}
function openBook(n){
 if(!vault.items[n])return;
 if(book<0)returnY=$('#rows').scrollTop;else remember();
 raiseHost(true);
 let index=ids.indexOf(n),m=vault.items[n];book=n;reader.hidden=false;panel.hidden=true;$('#bars').hidden=true;
 reader.innerHTML='<div id="rhead">'+btn('library','收藏','prev')+'<span>'+esc(m.role+' · '+m.name)+'　/　#'+m.n+'</span>'+'<button title="导出书摘" aria-label="导出书摘" data-k="excerpt"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="1.5"/><path d="m4 18 5-5 3 3 4-5 5 6"/></svg></button>'+btn('type','Aa','')+btn('more','•••','')+'</div><div id="paper" tabindex="0"><div id="leaf"><small>第 '+m.n+' 楼</small><h2>'+esc(m.note||m.name)+'</h2><div id="prose">'+(plain(m)||'没有提取到正文。').split('\n').map(x=>'<p>'+esc(x)+'</p>').join('')+'</div></div></div><div id="turn">'+btn('older','上一篇','prev')+'<span>'+(index+1)+' / '+ids.length+'</span>'+btn('newer','下一篇','next')+'</div><div id="drawer" hidden></div>';
 $('#turn button').disabled=index<=0;$('#turn button:last-child').disabled=index>=ids.length-1;
 typeStyle();$('#paper').scrollTop=positions.get(n)||0;
 const extract=$('[data-k="excerpt"]');
 extract.onpointerdown=()=>{heldExcerpt={box:$('#prose'),text:readRange(),at:Date.now()}};
 extract.onmousedown=e=>e.preventDefault();
 $('#paper').onpointerdown=()=>{$('#drawer').hidden=true};
 $('#paper').focus({preventScroll:true})
}
const typeFields=[['size','字号',14,32,1,' px'],['leading','行距',1.2,2.6,.05,''],['gap','段距',0,2,.1,' em'],['space','字距',0,3,.25,' px'],['margin','页边距',12,46,2,' px']];
function drawer(k,force=false){
 let a=$('#drawer'),t=cfg.type;
 if(!force&&!a.hidden&&a.dataset.mode===k){a.hidden=true;return}
 a.hidden=false;a.dataset.mode=k;
 if(k==='more'){a.innerHTML='<div class="ops">'+btn('rename','备注','edit')+btn('move18','分组','list')+(matchFloor(vault.items[book])>=0?btn('locate','定位','go'):'')+btn('unmark','取消收藏','star')+'</div>';return}
 a.innerHTML='<div class="rline"><strong>阅读排版</strong>'+btn('defaults','恢复默认')+btn('done','完成')+'</div><button class="filterEntry" data-k="types18">我的模板<span></span>'+svg('next')+'</button><button class="filterEntry" data-k="filters">排除标签<span>'+(cfg.filterOn?cfg.excluded.length+' 项':'已关闭')+'</span>'+svg('next')+'</button><button class="filterEntry" data-k="faces">字体<span>'+(fontLabels[t.font]||'跟随酒馆')+'</span>'+svg('next')+'</button>' +typeFields.map(([v,name,min,max,step,u])=>'<label>'+name+'<input type="range" data-type="'+v+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+t[v]+'"><b>'+t[v]+u+'</b></label>').join('')+'<label>首行缩进<input type="checkbox" data-type="indent" '+(t.indent?'checked':'')+'></label>'
}
function reflow(fn){
 const paper=$('#paper'),top=paper.getBoundingClientRect().top;
 const anchor=[...all('#prose p')].find(e=>e.getBoundingClientRect().bottom>top);
 const before=anchor?.getBoundingClientRect().top;
 fn();typeStyle();if(anchor&&paper.scrollTop>0)paper.scrollTop+=anchor.getBoundingClientRect().top-before;
 save('prefs',cfg)
}
reader.addEventListener('input',e=>{
 let x=e.target,v=x.dataset.type;if(!v)return;
 reflow(()=>cfg.type[v]=v==='indent'?x.checked:+x.value);
 if(v!=='indent')x.nextElementSibling.textContent=x.value+typeFields.find(a=>a[0]===v)[5]
})
function bookAct(k){if(k==='excerpt'){$('#drawer').hidden=true;return excerpt()}
 let index=ids.indexOf(book),a=$('#drawer');

 if(k==='types18')return presets18(reader,'type',()=>({...cfg.type}),async x=>{if(x.font>=7)try{await ensureFont(x.font-7,$('#prose').textContent.slice(0,240))}catch{return toast('字体未加载')}if(book>=0){reflow(()=>cfg.type={...x});drawer('type',true)}});
 if(k==='filters')return tagPage();
 if(k.startsWith('removeTag')){cfg.excluded.splice(+k.slice(9),1);return refreshTags()}
 if(k==='addTag'){
 let names=$('#tagName').value.toLowerCase().trim().split(/[\s,，、;；]+/).map(x=>x.replace(/^<\/?|\/?>$/g,''));
 if(names.some(x=>!/^[_\p{L}][\p{L}\p{N}_.:-]{0,63}$/u.test(x))){$('#tagHint').textContent='请输入标签名，多个标签用逗号或空格分开。';return}
 cfg.excluded=[...new Set([...cfg.excluded,...names])];cfg.filterOn=true;return refreshTags()
 }
 if(k==='library')return exitRead();
 if(k==='older'||k==='newer')return openBook(ids[index+(k==='older'?-1:1)]);
 if(k==='more'||k==='type')return drawer(k);
 if(k==='done')a.hidden=true;
 if(k==='faces')return showTypes(reader,cfg.type.font,i=>bookAct('font'+i));
 if(/^font(7|8|9|10|11|12|13)$/.test(k)){
 const id=++faceTicket,j=+k.slice(4);
 if(j>=10)a.querySelector('[data-k=faces] span').textContent='加载中…';ensureFont(j-7,$('#prose')?.textContent?.slice(0,240)).then(()=>{if(id!==faceTicket||!$('#paper'))return;reflow(()=>cfg.type.font=j);if(!a.hidden&&a.dataset.mode==='type')drawer('type',true)}).catch(()=>{if(id===faceTicket){const e=a.querySelector('[data-k=faces] span');if(e)e.textContent=fontLabels[cfg.type.font];toast('字体未加载，请检查网络')}});return}
 if(k==='font6'){const input=d.createElement('input');input.type='file';input.accept='.ttf,.otf,.woff,.woff2';input.onchange=()=>{if(input.files[0])setLocal(input.files[0])};input.click();return}
 if(k==='defaults'||k.startsWith('font')){faceTicket++;reflow(()=>{if(k==='defaults')cfg.type={...baseType};else cfg.type.font=+k.slice(4)});drawer('type',true)}
 if(k==='move18')return move18([book]);
 if(k==='locate'){const n=matchFloor(vault.items[book]);return n>=0?jump(n):toast('原楼层已变化')}
 if(k==='unmark'&&w.confirm('删除这份收藏快照？')){const i=book;return updateVault(v=>v.items.splice(i,1),()=>{positions.clear();exitRead()})}
 if(k==='rename'){
 a.innerHTML='<div class="ops"><input maxlength="150" aria-label="收藏名称" placeholder="输入备注">'+btn('saveTitle','保存')+btn('done','取消')+'</div>';
 let x=a.querySelector('input');x.value=vault.items[book].note;x.focus();x.select();x.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)bookAct('saveTitle')}
 }
 if(k==='saveTitle'){const i=book,note=a.querySelector('input').value.trim();changeItem(i,{note},()=>{if(book===i){$('#leaf h2').textContent=note||vault.items[i].name;a.hidden=true}})}
}
function resizeBar(){host.style.setProperty('--idle',cfg.opacity/100);
 host.style.setProperty('--unit',cfg.size+'px');host.style.setProperty('--ph',cfg.height+'%');
 all('.bar').forEach((el,i)=>position(el,bars[i],i))
}
root.addEventListener('input',e=>{
 let k=e.target.dataset.slider;if(!k)return;cfg[k]=+e.target.value;
 e.target.nextElementSibling.textContent=cfg[k]+(k==='size'?' px':'%');resizeBar();save('prefs',cfg)
})

function render(){
 active=current();
 $('#bars').innerHTML=bars.map((b,i)=>'<div class="bar '+(folded18?'mini edge18':b.fold?'mini':b.vert?'v':'')+'" data-bar="'+i+'">'+(folded18||b.fold?btn('expand'):btn('grip')+b.keys.map(k=>btn(k)).join(''))+'</div>').join('');
 pencilState();visibleBars();resizeBar();wake();save('prefs',cfg)
}
const msg=n=>box()?.querySelector('.mes[mesid="'+n+'"]'),last=()=>chat().length-1;
function current(){
 let el=box();if(!el)return 0;let {top,bottom}=el.getBoundingClientRect(),nodes=el.querySelectorAll('.mes[mesid]'),best=0,res=0,dist=Infinity;
 let lo=0,hi=nodes.length;
 while(lo<hi){let mid=(lo+hi)>>1,r=nodes[mid].getBoundingClientRect();if(!r.height){lo=0;break}if(r.bottom<=top)lo=mid+1;else hi=mid}
 for(let i=lo;i<nodes.length;i++){let n=nodes[i],r=n.getBoundingClientRect();if(!r.height)continue;if(r.top>=bottom)break;
 let h=Math.min(bottom,r.bottom)-Math.max(top,r.top),delta=Math.abs(r.top+r.bottom-top-bottom);
 if(Math.abs(r.top-top)<2)return +n.getAttribute('mesid');
 if(h>best||h===best&&h>0&&delta<dist){best=h;res=+n.getAttribute('mesid');dist=delta}}
 return res
}
function sync(){
 try{syncChat();pencilState()}catch(e){if(!sync.warned){sync.warned=true;console.warn('[楼签] 等待聊天数据',e)}}
 try{theme()}catch{stamp=''}
}
function syncChat(){
 const x=ctx();if(!Array.isArray(x.chat))return;
 const k=JSON.stringify([x.groupId??x.characters?.[x.characterId]?.avatar??x.characterId,x.chatId??(typeof x.getCurrentChatId==='function'?x.getCurrentChatId():null)??x.chatMetadata?.main_chat??'']);
 if(k!==key){key=k;role='';folder='';positions.clear();marks={};history=[];selection=null;busy++;close();active=-1}
 if(loadedKey!==key||loadedLen!==x.chat.length){reindex();migrate()}
 refreshFloor()
}
function refreshFloor(){
 let n=current();if(n!==active){active=n;all('.bar [data-k=num]').forEach(e=>e.textContent=n);all('.row').forEach(e=>e.classList.toggle('now',+e.dataset.n===n))}
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function jump(n,align='start',remember=true){
 if(!Number.isInteger(n)||n<0||n>last())return toast(last()<0?'请先打开聊天':'请输入 0 至 '+last()+' 之间的楼层');
 let old=current(),token=++busy,chatKey=key;
 close();
 if(!msg(n)){
 toast('正在定位 #'+n);
 try{let command='/chat-jump '+n;if(typeof triggerSlash==='function')await triggerSlash(command);else await ctx().executeSlashCommandsWithOptions?.(command)}catch{}
 for(let i=0;i<24&&!msg(n)&&token===busy;i++){if(i%6===3)box()?.querySelector('#show_more_messages')?.click();await wait(80)}
 }
 if(token!==busy||key!==chatKey||!host.isConnected)return;
 const m=msg(n);if(!m)return toast('未能载入 #'+n+'，请检查历史消息加载设置');
 if(remember&&old!==n){history.push(old);history=history.slice(-20)}
 $('output').hidden=true;m.scrollIntoView({block:align,behavior:'instant',inline:'nearest'});
 if(!w.matchMedia('(prefers-reduced-motion: reduce)').matches)m.animate?.([{outline:'2px solid '+host.style.getPropertyValue('--ac'),outlineOffset:'-3px'},{outline:'2px solid transparent',outlineOffset:'-3px'}],650);
 sync()
}
function close(){$('.sheet18[open]')?.close();$('#excerpt')?.release18?.();dismissDelete();if(book>=0){remember();book=-1;reader.hidden=true;reader.innerHTML=''}pick(false);panel.hidden=true;tab='';peek=-1;visibleBars()}
function show(t='list'){
 refreshFloor();
 if(!tab)origin=d.activeElement;
 if(t==='settings'&&['list','star'].includes(tab))prior=tab;close();raiseHost(true);tab=t;panel.hidden=false;panel.classList.toggle('left',!!cfg.side);page=0;query='';
 panel.innerHTML='<header>'+(t==='settings'?btn('returnTab','', 'prev'):svg('list'))+'<strong>'+(t==='settings'?'外观与布局':'拾页 · 五色')+'</strong>'+(t==='settings'?'':btn('settings'))+(w.innerWidth>520?btn('side'):'')+btn('close')+'</header><nav>'+[['list','大纲'],['star','收藏'],].map(([k,s])=>btn(k,s,'',k===t?'chosen':'')).join('')+'</nav><main></main>';
 let main=$('main');
 if(t==='settings'){$('nav').hidden=true;return settings()}
 main.innerHTML='<form>'+svg('find')+'<input aria-label="搜索或跳转" type="search" placeholder="楼号、关键词或 4-10" enterkeyhint="go">'+btn('go')+'</form><div id="meta"></div><div id="rows"></div><footer></footer>';
 if(t==='star'){if(!chat().length){scope=true;role='';folder=''}manage=false;selected.clear();$('form').insertAdjacentHTML('afterend','<div id="shelfTools"></div>');$('form input').placeholder='搜索正文、角色或备注';$('form button').style.display='none'}
 if(t==='list')page=Math.floor(active/PAGE_SIZE);
 rows();$('input').oninput=e=>{query=e.target.value.trim();page=0;peek=-1;$('#rows').scrollTop=0;rows()};
 $('form').onsubmit=e=>{e.preventDefault();submit()};
 if(t==='list'){const r=$('#rows');r.scrollTop=Math.max(0,(active%PAGE_SIZE-2)*68);r.paint18?.(r.scrollTop)}
}
const plain=m=>textOnly(tab==='star'?stripSelected(String(m?.mes||'')):m?.mes);
let ids=[];
function submit(){if(tab==='star'){if(ids.length)act('read',0,ids[0]);return}if(/^\d+$/.test(query))jump(+query);else if(ids.length)jump(ids[0]);else toast('没有匹配楼层')}
function rows(){
 reindex();
 if(tab==='star')return shelfRows();
 const range=query.match(/^(\d+)\s*[-~至]\s*(\d+)$/),num=/^\d+$/.test(query),q=query.toLowerCase();
 ids=[];chat().forEach((m,n)=>{if(!query||(range?n>=+range[1]&&n<=+range[2]:num?n===+q:(m.name+' '+plain(m)+' '+(marks[n]||'')).toLowerCase().includes(q)))ids.push(n)});
 const pages=Math.max(1,Math.ceil(ids.length/PAGE_SIZE));page=Math.max(0,Math.min(pages-1,page));
 $('#meta').innerHTML='<span>'+(query?'匹配 '+ids.length+' 楼':'当前 #'+active+'　·　共 '+ids.length+' 楼')+'</span>'+btn('last','最新');
 pager18(pages);
 const r=$('#rows'),arr=ids.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE),h=68;
 r.onscroll=null;
 if(!arr.length){r.innerHTML='<p>'+(query?'没有匹配的楼层':'请先打开聊天')+'</p>';return}
 const ix=arr.indexOf(peek),offset=i=>i*h+(ix>=0&&i>ix?160:0),total=offset(arr.length);
 let rendered='',oldY=r.scrollTop;
 function paint(y){
  let lo=0,hi=arr.length;
  while(lo<arr.length-1&&offset(lo+1)<y-204)lo++;
  while(hi>lo+1&&offset(hi-1)>y+r.clientHeight+204)hi--;
  if(rendered===lo+'-'+hi)return;rendered=lo+'-'+hi;
  r.innerHTML='<div style="height:'+offset(lo)+'px"></div>'+arr.slice(lo,hi).map(n=>{
   const m=chat()[n],on=n in marks;
   return '<div class="row outline18 '+(n===active?'now':'')+'" style="height:'+(peek===n?228:68)+'px" data-n="'+n+'"><button data-k="jump"><b>#'+n+'</b><span><strong>'+esc(m.name||(m.is_user?'我':'角色'))+'</strong><em>'+esc((marks[n]||plain(m)||'暂无文字').slice(0,100))+'</em></span></button>'+btn('eye','', 'eye',peek===n?'lit':'')+btn('pin','','star',on?'lit':'')+(peek===n?'<article>'+esc(plain(m))+'</article>':'')+'</div>'
  }).join('')+'<div style="height:'+(total-offset(hi))+'px"></div>';
  all('[data-k=pin]').forEach(b=>b.title=b.ariaLabel=+b.closest('.row').dataset.n in marks?'取消收藏':'收藏楼层')
 }
 paint(Math.min(oldY,Math.max(0,total-r.clientHeight)));r.onscroll=()=>paint(r.scrollTop);r.paint18=paint
}
function pager18(pages){
 $('footer').innerHTML=pages>1?btn('firstPage','','first')+btn('left','','prev')+'<input aria-label="页码" type="number" min="1" max="'+pages+'" value="'+(page+1)+'"> / '+pages+btn('right','','next')+btn('lastPage','','last'):'';
 all('footer button').forEach((e,i)=>e.disabled=i<2?!page:page>=pages-1)
}
const releaseInfo="二改署名　舟曲万春\n原作　qianzhuowo · ST-Chat-Jumper\n原帖　https://discord.com/channels/1134557553011998840/1467818057563897886\n\n把喜欢的片段夹进书里，下次再读，从这一页开始。\n\n收藏按聊天和楼号保存在当前设备，清除站点数据会丢失。收藏时保留文字快照。请定期在收藏的「更多」中备份。\n\n功能参考 qianzhuowo 的 ST-Chat-Jumper\nhttps://github.com/qianzhuowo/ST-Chat-Jumper\n酒馆助手独立实现 · GPL-3.0";
const upVersion='1.8.2';
let upMode='idle',upText='',upTarget=null,upTimer=0,upAbort=null;
const flash=d.createElement('div');flash.id='upFlash';flash.hidden=true;
flash.innerHTML='<span role="status"></span><button type="button">稍后刷新</button>';root.append(flash);
function updateRow(){
 const actions={idle:'检查更新',scan:'检查中…',ready:'立即更新',install:'更新中…',success:'重新检查',error:'重试',wait:'稍后刷新',manual:'刷新酒馆'};
 return '<div class="upInner"><div><strong>版本更新</strong><small aria-live="polite">'+esc(upText||('当前版本 v'+upVersion))+'</small></div><button type="button" data-k="lsUpdate" '+(['scan','install'].includes(upMode)?'disabled':'')+'>'+actions[upMode]+'</button></div>'
}
function upSet(mode,text){
 upMode=mode;upText=text;
 const slot=$('#lsUpdate');if(slot)slot.innerHTML=updateRow()
}
function postpone(){
 clearInterval(upTimer);flash.hidden=true;upSet('manual','更新完成，刷新后生效')
}
flash.querySelector('button').onclick=postpone;
function upDone(){
 const until=Date.now()+5000;
 upSet('wait','更新完成');flash.hidden=false;raiseHost(false);
 function tick(){
  const seconds=Math.ceil((until-Date.now())/1000);
  if(seconds<=0){
   postpone();if(host.isConnected&&!$('#excerpt')?.open&&!confirmBox.open)w.location.reload();
   return
  }
  flash.querySelector('span').textContent='已更新 · '+seconds+' 秒后刷新酒馆'
 }
 tick();upTimer=w.setInterval(tick,200)
}
async function upFetch(path,target){
 const controller=new AbortController();upAbort=controller;
 const timer=w.setTimeout(()=>controller.abort(),path==='update'?90000:30000);
 try{
  const opts={cache:'no-store',signal:controller.signal};
  if(target){
   const api=ctx();if(typeof api.getRequestHeaders!=='function')throw Error('headers');
   Object.assign(opts,{method:'POST',headers:api.getRequestHeaders(),body:JSON.stringify(target)})
  }
  const response=await w.fetch('/api/extensions/'+path,opts);
  if(!response.ok)throw Error(String(response.status));
  return await response.json()
 }finally{w.clearTimeout(timer);if(upAbort===controller)upAbort=null}
}
async function lsUpdate(){
 if(upMode==='wait')return postpone();
 if(upMode==='manual')return w.location.reload();
 if(['scan','install'].includes(upMode))return;
 const install=upMode==='ready';
 upSet(install?'install':'scan',install?'正在下载更新':'正在检查版本');
 try{
  const match=new URL(import.meta.url).pathname.match(/\/extensions\/third-party\/([^/]+)\/index\.js$/);
  if(!match)throw Error('unsupported');
  const name=decodeURIComponent(match[1]);
  if(!name||/[\\/]/.test(name)||name==='..')throw Error('unsupported');
  const list=await upFetch('discover');
  if(!host.isConnected)return;
  const entry=Array.isArray(list)&&list.find(v=>v.name==='third-party/'+name);
  if(!entry||!['local','global'].includes(entry.type))throw Error('unsupported');
  const target={extensionName:name,global:entry.type==='global'};
  if(!install){
   const v=await upFetch('version',target);
   if(!host.isConnected)return;
   if(typeof v.isUpToDate!=='boolean'||!v.currentCommitHash||!v.remoteUrl)throw Error('unsupported');
   upTarget=target;
   return v.isUpToDate?upSet('success','v'+upVersion+' · 已是最新版本'):upSet('ready','有新版本 · 更新后 5 秒刷新')
  }
  if(!upTarget||target.global!==upTarget.global||target.extensionName!==upTarget.extensionName)throw Error('changed');
  const r=await upFetch('update',target);
  if(!host.isConnected)return;
  if(!r.shortCommitHash||typeof r.isUpToDate!=='boolean')throw Error('result');
  if(r.isUpToDate)return upSet('manual','仓库已是最新，可刷新加载');
  upDone()
 }catch(err){
  if(!host.isConnected)return;
  upSet('error',err.message==='403'?'无更新权限，请联系管理员':err.message==='unsupported'?'请从酒馆的管理扩展检查':err.name==='AbortError'?'请求超时，请重新检查':install?'未确认更新成功，请重新检查':'检查失败，请稍后重试')
 }
}

function editKeys(){
 const dlg=d.createElement('dialog'),b=bars[0];
 dlg.id='keySheet';dlg.setAttribute('aria-label','按钮与顺序');
 const groups=[['楼层导航',['first','up','down','last','list','num','back','one','two','three']],['楼层操作',['head','end','prev','next','mark','star','edit','delete']],['工具条',['fold','rotate','settings']]];
 const title=k=>({num:'楼层号',mark:'点选收藏',delete:'点选删除',star:'收藏夹'}[k]||label[k]);
 const icon=k=>'<i class="ki-'+k+'">'+svg(k)+'</i>';
 dlg.innerHTML='<div class="kHead"><strong>按钮与顺序</strong><button id="kDone">完成</button></div><div id="kPreview"></div><div id="kTabs"><button>已选</button><button>添加按钮</button></div><div id="kBody"></div><div id="kFoot"><button>恢复默认顺序</button></div>';
 panel.append(dlg);
 const tabs=[...dlg.querySelectorAll('#kTabs button')],body=dlg.querySelector('#kBody');
 let add=false;
 function finish(){dlg.close();dlg.remove();const y=$('main').scrollTop;settings();$('main').scrollTop=y}
 function paint(){
  tabs[0].textContent='已选 · '+b.keys.length;tabs.forEach((t,j)=>t.setAttribute('aria-pressed',String(+add===j)));
  dlg.querySelector('#kPreview').innerHTML=icon('grip')+b.keys.map(icon).join('');
  if(add){
   body.innerHTML=groups.map(([name,items])=>'<h4>'+name+'</h4><div class="kGrid">'+items.map(k=>{
    const on=b.keys.includes(k);
    return '<button data-key="'+k+'" aria-pressed="'+on+'">'+icon(k)+'<span>'+title(k)+'</span>'+svg(on?'tick':'plus')+'</button>'
   }).join('')+'</div>').join('')
  }else body.innerHTML=b.keys.map((k,i)=>'<div class="kRow">'+icon(k)+'<span>'+title(k)+'</span>'+['上移','下移','移除'].map((a,j)=>'<button data-pos="'+i+'" data-action="'+j+'" aria-label="'+a+title(k)+'" '+((!j&&!i)||(j===1&&i===b.keys.length-1)||(j===2&&b.keys.length===1)?'disabled':'')+'>'+svg(['up','down','close'][j])+'</button>').join('')+'</div>').join('');
 }
 function update(){const y=body.scrollTop;render();paint();body.scrollTop=y}
 tabs.forEach((t,j)=>t.onclick=()=>{add=!!j;paint();body.scrollTop=0});
 body.onclick=e=>{
  const el=e.target.closest('button');if(!el||el.disabled)return;
  const k=el.dataset.key;
  if(k){
   const at=b.keys.indexOf(k);
   if(at<0)b.keys.push(k);else if(b.keys.length>1)b.keys.splice(at,1);else return;
  }else{
   const i=+el.dataset.pos,a=+el.dataset.action;
   if(a===2)b.keys.splice(i,1);else{const j=i+(a===0?-1:1);[b.keys[i],b.keys[j]]=[b.keys[j],b.keys[i]]}
  }
  update();
  if(k){const strip=dlg.querySelector('#kPreview');strip.scrollLeft=strip.scrollWidth}
 };
 dlg.querySelector('#kFoot button').onclick=()=>{b.keys=defaults();add=false;update();body.scrollTop=0};
 dlg.querySelector('#kDone').onclick=finish;
 dlg.oncancel=e=>{e.preventDefault();finish()};
 dlg.onclick=e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)finish()}};
 paint();dlg.showModal()
}
function settings(){
 const b=bars[0];
 const opened=new Set(all('.prefs details[open]').map(e=>e.dataset.group));
 const group=(id,title,desc,body)=>'<details data-group="'+id+'" '+(opened.has(id)?'open':'')+'><summary>'+title+'<small>'+desc+'</small>'+svg('down')+'</summary>'+body+'</details>';
 const slider=(k,name,min,max,suffix)=>'<label>'+name+'<input type="range" data-slider="'+k+'" min="'+min+'" max="'+max+'" value="'+cfg[k]+'"><b>'+cfg[k]+suffix+'</b></label>';
 $('main').innerHTML='<div class="prefs"><div id="lsUpdate">'+updateRow()+'</div><details id="paintBox" data-group="paint" '+(opened.has('paint')?'open':'')+'><summary>界面配色<small id="colorNow">'+swatches()+'</small>'+svg('down')+'</summary><div id="colors">'+colorUI()+'</div></details>' +
 '<label class="floatrow"><span>显示悬浮窗</span><input id="floating" type="checkbox" role="switch" '+(cfg.floating?'checked':'')+'></label>'+
 '<label class="floatrow"><span>闲置 15 秒收纳</span><input id="idle18" type="checkbox" role="switch" '+(cfg.auto18===false?'':'checked')+'></label>'+
 '<div class="swatch"><div class="demo">'+svg('expand')+'</div><span>收起时</span><div class="axis">'+btn('vert','竖排','',b.vert?'chosen':'')+btn('horiz','横排','',b.vert?'':'chosen')+'</div></div>'+
 '<div class="rangebox">'+slider('size','方钮大小',26,54,' px')+slider('opacity','待机不透明度',10,100,'%')+slider('height','面板高度',48,96,'%')+'</div>'+
 '<button class="kEntry" data-k="keySheet">按钮与顺序<small>'+b.keys.length+' 项</small>'+svg('next')+'</button>'+
 group('about','作者备注','', '<div class="about">'+esc(releaseInfo)+'</div>')+
 '<div class="bottom">'+btn('reset','复原悬浮位置','rotate')+'</div></div>';
}
function change(){save('prefs',cfg);render();if(tab==='settings'){let y=$('main').scrollTop;settings();$('main').scrollTop=y}}
function capture(){
 let s=w.getSelection();if(!s?.rangeCount||s.isCollapsed)return;
 let el=node=>(node.nodeType===1?node:node.parentElement)?.closest('#chat .mes[mesid]'),a=el(s.anchorNode);
 if(a&&a===el(s.focusNode)){let n=+a.getAttribute('mesid');selection={n,text:String(s),source:chat()[n]?.mes,at:Date.now()}}
}
let pencilBusy=false;
function editTarget(){
 const fields=Array.from(box()?.querySelectorAll('.mes[mesid] textarea.edit_textarea, .mes[mesid] .mes_text textarea')||[])
  .filter(el=>el.getClientRects().length && !el.closest('.mes_text [data-script]'));
 const matches=fields.filter(el=>el.classList.contains('edit_textarea'));
 const candidates=matches.length?matches:fields.filter(el=>el.closest('.mes')?.querySelector('.mes_edit_done')?.getClientRects().length);
 return candidates.length>1?false:candidates[0]?.closest('.mes[mesid]');
}
function pencilState(){
 const editing=!!editTarget();
 for(const el of all('.bar [data-k=edit]')){
  if(el.hasAttribute('data-saving')===editing)continue;
  el.toggleAttribute('data-saving',editing);
  el.title=editing?'保存编辑':'编辑';
  el.setAttribute('aria-label',el.title);
 }
}
async function pencil(){
 if(pencilBusy)return;
 pencilBusy=true;
 try{
  const target=editTarget();
  if(target===false)return toast('请在对应楼层保存编辑');
  if(!target)return await native('edit');
  selection=null;
  const done=target.querySelector('.mes_edit_done');
  if(!done||done.disabled||done.getAttribute('aria-disabled')==='true')return toast('请使用楼层内的保存按钮');
  done.click();
  await wait(200);
 }finally{pencilBusy=false;pencilState()}
}
async function native(k){
 let sel=selection&&Date.now()-selection.at<45000?selection:null;selection=null;
 let n=['prev','next'].includes(k)?last():sel?.n??(k==='edit'?active:last()),m=chat()[n];
 if(!m)return toast('请先打开聊天');
 if(sel&&k==='edit'&&m.mes!==sel.source)return toast('消息已变化，请重新选择');
 const source=m.mes,ck=key;

 if(!msg(n))await jump(n);else close();
 if(ck!==key||chat()[n]?.mes!==source)return toast('聊天已变更');
 let target=msg(n),button=target?.querySelector(({edit:'.mes_edit',next:'.swipe_right',prev:'.swipe_left'})[k]);
 if(!button||button.disabled)return toast('该楼层没有可用的操作');
 if(k==='next'&&(m.swipe_id??0)>=(m.swipes?.length||1)-1&&!w.confirm('已是最后一个版本，继续可能会重新生成回复。'))return;
 button.click();
 if(k==='edit'){await wait(110);let a=msg(n)?.querySelector('textarea');if(a){a.focus();if(sel){let p=a.value.indexOf(sel.text);if(p>=0)a.setSelectionRange(p,p+sel.text.length);else toast('已打开编辑器，未匹配到原文')}}}
}
function act(k,i=0,n){if(k==='lsUpdate')return lsUpdate();if(book>=0)return bookAct(k);if(k.startsWith('paint-')||k.startsWith('tone-'))return chooseTone(k);
 let b=bars[i];
 if(['list','star','settings','num'].includes(k)){if(k==='num'){show();$('form input').focus()}else show(k);return}
 if(k==='returnTab')return show(prior);if(k==='close'){close();origin?.focus?.({preventScroll:true});return}
 if(k==='keySheet')return editKeys();
 if(k==='side'){cfg.side=!cfg.side;panel.classList.toggle('left',cfg.side);save('prefs',cfg);return}
 if(k==='go')return submit();
 if(k==='cancelPick')return pick(false);
 if(k==='delete'){
  if(deleting)return toast('正在删除，请稍候');
  sync();if(!chat().length)return toast('没有可删除的楼层');
  close();pick('delete');return
 }
 if(k==='mark'){close();pick(true);return}
 if(k==='pin')return pin(n);
 if(k==='read'){if(manage){if(selected.has(n))selected.delete(n);else selected.add(n);return rows()}return openBook(n)}
 if(k==='eye'){peek=peek===n?-1:n;let y=$('#rows').scrollTop;rows();$('#rows').scrollTop=y;$('.row[data-n="'+n+'"] article')?.scrollIntoView({block:'nearest'});return}
 if(k==='back')return history.length?jump(history.pop(),'start',false):toast('暂无跳转记录');
 if(['firstPage','lastPage','left','right'].includes(k)){page=({firstPage:0,lastPage:1e8,left:page-1,right:page+1})[k];rows();$('#rows').scrollTop=0;return}
 if(k==='edit')return pencil();if(['prev','next'].includes(k))return native(k);
 let map={one:last(),two:last()-1,three:last()-2,up:active-1,down:active+1,head:active,end:active,first:0,last:last(),jump:n};
 if(k in map)return jump(map[k],['last','end'].includes(k)?'end':'start');
 if(k==='expand'&&folded18){folded18=false;render();return}
 if(k==='grip'||k==='fold'||k==='expand')b.fold=!b.fold;
 if(k==='vert'||k==='horiz')b.vert=k==='vert';if(k==='rotate')b.vert=!b.vert;
 if(k==='reset'){delete b.x;delete b.y;toast('已复原位置')}
 change()
}
root.addEventListener('change',e=>{
 let t=e.target;if(t.id==='idle18'){cfg.auto18=t.checked;folded18=false;render();return}if(t.id==='floating')return setFloating(t.checked);
 if(t.matches('footer input')){page=Math.max(0,Math.trunc(+t.value)-1);rows();$('#rows').scrollTop=0;return}

});
let moved=false;
root.addEventListener('pointerdown',e=>{
 capture();moved=false;let a=e.target.closest('[data-k=grip],.mini [data-k=expand]');if(!a)return;
 let el=a.closest('.bar');drag={el,x:e.clientX,y:e.clientY,left:el.offsetLeft,top:el.offsetTop};a.setPointerCapture(e.pointerId)
});
root.addEventListener('pointermove',e=>{
 if(!drag)return;let {el,x,y,left,top}=drag;
 if(!moved&&Math.hypot(e.clientX-x,e.clientY-y)<9)return;moved=true;
 let b=bars[el.dataset.bar],ratio=(x,y)=>Math.min(1,Math.max(0,x/Math.max(1,y)));
 b.x=ratio(left+e.clientX-x,w.innerWidth-el.offsetWidth-8);b.y=ratio(top+e.clientY-y,w.innerHeight-el.offsetHeight-10);position(el,b,0)
});
for(let ev of ['pointerup','pointercancel'])root.addEventListener(ev,()=>{if(drag){drag=null;save('prefs',cfg)}});
root.addEventListener('click',e=>{
 let a=e.target.closest('[data-k]');if(!a||moved&&['grip','expand'].includes(a.dataset.k))return;
 e.preventDefault();let row=a.closest('.row');if(['delete','pin','mark','next','prev','excerpt','unmark','saveTitle','read','go','grip','expand'].includes(a.dataset.k)&&fast18(a.dataset.k+(row?.dataset.n??'')))return;act(a.dataset.k==="settings"&&!a.closest("section")?"star":a.dataset.k,+(a.closest('.bar')?.dataset.bar??0),row?+row.dataset.n:undefined)
});
const cleanups=[],on=(el,k,f)=>{el.addEventListener(k,f,true);cleanups.push(()=>el.removeEventListener(k,f,true))};
for(let ev of ['pointerdown','focusin','pointerup','pointercancel'])root.addEventListener(ev,e=>{if(e.target.closest?.('.bar'))wake()});
on(w,'click',e=>{
 if(!picking||e.composedPath().includes(host))return;
 let m=e.target.closest?.('#chat .mes[mesid]');if(!m){pick(false);return}
 e.preventDefault();e.stopImmediatePropagation();let n=Number(m.getAttribute('mesid'));sync();if(!picking)return;
 const mode=picking,refs=candidates;pick(false);
 if(mode==='delete'){
  if(!/^\d+$/.test(m.getAttribute('mesid')))return toast('楼号无效');
  return requestDelete(n,m,refs)
 }
 reindex();if(n in marks)toast('该楼已收藏');else pin(n)
});
on(d,'pointerdown',e=>{if(picking)return;if(e.target?.closest?.('[data-louqian-entry]'))return;if(!e.composedPath().includes(host)){if(tab)close();selection=null}});
on(d,'keydown',e=>{if($('.sheet18[open]')||$('#excerpt')?.open||$('#keySheet')?.open)return;if(confirmBox.open){if(e.key==='Escape'){e.preventDefault();dismissDelete()}e.stopPropagation();return}if(book>=0){
 if(e.key==='Escape'){e.stopPropagation();if(!$('#drawer').hidden)$('#drawer').hidden=true;else exitRead()}
 if($('#drawer').hidden&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();e.stopPropagation();bookAct(e.key==='ArrowLeft'?'older':'newer')}return}
if(e.key==='Escape'&&(tab||picking)){e.stopPropagation();close()}});
on(d,'scroll',e=>{
 if(e.target!==box()||drag||picking||book>=0)return;
 const layer=$('#bars');
 arm18();if(!layer.hidden&&!layer.classList.contains('idle')){
  clearTimeout(idleTimer);layer.classList.add('idle')
 }
 if(!pending&&(tab==='list'||(!layer.hidden&&layer.querySelector('[data-k=num]')))){
  pending=w.requestAnimationFrame(()=>{pending=0;if(!drag)refreshFloor()})
 }
});
on(w,'resize',resizeBar);
if(w.visualViewport){on(w.visualViewport,'resize',resizeBar);on(w.visualViewport,'scroll',resizeBar)}
on(d,'focusin',e=>{if(e.target.matches?.('#chat textarea')){if(folded18){folded18=false;render()}resizeBar()}});

render();
const entryName='拾页 · 五色';
let lastOpen=-Infinity,queued=false,stopped=false,subscription;
function openEntry(){
 if(stopped)return;if(!host.isConnected)raiseHost();
 const now=w.performance.now();
 if(now-lastOpen<180&&tab==='star'&&!panel.hidden)return;
 lastOpen=now;
 sync();show('star')
}
function visibleBars(){
 const bar=$('#bars');bar.hidden=!cfg.floating||picking||book>=0;
 if(!bar.hidden&&!tab){resizeBar();arm18()}
}
function setFloating(value){
 cfg.floating=!!value;save('prefs',cfg);
 visibleBars();resizeBar();wake();
 const field=$('#floating');if(field)field.checked=cfg.floating;
}
function mountEntry(parent,kind){
 if(!parent)return;
 if(kind==='wand'){
  let found=parent.querySelectorAll(':scope > [data-louqian-entry="wand"]');
  for(let item of [...found].slice(1))item.remove();
  if(found.length)return;
  let item=d.createElement('div');item.dataset.louqianEntry='wand';
  item.className='extension_container interactable';item.tabIndex=0;
  item.innerHTML='<a id="louqian-menu" class="list-group-item" href="#" tabindex="-1"><i class="fa-solid fa-bookmark" aria-hidden="true"></i><span>'+entryName+'</span></a>';
  item.setAttribute('role','button');item.setAttribute('aria-label',entryName);
  parent.append(item);
  return
 }
 const groups=[...parent.querySelectorAll(':scope > .qr--buttons')].filter(el=>!el.dataset.louqianWrap);
 const visible=groups.filter(el=>!el.hidden&&el.style.display!=='none'&&w.getComputedStyle(el).display!=='none');
 const target=visible.find(el=>el.querySelector('.qr--button:not([data-louqian-entry])'))||visible[0];
 if(!target)parent.querySelectorAll(':scope > .qr--buttons:not([data-louqian-wrap]) [data-louqian-entry="qr"]').forEach(n=>n.remove());
 if(target){
  parent.querySelectorAll(':scope > [data-louqian-wrap]').forEach(el=>el.remove());
  const allEntries=[...parent.querySelectorAll('[data-louqian-entry="qr"]')];
  let keep=allEntries.find(el=>el.parentElement===target);
  for(const el of allEntries)if(el!==keep)el.remove();
  if(keep)return;
  let btnEl=d.createElement('button');
  btnEl.type='button';btnEl.dataset.louqianEntry='qr';
  btnEl.className='qr--button menu_button interactable';
  btnEl.title='打开拾页 · 五色';btnEl.setAttribute('aria-label','拾页 · 五色');
  btnEl.style.cssText='display:inline-flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap;cursor:pointer';
  btnEl.innerHTML='<i aria-hidden="true" class="fa-solid fa-bookmark qr--button-icon"></i><span class="qr--button-label">拾页</span>';
  target.append(btnEl);
  return
 }
 let wraps=[...parent.querySelectorAll(':scope > [data-louqian-wrap]')];
 for(const wEl of wraps.slice(1))wEl.remove();
 if(wraps.length&&wraps[0].querySelector('[data-louqian-entry="qr"]'))return;
 let wrap=wraps[0]||d.createElement('div');
 wrap.className='qr--buttons';wrap.dataset.louqianWrap='1';
 wrap.innerHTML='<button type="button" data-louqian-entry="qr" class="qr--button menu_button interactable" title="打开拾页 · 五色" aria-label="拾页 · 五色" style="display:inline-flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap;cursor:pointer"><i aria-hidden="true" class="fa-solid fa-bookmark qr--button-icon"></i><span class="qr--button-label">拾页</span></button>';
 if(!wrap.parentElement)parent.append(wrap)
}
function ensureEntries(){
 if(stopped)return;
 if(!host.isConnected&&d.body){raiseHost();resizeBar()}
 mountEntry(d.getElementById('extensionsMenu'),'wand');
 mountEntry(d.getElementById('qr--bar'),'qr');
 mountEntry(d.querySelector('#qr--popout .qr--body'),'qr');
}
const observeEntries=new w.MutationObserver(changes=>{
 if(!stopped&&changes.some(c=>[...c.addedNodes,...c.removedNodes].some(n=>n.nodeType===1&&(n.matches('textarea')||n.querySelector('textarea')))))pencilState();
 if(queued||stopped)return;
 for(const ch of changes){
 if(!host.isConnected||ch.target.matches?.('#extensionsMenu,#qr--bar,#qr--popout,#qr--popout .qr--body,#qr--bar .qr--buttons,#qr--popout .qr--buttons')||[...ch.addedNodes].some(n=>n.nodeType===1&&(n.matches('#extensionsMenu,#qr--bar,#qr--popout,.qr--body,.qr--buttons')||n.querySelector('#extensionsMenu,#qr--bar,#qr--popout')))){
 queued=true;Promise.resolve().then(()=>{queued=false;ensureEntries()});return}
 }
});
function entryClick(e){
 const entry=e.target.closest?.('[data-louqian-entry]');
 if(!entry||!entry.closest('#extensionsMenu,#qr--bar,#qr--popout'))return;
 if(e.type==='keydown'&&!['Enter',' '].includes(e.key))return;
 e.preventDefault();e.stopImmediatePropagation();
 if(entry.dataset.louqianEntry==='wand'){
 const menu=d.getElementById('extensionsMenu');
 if(menu){menu.style.display='none'}
 }
 openEntry()
}
on(w,'click',entryClick);on(w,'keydown',entryClick);
observeEntries.observe(d.documentElement,{childList:true,subtree:true});ensureEntries();
sync();loadShelf();
let interval=setInterval(()=>{
 if(!drag){
  if(!host.isConnected)ensureEntries();
  if(host.hasAttribute('popover')&&!host.matches(':popover-open'))raiseHost();
  sync()
 }
},1200);

function cleanEntries(){
 stopped=true;observeEntries.disconnect();d.querySelectorAll('[data-louqian-entry],[data-louqian-wrap]').forEach(el=>el.remove());
 try{subscription?.stop?.()}catch{}
}

host.dispose=()=>{clearTimeout(foldTimer);$('#excerpt')?.release18?.();storeDB?.close();sheets.forEach(v=>v.link.remove());packFaces.forEach(f=>d.fonts.delete(f));faceTicket++;if(loadedFace)d.fonts.delete(loadedFace);w.clearInterval(upTimer);upAbort?.abort();cleanEntries();busy++;cleanups.forEach(fn=>fn());clearInterval(interval);clearTimeout(idleTimer);clearTimeout(timer);w.cancelAnimationFrame(pending);try{if(host.matches?.(':popover-open'))host.hidePopover()}catch{};host.remove()};
window.addEventListener('pagehide',host.dispose,{once:true})
})();
