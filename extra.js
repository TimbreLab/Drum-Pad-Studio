// Grades, padrões, looper, mixer, efeitos, biblioteca, projetos, MIDI e exportação
const panel=(t,h)=>{const d=document.createElement('details');d.className='card';d.innerHTML=`<summary>${t}</summary><div class="bar">${h}</div>`;document.querySelector('main').append(d);return d.lastChild};
const rg=(id,t,a,b,s,v)=>`<label>${t} <input type="range" id="${id}" min="${a}" max="${b}" step="${s}" value="${v}"></label>`;
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const btn=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;return b};
const down=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()};

// Grade 16/32/64: os extras são os mesmos sons em outras afinações
const tools=document.createElement('div');tools.className='bar';
tools.innerHTML='<label>Grade <select id="gr"><option>16</option><option>32</option><option>64</option></select></label>';$('pads').before(tools);
$('gr').onchange=()=>{const n=+$('gr').value;$('pads').querySelectorAll('.alt').forEach(e=>e.remove());$('pads').classList.toggle('dense',n>16);
 for(let j=16;j<n;j++){const i=j%16,g=j/16|0,b=btn('',null);b.className='pad alt';paint(b,cfg[i].color);
  b.innerHTML=cfg[i].name+'<small>'+['','B','C','D'][g]+'</small>';
  b.onpointerdown=()=>{audio();tune=[1,1.335,.75,2][g];kit[i](ctx.currentTime);tune=1;b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),110)};
  b.onclick=e=>{if(!e.detail)b.onpointerdown()};$('pads').append(b)}};

// Padrões A-D, sequência, quantização e looper
let bank=get('bank',[]),cur=0,layers=get('layers',[]),take=null;
const pp=panel('Padrões e looper',`<label>Padrão <select id="pt"><option value="0">A</option><option value="1">B</option><option value="2">C</option><option value="3">D</option></select></label>
<label><input type="checkbox" id="ch"> Tocar A→D em sequência</label>
<label><input type="checkbox" id="qr"> Gravar toques no padrão</label><label>Quantizar <select id="qz"><option value="1">1/16</option><option value="2">1/8</option><option value="4">1/4</option></select></label>
<button id="lr">Gravar camada</button><button id="lu">Apagar última camada</button><span id="ls"></span>`);
const len=()=>$('seq').classList.contains('long')?32:16;
function load(p){pat.forEach((r,i)=>r.forEach((_,c)=>{r[c]=!!p?.[i]?.[c];cells[i][c].setAttribute('aria-pressed',r[c])}))}
const save0=save;save=()=>{save0();bank[cur]=JSON.parse(JSON.stringify(pat));put('bank',bank)};
function go(n){save();cur=n;$('pt').value=n;load(bank[n]);past.length=future.length=0;save()}
$('pt').onchange=e=>go(+e.target.value);
const count=()=>$('ls').textContent=layers.length+' camada(s)';count();
$('lr').onclick=()=>{if(take){if(take.length)layers.push(take);take=null;put('layers',layers);count();$('lr').textContent='Gravar camada'}
 else{take=[];$('lr').textContent='Fechar camada';if(!timer)$('play').click()}};
$('lu').onclick=()=>{layers.pop();put('layers',layers);count()};
const hit0=hit;hit=(i,v=1)=>{hit0(i,v);if(!timer)return;const d=15/+$('bpm').value,L=len(),pos=((step-(next-ctx.currentTime)/d)%L+L)%L;
 take?.push({i,v,p:pos});
 if($('qr').checked){const q=+$('qz').value,c=Math.round(pos/q)*q%L;snapshot();pat[i][c]=true;cells[i][c].setAttribute('aria-pressed',true);save()}};
window.onStep=(s,t)=>{
 if(s===0&&$('ch').checked&&window.started){let n=cur;for(let k=1;k<=4;k++){n=(cur+k)%4;if(bank[n]?.some(r=>r.some(Boolean)))break}go(n)}
 window.started=true;const d=15/+$('bpm').value;
 layers.forEach(l=>l.forEach(e=>{if(Math.floor(e.p)===s)kit[e.i](t+(e.p-s)*d,e.v)}))};
$('play').addEventListener('click',()=>window.started=false);

// Mixer
const mx=panel('Mixer','');mx.className='mix';
function mixer(){mx.replaceChildren(...cfg.map((c,i)=>{const d=document.createElement('div');paint(d,c.color);
 d.innerHTML=`<span></span><input type="range" min="0" max="1.5" step=".05" value="${c.vol}" aria-label="Volume"><label><input type="checkbox" ${c.mute?'checked':''}> M</label><label><input type="checkbox" ${c.solo?'checked':''}> S</label>`;
 d.firstChild.textContent=c.name;const[v,m,s]=d.querySelectorAll('input');
 d.oninput=()=>{c.vol=+v.value;c.mute=m.checked;c.solo=s.checked;if(ctx)cfg.forEach((_,k)=>route(k));keep(i);if(i===sel)show()};return d}))}
