// Render the existing trophy artwork from the broadcast opening as the app icon.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{
 const source=fs.readFileSync(path.join(__dirname,'../broadcast.inc'),'utf8');
 const crest=source.slice(source.indexOf('<defs>'),source.indexOf('<g transform="translate(136 1)"'));
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage();
  const parts=[];
  for(const [type,n] of Object.entries({icp4:16,icp5:32,icp6:64,ic07:128,ic08:256,ic09:512,ic10:1024,ic11:32,ic12:64,ic13:256,ic14:512})){
   const svg='<svg width="'+n+'" height="'+n+'" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="night" x2=".3" y2="1"><stop stop-color="#354e61"/><stop offset=".71" stop-color="#101f2e"/><stop offset="1" stop-color="#08101d"/></linearGradient></defs><rect x="10" y="10" width="180" height="180" rx="41" fill="url(#night)" stroke="#a3b1c1" stroke-width="1"/><g transform="translate(39.5,23) scale(1.03)">'+crest+'</g></svg>';
   const data=await p.evaluate(async ({svg,n})=>{
    const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();
    const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
    canvas.getContext('2d').drawImage(img,0,0);
    return canvas.toDataURL('image/png').split(',')[1]
   },{svg,n});
   const png=Buffer.from(data,'base64');
   const header=Buffer.alloc(8);header.write(type);header.writeUInt32BE(8+png.length,4);parts.push(header,png)
  }
  const icon=Buffer.concat([Buffer.alloc(8),...parts]);icon.write('icns');icon.writeUInt32BE(icon.length,4);
  fs.writeFileSync(path.join(__dirname,'Cup.icns'),icon);
 } finally {await b.close()}
})().catch(e=>{console.error(e.message.slice(0,240));process.exitCode=1})
