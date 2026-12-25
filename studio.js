// Ajustes por pad, importação de samples, MIDI e gravação em WAV
const cfg=names.map((n,i)=>({name:n,vol:1,pan:0,rate:1,mute:false,loop:false,file:null,solo:false,color:PAL[i],lp:20000,hp:20,drive:0,delay:0,rev:0}));
const buf=[],bus=[],live=[];let sel=0,db,rec;
const card=document.createElement('div');card.className='card bar';
card.innerHTML=`<label>Pad <input id="pn" size="10"></label><label>Importar som <input type="file" id="pf" accept=".wav,.mp3,.ogg,audio/*"></label>
<label>Volume <input type="range" id="pv" min="0" max="1.5" step=".05"></label><label>Pan <input type="range" id="pp" min="-1" max="1" step=".1"></label>
<label>Pitch/velocidade <input type="range" id="pr" min=".5" max="2" step=".05"></label>
<label><input type="checkbox" id="pm"> Mudo</label><label><input type="checkbox" id="pl"> Loop</label>
<button id="rs">Voltar ao som original</button><button id="rc">Gravar</button><button id="mi">Ativar MIDI</button><span id="st" role="status"></span>`;
$('pads').after(card);
const sl=(id,t,a,b,s,v='')=>`<label>${t} <input type="range" id="${id}" min="${a}" max="${b}" step="${s}" ${v}></label>`;
card.insertAdjacentHTML('beforeend','<label><input type="checkbox" id="ps"> Solo</label><label>Cor <input type="color" id="pc"></label>'+sl('lp','Passa-baixa',200,20000,100)+sl('hp','Passa-alta',20,5000,20)+sl('dr','Distorção',0,1,.05)+sl('dl','Delay',0,.8,.05)+sl('rv','Reverb',0,1,.05));
const ed=document.createElement('div');ed.className='card bar';
ed.innerHTML='<canvas id="wv" width="900" height="100" style="width:100%" aria-label="Forma de onda"></canvas>'+sl('es','Início',0,1,.005,'value="0"')+sl('ee','Fim',0,1,.005,'value="1"')+sl('fi','Fade-in (s)',0,2,.01,'value="0"')+sl('fo','Fade-out (s)',0,2,.01,'value="0"')+'<label><input type="checkbox" id="no"> Normalizar</label><label><input type="checkbox" id="re"> Reverse</label><button id="pv2">Ouvir prévia</button><button id="ap">Salvar edição</button><button id="ex">Baixar sample</button>';
card.after(ed);
const sq=document.createElement('div');sq.className='card bar';
sq.innerHTML='<label><input type="checkbox" id="st32"> 32 passos</label>'+sl('sw','Swing',0,.6,.05,'value="0"')+'<button id="un">Desfazer</button><button id="re2">Refazer</button>';
$('seq').before(sq);
$('st32').onchange=e=>$('seq').classList.toggle('long',e.target.checked);
const past=[],future=[],snap=()=>JSON.stringify(pat);
const snapshot=()=>{past.push(snap());future.length=0};
$('seq').addEventListener('click',e=>{if(e.target.matches('.step'))snapshot()},true);$('clear').addEventListener('click',snapshot,true);
function travel(from,to){if(!from.length)return;to.push(snap());JSON.parse(from.pop()).forEach((r,i)=>r.forEach((v,c)=>{pat[i][c]=v;cells[i][c].setAttribute('aria-pressed',v)}));save()}
$('un').onclick=()=>travel(past,future);$('re2').onclick=()=>travel(future,past);
function extra(c){if(!$('wv'))return;$('es').value=0;$('ee').value=1;draw()}
function draw(){const cv=$('wv'),g=cv.getContext('2d'),b=buf[sel];g.clearRect(0,0,900,100);g.fillStyle='#22e4ff';g.font='16px sans-serif';
 if(!b)return g.fillText('Importe um som neste pad para editar.',20,55);
 const d=b.getChannelData(0),n=d.length/900;for(let x=0;x<900;x++){let m=0;for(let k=x*n|0;k<(x+1)*n;k++)m=Math.max(m,Math.abs(d[k]||0));g.fillRect(x,50-m*48,1,m*96+1)}
 g.fillStyle='#fff';g.fillRect($('es').value*899,0,2,100);g.fillRect($('ee').value*899,0,2,100)}