mx.parentNode.ontoggle=mixer;

// Efeitos gerais
panel('Efeitos gerais',rg('el','Grave',-12,12,1,0)+rg('em','Médio',-12,12,1,0)+rg('eh','Agudo',-12,12,1,0)+rg('cp','Compressor',0,1,.05,0)+rg('cr','Chorus',0,1,.05,0)+rg('fl','Flanger',0,1,.05,0)+rg('bc','Bits (bitcrusher)',2,16,1,16));
let M;
function chain(){
 const f=(type,hz)=>{const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=hz;return n},G=v=>{const n=ctx.createGain();n.gain.value=v;return n};
 M={lo:f('lowshelf',200),mid:f('peaking',1000),hi:f('highshelf',4000),comp:ctx.createDynamicsCompressor(),end:G(1)};
 out.disconnect();out.connect(M.lo);M.lo.connect(M.mid);M.mid.connect(M.hi);M.hi.connect(M.comp);M.comp.connect(M.end);M.end.connect(ctx.destination);window.tap=M.end;
 const mod=(base,depth,rate,fb)=>{const d=ctx.createDelay(),o=ctx.createOscillator(),a=G(depth),w=G(0);d.delayTime.value=base;o.frequency.value=rate;o.connect(a);a.connect(d.delayTime);o.start();
  M.comp.connect(d);d.connect(w);w.connect(M.end);if(fb){const b=G(fb);d.connect(b);b.connect(d)}return w};
 M.cho=mod(.025,.004,1.2,0);M.fla=mod(.004,.003,.25,.6);
 ctx.audioWorklet?.addModule('crusher.js').then(()=>{M.bit=new AudioWorkletNode(ctx,'crusher');M.hi.disconnect();M.hi.connect(M.bit);M.bit.connect(M.comp);apply()}).catch(()=>say('Bitcrusher indisponível.'));
 apply()}
function apply(){if(!M)return;const v=id=>+$(id).value;M.lo.gain.value=v('el');M.mid.gain.value=v('em');M.hi.gain.value=v('eh');
 M.comp.threshold.value=-40*v('cp');M.comp.ratio.value=1+11*v('cp');M.cho.gain.value=v('cr');M.fla.gain.value=v('fl');M.bit?.parameters.get('bits').setValueAtTime(v('bc'),ctx.currentTime)}
['el','em','eh','cp','cr','fl','bc'].forEach(id=>$(id).oninput=apply);
const audio0=audio;audio=()=>{audio0();if(!M)chain()};if(ctx)chain();

// Biblioteca, favoritos e projetos (kits)
const lib=panel('Biblioteca e favoritos','<button id="la">Guardar som do pad atual</button><div id="li" class="bar"></div>');
const pj=panel('Projetos e kits','<label>Nome <input id="nm" size="14"></label><button id="ps2">Salvar projeto</button><div id="pl2" class="bar"></div>');
let xdb;const tx=(s,m='readonly')=>xdb.transaction(s,m).objectStore(s);
const all=(s,f)=>{const out=[];tx(s).openCursor().onsuccess=e=>{const c=e.target.result;if(c){out.push([c.key,c.value]);c.continue()}else f(out)}};
function list(){all('lib',a=>$('li').replaceChildren(...a.sort((x,y)=>y[1].fav-x[1].fav).map(([k,s])=>{const g=document.createElement('span');
  g.append(btn(s.name,async()=>{const i=sel;audio();stop(i);cfg[i].file=s.file;cfg[i].name=s.name;await decode(i);label(i);show();keep(i)}),
  btn(s.fav?'★':'☆',()=>{s.fav=!s.fav;tx('lib','readwrite').put(s,k).onsuccess=list}));return g})));
 all('proj',a=>$('pl2').replaceChildren(...a.map(([k,p])=>{const g=document.createElement('span');g.append(k+' ',btn('Abrir',()=>open2(p,true)),btn('Só o kit',()=>open2(p,false)));return g})))}
async function open2(p,full){audio();for(let i=0;i<16;i++){stop(i);Object.assign(cfg[i],p.cfg[i]);await decode(i);label(i);keep(i);route(i)}
 if(full){bank=p.bank;cur=p.cur;$('pt').value=cur;load(bank[cur]);layers=p.layers;count();$('bpm').value=p.bpm;$('bv').textContent=p.bpm;save()}
 show();mixer();say(full?'Projeto aberto.':'Kit carregado.')}
$('la').onclick=()=>{const c=cfg[sel];if(!c.file||!xdb)return say('Importe um som neste pad primeiro.');tx('lib','readwrite').put({name:c.name,file:c.file,fav:false},c.name).onsuccess=list};
$('ps2').onclick=()=>{const n=$('nm').value.trim();if(!n||!xdb)return say('Dê um nome ao projeto.');save();tx('proj','readwrite').put({cfg,bank,cur,layers,bpm:$('bpm').value},n).onsuccess=()=>{list();say('Projeto salvo.')}};
try{const o=indexedDB.open('dps-extra',1);o.onupgradeneeded=()=>{o.result.createObjectStore('lib');o.result.createObjectStore('proj')};o.onsuccess=()=>{xdb=o.result;list()}}catch(e){}

