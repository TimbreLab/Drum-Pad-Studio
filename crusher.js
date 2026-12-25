registerProcessor('crusher',class extends AudioWorkletProcessor{
 static get parameterDescriptors(){return[{name:'bits',defaultValue:16,minValue:2,maxValue:16}]}
 process([inp],[out],p){const s=Math.pow(2,p.bits[0]-1);
  out.forEach((o,c)=>{const x=inp[c]||inp[0];if(x)for(let i=0;i<o.length;i++)o[i]=p.bits[0]>=16?x[i]:Math.round(x[i]*s)/s});return true}
});