function edited(){const b=buf[sel];if(!b)return;const a=Math.floor($('es').value*b.length),z=Math.floor($('ee').value*b.length);if(z-a<2)return;
 const o=ctx.createBuffer(b.numberOfChannels,z-a,b.sampleRate),fi=$('fi').value*b.sampleRate,fo=$('fo').value*b.sampleRate;let peak=0;
 for(let c=0;c<o.numberOfChannels;c++){const d=o.getChannelData(c);d.set(b.getChannelData(c).subarray(a,z));if($('re').checked)d.reverse();for(const v of d)peak=Math.max(peak,Math.abs(v))}
 for(let c=0;c<o.numberOfChannels;c++){const d=o.getChannelData(c);for(let k=0;k<d.length;k++){if($('no').checked&&peak)d[k]*=.98/peak;if(k<fi)d[k]*=k/fi;if(d.length-k<fo)d[k]*=(d.length-k)/fo}}
 return o}
$('es').oninput=$('ee').oninput=draw;
let prev;$('pv2').onclick=()=>{audio();const b=edited();if(!b)return say('Nada para ouvir.');prev?.stop();prev=ctx.createBufferSource();prev.buffer=b;prev.connect(out);prev.start()};
$('ap').onclick=async()=>{audio();const b=edited(),i=sel;if(!b)return say('Nada para salvar.');stop(i);cfg[i].file=wav(b);await decode(i);keep(i);extra(cfg[i]);$('fi').value=$('fo').value=0;$('no').checked=$('re').checked=false;say('Edição salva.')};
$('ex').onclick=()=>{const f=cfg[sel].file;if(!f)return say('Este pad não tem sample.');const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name||cfg[sel].name+'.wav';a.click()};
const say=m=>$('st').textContent=m;
const label=i=>{paint(pads[i],cfg[i].color);document.querySelectorAll('.alt').forEach((e,k)=>{if((k+16)%16===i)paint(e,cfg[i].color)});$('seq').children[i].style.setProperty('--c',cfg[i].color);pads[i].firstChild.textContent=cfg[i].name;$('seq').children[i].firstChild.textContent=cfg[i].name};
function show(){const c=cfg[sel];extra(c);$('pn').value=c.name;$('pv').value=c.vol;$('pp').value=c.pan;$('pr').value=c.rate;$('pm').checked=c.mute;$('pl').checked=c.loop;$('pc').value=c.color;window.syncPicker?.(c.color);$('ps').checked=c.solo;[['lp','lp'],['hp','hp'],['dr','drive'],['dl','delay'],['rv','rev']].forEach(([id,k])=>$(id).value=c[k])}
const store=mode=>db.transaction('pads',mode).objectStore('pads');
function keep(i){if(db)store('readwrite').put(cfg[i],i).onerror=()=>say('Não foi possível salvar.')}
let fx;
function shared(){if(fx)return fx;const d=ctx.createDelay(1),f=ctx.createGain(),r=ctx.createConvolver(),b=ctx.createBuffer(2,ctx.sampleRate*1.5,ctx.sampleRate);
 d.delayTime.value=.3;f.gain.value=.35;d.connect(f);f.connect(d);d.connect(out);
 for(let c=0;c<2;c++){const x=b.getChannelData(c);for(let k=0;k<x.length;k++)x[k]=(Math.random()*2-1)*(1-k/x.length)**3}r.buffer=b;r.connect(out);return fx={d,r}}
function route(i){const c=cfg[i];if(!bus[i]){const n={g:ctx.createGain(),h:ctx.createBiquadFilter(),l:ctx.createBiquadFilter(),w:ctx.createWaveShaper(),p:ctx.createStereoPanner(),ds:ctx.createGain(),rs:ctx.createGain()},x=shared();
  n.h.type='highpass';n.g.connect(n.h);n.h.connect(n.l);n.l.connect(n.w);n.w.connect(n.p);n.p.connect(out);n.p.connect(n.ds);n.ds.connect(x.d);n.p.connect(n.rs);n.rs.connect(x.r);bus[i]=n}
 const n=bus[i];n.g.gain.value=c.mute||(cfg.some(o=>o.solo)&&!c.solo)?0:c.vol;n.p.pan.value=c.pan;n.h.frequency.value=c.hp;n.l.frequency.value=c.lp;n.ds.gain.value=c.delay;n.rs.gain.value=c.rev;
 if(n.k!==c.drive){n.k=c.drive;const k=c.drive*40;n.w.curve=k?Float32Array.from({length:512},(_,j)=>{const x=j/256-1;return(1+k)*x/(1+k*Math.abs(x))}):null}
 return n.g}
