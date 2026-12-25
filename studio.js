// Ajustes por pad, importação de samples, MIDI e gravação em WAV
const cfg=names.map(n=>({name:n,vol:1,pan:0,rate:1,mute:false,loop:false,file:null}));
const buf=[],bus=[],live=[];let sel=0,db,rec;
const card=document.createElement('div');card.className='card bar';
card.innerHTML=`<label>Pad <input id="pn" size="10"></label><label>Importar som <input type="file" id="pf" accept=".wav,.mp3,.ogg,audio/*"></label>
<label>Volume <input type="range" id="pv" min="0" max="1.5" step=".05"></label><label>Pan <input type="range" id="pp" min="-1" max="1" step=".1"></label>
<label>Pitch/velocidade <input type="range" id="pr" min=".5" max="2" step=".05"></label>
<label><input type="checkbox" id="pm"> Mudo</label><label><input type="checkbox" id="pl"> Loop</label>
<button id="rs">Voltar ao som original</button><button id="rc">Gravar</button><button id="mi">Ativar MIDI</button><span id="st" role="status"></span>`;
$('pads').after(card);
const say=m=>$('st').textContent=m;
const label=i=>{pads[i].firstChild.textContent=cfg[i].name;$('seq').children[i].firstChild.textContent=cfg[i].name};
function show(){const c=cfg[sel];$('pn').value=c.name;$('pv').value=c.vol;$('pp').value=c.pan;$('pr').value=c.rate;$('pm').checked=c.mute;$('pl').checked=c.loop}
const store=mode=>db.transaction('pads',mode).objectStore('pads');
function keep(i){if(db)store('readwrite').put(cfg[i],i).onerror=()=>say('Não foi possível salvar.')}
function route(i){if(!bus[i]){const g=ctx.createGain(),p=ctx.createStereoPanner();g.connect(p);p.connect(out);bus[i]={g,p}}
 bus[i].g.gain.value=cfg[i].mute?0:cfg[i].vol;bus[i].p.pan.value=cfg[i].pan;return bus[i].g}
async function decode(i){const f=cfg[i].file;buf[i]=f?await ctx.decodeAudioData(await f.arrayBuffer()):null}
function stop(i){if(live[i]){live[i].stop();live[i]=null}}
kit.forEach((synth,i)=>kit[i]=(t,v=1)=>{
 const dest=route(i),g=ctx.createGain();g.gain.value=v;g.connect(dest);
 if(buf[i]){const s=ctx.createBufferSource();s.buffer=buf[i];s.playbackRate.value=cfg[i].rate;s.loop=cfg[i].loop;s.connect(g);if(s.loop){stop(i);live[i]=s}s.start(t)}
 else{const master=out;out=g;synth(t);out=master}
});
window.hit=(i,v)=>{audio();if(i!==sel){sel=i;show()}if(live[i]){stop(i);return}kit[i](ctx.currentTime,v);flash(i)};
$('pn').onchange=e=>{cfg[sel].name=e.target.value||names[sel];label(sel);keep(sel)};
[['pv','vol'],['pp','pan'],['pr','rate'],['pm','mute'],['pl','loop']].forEach(([id,k])=>$(id).oninput=e=>{
 const c=cfg[sel];c[k]=e.target.type==='checkbox'?e.target.checked:+e.target.value;if(bus[sel])route(sel);if(!c.loop)stop(sel);keep(sel)});
$('pf').onchange=async e=>{const f=e.target.files[0],i=sel;if(!f)return;audio();const old=cfg[i].file;
 try{cfg[i].file=f;await decode(i);cfg[i].name=f.name.replace(/\.\w+$/,'').slice(0,14);label(i);show();keep(i);say('Som importado.')}
 catch(x){cfg[i].file=old;say('Arquivo de áudio não reconhecido.')}e.target.value=''};
$('rs').onclick=()=>{stop(sel);cfg[sel].file=null;buf[sel]=null;cfg[sel].name=names[sel];label(sel);show();keep(sel)};
function wav(a){const ch=a.numberOfChannels,n=a.length*ch*2,v=new DataView(new ArrayBuffer(44+n)),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
 w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,a.sampleRate,true);v.setUint32(28,a.sampleRate*ch*2,true);v.setUint16(32,ch*2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n,true);
 const d=[...Array(ch)].map((_,c)=>a.getChannelData(c));for(let i=0,o=44;i<a.length;i++)for(let c=0;c<ch;c++,o+=2)v.setInt16(o,Math.max(-1,Math.min(1,d[c][i]))*32767,true);
 return new Blob([v],{type:'audio/wav'})}
$('rc').onclick=()=>{
 if(rec){rec.stop();rec=null;$('rc').textContent='Gravar';return}
 audio();if(!window.MediaRecorder)return say('Este navegador não grava áudio.');
 const d=ctx.createMediaStreamDestination(),parts=[],master=out;master.connect(d);rec=new MediaRecorder(d.stream);
 rec.ondataavailable=e=>parts.push(e.data);
 rec.onstop=async()=>{master.disconnect(d);try{const a=document.createElement('a');a.href=URL.createObjectURL(wav(await ctx.decodeAudioData(await new Blob(parts).arrayBuffer())));a.download='gravacao.wav';a.textContent='Baixar gravação (WAV)';$('st').replaceChildren(a)}catch(x){say('Falha ao gerar o WAV.')}};
 rec.start();$('rc').textContent='Parar gravação';say('Gravando…')};
$('mi').onclick=async()=>{try{const m=await navigator.requestMIDIAccess();
 const bind=()=>{const l=[...m.inputs.values()];l.forEach(d=>d.onmidimessage=({data:[s,n,v]})=>{const i=n-36;if((s&240)===144&&v&&i>=0&&i<8)hit(i,v/127)});say(l.length?'MIDI: '+l.map(d=>d.name).join(', '):'Nenhum controlador conectado.')};
 m.onstatechange=bind;bind()}catch(x){say('MIDI indisponível neste navegador.')}};
show();
try{const open=indexedDB.open('drum-pad-studio',1);open.onupgradeneeded=()=>open.result.createObjectStore('pads');
 open.onsuccess=()=>{db=open.result;cfg.forEach((c,i)=>{store('readonly').get(i).onsuccess=async e=>{if(!e.target.result)return;Object.assign(c,e.target.result);label(i);if(i===sel)show();
  if(c.file){audio();try{await decode(i)}catch(x){say('Não foi possível abrir um som salvo.')}}}})}}catch(x){say('Armazenamento indisponível.')}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