// MIDI Learn e exportação MIDI
let map=get('midimap',{}),learn=false;
window.midiPad=n=>{if(learn){map[n]=sel;put('midimap',map);learn=false;say('Nota '+n+' ligada a '+cfg[sel].name);return -1}return map[n]??n-36};
const mp=panel('MIDI','<button id="ml">Aprender MIDI (pad atual)</button><button id="mx2">Exportar padrões em MIDI</button>');
$('ml').onclick=()=>{learn=true;$('mi').click();say('Toque uma tecla no controlador.')};
$('mx2').onclick=()=>{save();const L=len(),ev=[];let base=0;
 bank.forEach(p=>{if(!p?.some(r=>r.some(Boolean)))return;p.forEach((r,i)=>r.slice(0,L).forEach((on,c)=>{if(on)ev.push([base+c*24,0x99,36+i,100],[base+c*24+12,0x89,36+i,0])}));base+=L*24});
 if(!ev.length)return say('Nenhum padrão para exportar.');ev.sort((a,b)=>a[0]-b[0]);
 const vl=n=>{const b=[n&127];while(n>>=7)b.unshift(n&127|128);return b},us=Math.round(6e7/$('bpm').value),tr=[0,255,81,3,us>>16&255,us>>8&255,us&255];let last=0;
 ev.forEach(([t,...m])=>{tr.push(...vl(t-last),...m);last=t});tr.push(0,255,47,0);const n=tr.length;
 down(new Blob([new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,0,96,77,84,114,107,n>>>24,n>>16&255,n>>8&255,n&255,...tr])],{type:'audio/midi'}),'batida.mid')};

// MP3 da gravação
window.toMp3=a=>{if(!window.lamejs)return null;const ch=Math.min(2,a.numberOfChannels),enc=new lamejs.Mp3Encoder(ch,a.sampleRate,192),parts=[];
 const d=[...Array(ch)].map((_,c)=>Int16Array.from(a.getChannelData(c),v=>Math.max(-1,Math.min(1,v))*32767));
 for(let i=0;i<d[0].length;i+=1152)parts.push(enc.encodeBuffer(...d.map(x=>x.subarray(i,i+1152))));parts.push(enc.flush());return new Blob(parts,{type:'audio/mpeg'})};

// Seletor de cor: roda de cores + fader de preto
const pc=$('pc');pc.parentNode.hidden=true;
const pk=document.createElement('div');pk.id='picker';
pk.innerHTML='<span>Cor do pad</span><canvas id="wheel" width="340" height="340" aria-label="Roda de cores"></canvas><label>Preto <input type="range" id="black" min="0" max="1" step=".01" value="0"></label>';
pc.parentNode.after(pk);
let H=0,S=0;
const rgb=(h,s,v)=>[5,3,1].map(n=>{const k=(n+h/60)%6;return Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1))))});
const hex=a=>'#'+a.map(x=>x.toString(16).padStart(2,'0')).join('');
function wheel(){const g=$('wheel').getContext('2d'),im=g.createImageData(340,340),v=1-$('black').value;
 for(let y=0;y<340;y++)for(let x=0;x<340;x++){const dx=x-170,dy=y-170,r=Math.hypot(dx,dy)/170;if(r<=1)im.data.set([...rgb((Math.atan2(dy,dx)*180/Math.PI+360)%360,r,v),255],(y*340+x)*4)}
 g.putImageData(im,0,0);const a=H*Math.PI/180,x=170+Math.cos(a)*S*162,y=170+Math.sin(a)*S*162;
 g.lineWidth=5;g.strokeStyle=v>.5?'#000':'#fff';g.beginPath();g.arc(x,y,10,0,7);g.stroke();$('black').style.setProperty('--pure',hex(rgb(H,S,1)))}
window.syncPicker=c=>{const n=parseInt(c.slice(1),16),r=n>>16,g=n>>8&255,b=n&255,M=Math.max(r,g,b),d=M-Math.min(r,g,b);
 if(M){S=d/M;if(d)H=60*(M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4)}$('black').value=1-M/255;wheel()};
const pick=()=>{pc.value=hex(rgb(H,S,1-$('black').value));pc.dispatchEvent(new Event('input'));wheel();if(mx.parentNode.open)mixer()};
const at=e=>{const b=$('wheel').getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;H=(Math.atan2(y,x)*180/Math.PI+360)%360;S=Math.min(1,Math.hypot(x,y)/(b.width/2));pick()};
$('wheel').onpointerdown=e=>{$('wheel').setPointerCapture(e.pointerId);at(e)};
$('wheel').onpointermove=e=>{if(e.buttons)at(e)};
$('black').oninput=pick;
syncPicker(cfg[sel].color);