async function decode(i){const f=cfg[i].file;buf[i]=f?await ctx.decodeAudioData(await f.arrayBuffer()):null}
function stop(i){if(live[i]){live[i].stop();live[i]=null}}
kit.forEach((synth,i)=>kit[i]=(t,v=1)=>{
 const dest=route(i),g=ctx.createGain();g.gain.value=v;g.connect(dest);
 if(buf[i]){const s=ctx.createBufferSource();s.buffer=buf[i];s.playbackRate.value=cfg[i].rate*tune;s.loop=cfg[i].loop;s.connect(g);if(s.loop){stop(i);live[i]=s}s.start(t)}
 else{const master=out;out=g;synth(t);out=master}
});
window.hit=(i,v)=>{audio();if(i!==sel){sel=i;show()}if(live[i]){stop(i);return}kit[i](ctx.currentTime,v);flash(i)};
$('pn').onchange=e=>{cfg[sel].name=e.target.value||names[sel];label(sel);keep(sel)};
[['pv','vol'],['pp','pan'],['pr','rate'],['pm','mute'],['pl','loop'],['ps','solo'],['pc','color'],['lp','lp'],['hp','hp'],['dr','drive'],['dl','delay'],['rv','rev']].forEach(([id,k])=>$(id).oninput=e=>{
 const c=cfg[sel];c[k]=e.target.type==='checkbox'?e.target.checked:e.target.type==='color'?e.target.value:+e.target.value;bus.forEach((_,i)=>route(i));label(sel);if(!c.loop)stop(sel);keep(sel)});
$('pf').onchange=async e=>{const f=e.target.files[0],i=sel;if(!f)return;audio();const old=cfg[i].file;
 try{cfg[i].file=f;await decode(i);if(i===sel)draw();cfg[i].name=f.name.replace(/\.\w+$/,'').slice(0,14);label(i);show();keep(i);say('Som importado.')}
 catch(x){cfg[i].file=old;say('Arquivo de áudio não reconhecido.')}e.target.value=''};
$('rs').onclick=()=>{stop(sel);cfg[sel].file=null;buf[sel]=null;cfg[sel].name=names[sel];label(sel);show();keep(sel)};
function wav(a){const ch=a.numberOfChannels,n=a.length*ch*2,v=new DataView(new ArrayBuffer(44+n)),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
 w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,a.sampleRate,true);v.setUint32(28,a.sampleRate*ch*2,true);v.setUint16(32,ch*2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n,true);
 const d=[...Array(ch)].map((_,c)=>a.getChannelData(c));for(let i=0,o=44;i<a.length;i++)for(let c=0;c<ch;c++,o+=2)v.setInt16(o,Math.max(-1,Math.min(1,d[c][i]))*32767,true);
 return new Blob([v],{type:'audio/wav'})}
$('rc').onclick=()=>{
 if(rec){rec.stop();rec=null;$('rc').textContent='Gravar';return}
 audio();if(!window.MediaRecorder)return say('Este navegador não grava áudio.');
 const d=ctx.createMediaStreamDestination(),parts=[],master=window.tap||out;master.connect(d);rec=new MediaRecorder(d.stream);
 rec.ondataavailable=e=>parts.push(e.data);
 rec.onstop=async()=>{master.disconnect(d);try{const a=document.createElement('a');a.href=URL.createObjectURL(wav(await ctx.decodeAudioData(await new Blob(parts).arrayBuffer())));a.download='gravacao.wav';a.textContent='Baixar gravação (WAV)';$('st').replaceChildren(a);const m=window.toMp3?.(await ctx.decodeAudioData(await new Blob(parts).arrayBuffer()));if(m){const b=a.cloneNode();b.href=URL.createObjectURL(m);b.download='gravacao.mp3';b.textContent=' Baixar MP3';$('st').append(b)}}catch(x){say('Falha ao gerar o WAV.')}};
 rec.start();$('rc').textContent='Parar gravação';say('Gravando…')};
$('mi').onclick=async()=>{try{const m=await navigator.requestMIDIAccess();
 const bind=()=>{const l=[...m.inputs.values()];l.forEach(d=>d.onmidimessage=({data:[s,n,v]})=>{const i=midiPad(n);if((s&240)===144&&v&&i>=0&&i<16)hit(i,v/127)});say(l.length?'MIDI: '+l.map(d=>d.name).join(', '):'Nenhum controlador conectado.')};
 m.onstatechange=bind;bind()}catch(x){say('MIDI indisponível neste navegador.')}};
show();
try{const open=indexedDB.open('drum-pad-studio',1);open.onupgradeneeded=()=>open.result.createObjectStore('pads');
 open.onsuccess=()=>{db=open.result;cfg.forEach((c,i)=>{store('readonly').get(i).onsuccess=async e=>{if(!e.target.result)return;Object.assign(c,e.target.result);if(c.color==='#253043')c.color=PAL[i];label(i);if(i===sel)show();
  if(c.file){audio();try{await decode(i);if(i===sel)draw()}catch(x){say('Não foi possível abrir um som salvo.')}}}})}}catch(x){say('Armazenamento indisponível.')}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
