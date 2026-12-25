'use strict'
const recipient='3121784374@qq.com'
const encoder=new TextEncoder()
let activeRecording=null
const fmtSize=n=>n<104858?Math.ceil(n/1024)+' KB':(n/1048576).toFixed(2)+' MB'
async function buildFile(c,code){
 if(!window.crypto?.subtle)throw Error('当前浏览器不支持安全加密，请用本地启动器或 HTTPS 打开。')
 flushActive()
 const audio=Object.keys(labels).filter(k=>c.recordings[k]).map(k=>({kind:k,size:c.recordings[k].size}))
 const id=crypto.randomUUID()
 const meta=encoder.encode(JSON.stringify({id,code,course:c.id,at:Date.now(),version:1,
  attempts:c.attempts,events:c.events,saved:c.saved,audio}))
 const length=new Uint8Array(4)
 new DataView(length.buffer).setUint32(0,meta.length)
 const plain=new Blob([length,meta,...audio.map(a=>c.recordings[a.kind])])
 const magic=encoder.encode('LLAB1\n')
 const rsa=await crypto.subtle.importKey('spki',Uint8Array.from(atob(RECEIVER),c=>c.charCodeAt(0)),{name:'RSA-OAEP',hash:'SHA-256'},false,['wrapKey'])
 const secret=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt'])
 const key=await crypto.subtle.wrapKey('raw',secret,rsa,{name:'RSA-OAEP'})
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:magic},secret,await plain.arrayBuffer())
 return new File([magic,key,iv,sealed],`ListenLab-${id.slice(0,12)}.llab`,{type:'application/octet-stream'})
}
function download(file){
 const url=URL.createObjectURL(file),a=document.createElement('a')
 a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),90000)
}
function mailContent(file){
 return {subject:'ListenLab 作业 · '+file.name,body:'老师好，请查收我的听说练习。\r\n加密作业文件为 '+file.name+'。'}
}
const base64Text=text=>btoa(String.fromCharCode(...encoder.encode(text)))
async function mailDraft(file){
 const {body}=mailContent(file)
 const boundary='ListenLab-'+file.name
 const parts=[['X-Unsent: 1','To: '+recipient,'Subject: =?UTF-8?B?'+base64Text('ListenLab 作业 ·')+'?= '+file.name,'MIME-Version: 1.0',
  'Content-Type: multipart/mixed; boundary="'+boundary+'"','','--'+boundary,'Content-Type: text/plain; charset=utf-8',
  'Content-Transfer-Encoding: base64','',base64Text(body).match(/.{1,76}/g).join('\r\n'),'','--'+boundary,
  'Content-Type: application/octet-stream; name="'+file.name+'"',
  'Content-Disposition: attachment; filename="'+file.name+'"','Content-Transfer-Encoding: base64','',''].join('\r\n')]
 // 57 bytes give exactly one MIME line, so chunks never introduce internal padding.
 for(let n=0;n<file.size;n+=57*384){
  const bytes=new Uint8Array(await file.slice(n,n+57*384).arrayBuffer())
  const base=btoa(String.fromCharCode(...bytes))
  parts.push(base.match(/.{1,76}/g).join('\r\n')+'\r\n')
 }
 parts.push('--'+boundary+'--\r\n')
 download(new File(parts,[file.name.slice(0,-5),'eml'].join('.'),{type:'message/rfc822'}))
}
function speaking(c,work,downloadOnly=false,audio=null){
 const prompts={read:`戴上耳机，听到一两个词就跟着说。跟紧原声的重音和停顿，不用等整句播完。
  <div id="shadow" class="shadowBox">
   <div class="line"><b id="shadowCount"></b><label class="inline"><input type="checkbox" id="hideShadow">隐藏英文</label></div>
   <p id="shadowText" lang="en" aria-live="polite"></p>
   <div class="shadowNav"><button id="shadowPrev" class="lite">上一句</button>
   <button class="primary" id="shadowPlay" data-clip="0">播放本句</button>
   <button id="shadowNext" class="lite">下一句</button></div>
   <div class="inline"><button class="lite" id="shadowLoop" data-loop="0">${ic('repeat')} 循环本句</button>
   <button id="shadowChain" class="lite">${ic('play')} 逐句连练</button></div>
   <small>可直接练习。想留下录音时，先点「开始录音」，再播放本句或逐句连练，最后点「结束录音」。</small>
  </div>`,
  retell:`只看关键词，用自己的话复述 30～60 秒。<p class="notice">${esc(c.keywords)}</p>`,
  reply:`${esc(c.role)}<details><summary>增加一点难度</summary><p>${esc(c.twist)}</p></details>`}
 if(!downloadOnly)work.innerHTML=`<div class="notice privacy">口语全部选做，可不录音。每项可录 3 分钟或选择音频文件。请勿说出姓名、学校或联系方式。</div>`+
 Object.entries(labels).map(([k,title])=>`<section class="panel"><div class="line"><h2>${title}</h2><span class="state">选做</span></div><div class="prompt">${prompts[k]}</div>
 <div class="recorder" data-record="${k}"><div class="inline"><button class="rec lite">${ic('mic')} 开始录音</button><span class="recTime">00:00</span>
 <label class="choose">选择音频<input aria-label="${title}选择音频" type="file" hidden accept="audio/*,.mp3,.m4a,.mp4,.wav,.webm,.ogg"></label></div>
 <div class="voicePreview"></div><small>支持 MP3、M4A、WAV、WebM、OGG，单段最多 15 MB。</small></div></section>`).join('')+
 `<details class="panel"><summary>口语参考表达</summary><p>${esc(c.model)}</p></details>`
 work.insertAdjacentHTML(downloadOnly?'afterbegin':'beforeend',`<section id="submission" class="panel submission"><div class="line"><h2>本课作业</h2><span class="state">${ic('lock',14)} 仅教师可解密</span></div>
 <p class="muted" id="bundleInfo"></p>
 <form autocomplete="off" class="sendForm">
 <label>学习代号<input id="code" maxlength="24" placeholder="例如 A017，留空可直接下载" value="${esc(alias)}"></label>
 <small>交给老师时请用固定代号。仅自练可留空，系统会生成临时代号。</small>
 <p id="noticeText" class="muted"></p>
 <button id="deliver" class="primary" type="submit" disabled>${ic('send')} 一键发送作业</button>
 <p role="status" class="status" id="sendStatus"></p></form><div id="receipt"></div>
 ${downloadOnly?`<a class="rowBtn optionalLink" href="#lesson/${c.id}/speak">选做 · 逐句影子跟读与口语录音 ${ic('arrow')}</a>`:''}</section>`)
 const status=$('#sendStatus'),send=$('#deliver'),code=$('#code'),receipt=$('#receipt')
 const mode='file'
 if(c.delivery)code.value=c.delivery.code
 else if(c.enteredCode!==undefined)code.value=c.enteredCode
 function render(){
  const clips=Object.values(c.recordings)
  $('#bundleInfo').textContent=`首听 ${c.p.first} 分　听写 ${c.p.dictation} 分　${clips.length?`已附录音 ${clips.length} 段（${fmtSize(clips.reduce((n,x)=>n+x.size,0))}）`:'未附录音（选做）'}`
  const d=c.delivery
  const done=d?.accepted||(d?.local&&mode==='local')
  send.disabled=!c.p.complete||!!activeRecording||working||!!done||mode==='checking'
  const where={file:`下载的 .llab 文件保存在本机，不会自动发送。`}
  $('#noticeText').innerHTML=`${where[mode]}<br>文件包含本课作答、学习记录、收藏及已添加的录音。`
  const title=d?'重新下载到本地':'下载作业到本地'
  send.innerHTML=ic(done?'check':mode==='file'?'down':'send')+' '+title
  status.className='status'
  status.textContent=activeRecording?'录音中，请先结束录音。':!c.p.complete?'请先完成听力和听写。':d?.accepted?'发信服务器已接收，不需要再手动发送。':
   d?'请在浏览器下载列表查看。需要交给老师时，再选下方的邮件方式。':''
  if(d?.error)status.classList.add('warn')
  receipt.replaceChildren()
  if(d&&!activeRecording)showReceipt(d)
  const ringEl=$('.sectionTitle .state')
  if(ringEl)ringEl.outerHTML=ring(c.p)
  const meter=$('.slim .meter i')
  if(meter){meter.style.width=percent(c.p)+'%';$('.slim .line small').textContent=c.p.steps+' / '+c.p.total}
 }
 function showReceipt(d){
  const f=d.file
  const {subject,body}=mailContent(f)
  const href='mailto:'+recipient+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
  const message=d.accepted?'邮件已交给发信服务器':d.local?'已保存至本机教师收件箱':`邮件提交（可选） · ${recipient}`
  const options=`<div class="mailChoices">
    <div><button id="draft" class="primary">${ic('send')} 生成带附件的邮件</button>
    <small>收件人和作业已自动添加。用支持草稿的邮箱客户端打开下载的 .eml，检查附件后点发送。</small></div>
    <div><a id="openMail" class="lite" target="_blank" rel="noopener noreferrer" href="${esc(href)}">${ic('arrow')} 打开邮箱提交</a>
    <small>自动填写收件人和主题。请手动添加上方的 .llab 文件，再点发送。</small></div>
   </div><p class="status" id="mailHelp" role="status"></p>
   <button id="share" class="lite" hidden>通过系统分享附件</button>`
  receipt.innerHTML=`<div class="receipt"><strong>${ic(d.accepted||d.local?'check':'lock')} ${message}</strong>
  ${d.receipt?`<p class="order">交件编号　${esc(d.receipt)}</p>`:''}
  <p class="status">${esc(f.name)} · ${fmtSize(f.size)}</p>
  ${d.accepted?'':d.local?`<details class="fallback"><summary>另发邮件给老师</summary><p>收件人　${recipient}</p>${options}</details>`:options}
  <div class="inline">
  ${mode==='file'&&!d.accepted?'':`<button id="redownload" class="lite">${ic('down')} 重新下载</button>`}
  <button id="finishSession" class="link">结束并清空本次练习</button></div>
  <small>确认交件后再清空。共用设备请同时删除下载的作业和草稿。</small></div>`
  on('#finishSession',clearSession)
  on('#redownload',()=>download(f))
  on('#openMail',()=>{$('#mailHelp').textContent='请在写信窗口添加 '+f.name+'。如果邮箱没有打开，可以使用上方草稿，或自行登录邮箱发给 '+recipient+'。'})
  on('#draft',async b=>{
   const help=$('#mailHelp')
   b.disabled=true
   help.textContent='正在把加密作业添加到邮件…'
   try{
    await mailDraft(f)
    help.textContent='请从下载列表打开 '+f.name.slice(0,-5)+'.eml，检查后发送。若只能预览，请选「打开邮箱提交」并附上 .llab 文件。'
   }catch(err){help.textContent='草稿生成失败，请打开邮箱并手动添加 .llab 文件。'}
   finally{b.disabled=false}
  })
  if(!d.accepted&&navigator.share&&navigator.canShare?.({files:[f]})){
   $('#share').hidden=false
   on('#share',async()=>{try{$('#mailHelp').textContent='选择邮件应用后，请填写收件人 '+recipient+' 并核对附件。';await navigator.share({files:[f],title:subject,text:'请发送到 '+recipient})}catch(err){if(err.name!=='AbortError')notify('无法分享，请改用下载。')}})
  }
 }
 code.oninput=()=>{c.enteredCode=code.value;if(c.delivery&&code.value.trim()!==c.delivery.code){revise(c);render()}}
 for(const el of $$('[data-record]'))attachRecorder(el,c,render,audio)
 bindForm($('.sendForm'),async(_data,_form,trigger)=>{
  if(working||activeRecording||!c.p.complete||c.delivery?.accepted||send.disabled)return
  const justDownload=true
  const student=code.value.trim()||(justDownload?'练习-'+crypto.randomUUID().slice(0,6):'')
  c.enteredCode=code.value=student
  if(!/^[a-zA-Z0-9\u4e00-\u9fff_-]{2,24}$/.test(student))throw Error('代号请用 2～24 位汉字、字母、数字、短横线或下划线。')
  alias=student
  working=true
  code.disabled=send.disabled=true
  work.inert=true
  status.className='status'
  send.textContent='正在加密…'
  status.textContent='正在本机打包，请勿关闭页面。'
  let msg=''
  try{
   const fresh=c.delivery?.code!==student
   if(fresh)c.delivery={code:student,file:await buildFile(c,student)}
   const d=c.delivery
   download(d.file)
  }catch(e){msg='未完成加密下载。'+e.message}
  finally{working=false;code.disabled=false;work.inert=false;render();if(msg)status.textContent=msg;(mode==='file'&&c.delivery?send:status).scrollIntoView({block:mode==='file'?'start':'center'})}
 })
 render()
}
function attachRecorder(el,c,render,audio){
 const kind=el.dataset.record,b=$('.rec',el),file=$('input',el),area=$('.voicePreview',el),time=$('.recTime',el)
 let stream,rec,url,timer,alive=true
 function release(){clearInterval(timer);stream?.getTracks().forEach(t=>t.stop());if(activeRecording===el)activeRecording=null}
 function show(){
  if(url)URL.revokeObjectURL(url)
  area.replaceChildren()
  const a=c.recordings[kind]
  if(!a)return
  url=URL.createObjectURL(a)
  area.innerHTML=`<audio controls src="${url}"></audio><div class="line"><span class="readyTag">${ic('check',15)} 已加入作业 · ${fmtSize(a.size)}</span><button type="button" class="link discard">移除</button></div>`
  on('.discard',()=>{if(activeRecording)return;delete c.recordings[kind];revise(c);show();render()},area)
 }
 async function use(a){
  if(!a)return
  if(a.size<201||a.size>15*1024**2)return notify('录音太短或超过 15 MB，请重新选择。')
  const h=new Uint8Array(await a.slice(0,12).arrayBuffer()),s=String.fromCharCode(...h)
  if(!(s.startsWith('ID3')||(h[0]===255&&(h[1]&224)===224)||s.startsWith('OggS')||s.startsWith('RIFF')&&s.slice(8)==='WAVE'||s.slice(4,8)==='ftyp'||s.startsWith('\x1aE\xdf\xa3')))return notify('请选用支持的音频文件。')
  if(!alive)return
  c.recordings[kind]=a;revise(c);show();render()
 }
 file.onchange=run(async()=>{if(!activeRecording)await use(file.files[0]);file.value=''})
 function ready(){if(kind==='read')audio?.stop();release();if(!alive)return;b.innerHTML=ic('mic')+' '+(c.recordings[kind]?'重新录音':'开始录音');b.classList.remove('live');file.disabled=b.disabled=false;render()}
 b.onclick=run(async()=>{
  if(rec?.state==='recording'){b.disabled=true;rec.stop();return}
  if(activeRecording)return notify('请先结束另一段录音。')
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return notify('浏览器无法录音，可用系统录音后选择音频。')
  b.disabled=file.disabled=true;activeRecording=el;render()
  try{
   audio?.stop();$$('audio').forEach(a=>a.pause())
   stream=await navigator.mediaDevices.getUserMedia({audio:true})
   if(!alive){release();return}
   const chunks=[]
   rec=new MediaRecorder(stream,{audioBitsPerSecond:64000})
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   rec.onerror=()=>{ready();notify('录音中断，请检查后重录。')}
   rec.onstop=async()=>{try{if(alive)await use(new Blob(chunks,{type:rec.mimeType}))}finally{ready()}}
   rec.start()
   eventLog(c.id,'录制',kind)
   b.disabled=false;b.classList.add('live');b.textContent='■ 结束录音';time.textContent='00:00'
   const start=Date.now();timer=setInterval(()=>{const s=(Date.now()-start)/1000;time.textContent=clock(s);if(s>=180&&rec.state==='recording')rec.stop()},200)
  }catch(e){ready();notify('请授权浏览器使用麦克风，或直接选择音频文件。')}
 })
 clean.push(()=>{alive=false;if(rec?.state==='recording')rec.stop();release();if(url)URL.revokeObjectURL(url)})
 show()
}



