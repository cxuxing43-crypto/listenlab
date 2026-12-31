function player(c){
 const a=$('#track'),range=$('#seek'),rate=$('#rate')
 let clip=null,button=null,timer,gap,index=0
 const shadowing=()=>!!button?.closest('#shadow')
 function showLine(n){
  index=n
  $('#shadowCount').textContent=`第 ${n+1} / ${c.lines.length} 句`
  $('#shadowText').textContent=c.lines[n].text
  $('#shadowPrev').disabled=n===0
  $('#shadowNext').disabled=n===c.lines.length-1
  $('#shadowPlay').dataset.clip=n
  $('#shadowLoop').dataset.loop=n
 }
 function clear(){
  clearInterval(timer);clearTimeout(gap)
  if(button){
   button.classList.remove('selected')
   button.setAttribute('aria-pressed','false')
   button.closest('.sentence,.question,.shadowBox')?.classList.remove('sounding')
   if(shadowing())button.innerHTML=button.dataset.idle
  }
  clip=null;button=null
 }
 function stop(){clear();a.pause()}
 async function play(b,n){
  clear()
  button=b;clip=c.clips[n]
  if(shadowing()){
   showLine(n)
   b.innerHTML=ic('pause',15)+' 停止'
   eventLog(c.id,'影子跟读',n+1)
  }else eventLog(c.id,b.hasAttribute('data-loop')?'循环':'精听',n+1)
  b.closest('.sentence,.question,.shadowBox')?.classList.add('sounding')
  b.classList.add('selected')
  b.setAttribute('aria-pressed','true')
  a.currentTime=clip.start
  timer=setInterval(sync,30)
  try{await a.play()}catch(err){
   if(button===b&&err.name!=='AbortError'){stop();notify('原声播放失败，请检查网络后再试。')}
  }
 }
 function endClip(){
  if(!clip)return
  const b=button
  if(b.hasAttribute('data-loop')){
   a.currentTime=clip.start
   a.play().catch(()=>{if(button===b)stop()})
  }else if(b.id==='shadowChain'&&index+1<c.clips.length){
   clip=null;clearInterval(timer);a.pause()
   gap=setTimeout(()=>play(b,index+1),750)
  }else stop()
 }
 function sync(){
  $('#pos').textContent=clock(a.currentTime)
  range.value=a.currentTime
  if(clip&&!a.seeking&&a.currentTime>=clip.end-.025)endClip()
 }
 a.ontimeupdate=sync
 a.onplay=()=>{$('#start').innerHTML=ic('pause',22)}
 a.onpause=()=>{$('#start').innerHTML=ic('play',22)}
 a.onended=endClip
 $('#start').onclick=run(()=>{
  clear()
  if(!a.paused)return a.pause()
  if(a.ended)a.currentTime=0
  eventLog(c.id,'播放','整段');return a.play()
 })
 rate.onchange=()=>{a.playbackRate=+rate.value;eventLog(c.id,'调速',rate.value)}
 range.oninput=()=>{clear();a.currentTime=+range.value}
 on('[data-skip]',b=>{clear();a.currentTime=Math.min(a.duration||c.secs,Math.max(0,a.currentTime+(+b.dataset.skip)))})
 function bind(){
  if($('#shadow')){
   showLine(0)
   for(const b of $$('#shadowPlay,#shadowLoop,#shadowChain'))b.dataset.idle=b.innerHTML
   $('#hideShadow').onchange=e=>{$('#shadowText').hidden=e.target.checked}
   on('#shadowPrev',()=>play($('#shadowPlay'),index-1))
   on('#shadowNext',()=>play($('#shadowPlay'),index+1))
  }
  on('[data-clip],[data-loop],#shadowChain',b=>{
   if(button===b)return stop()
   return play(b,+(b.dataset.clip??b.dataset.loop??index))
  })
 }
 clean.push(()=>{stop();a.ontimeupdate=a.onplay=a.onpause=a.onended=null;a.removeAttribute('src');a.load()})
 return {bind,stop}
}
function activity(id){
 let t=Date.now(),seconds=0
 const touch=()=>{t=Date.now()}
 const flush=()=>{if(seconds)eventLog(id,'学习秒数',seconds);seconds=0}
 flushActive=flush
 const tick=setInterval(()=>{if(!document.hidden&&(Date.now()-t<45000||$('#track')?.paused===false))seconds++;if(seconds>=30)flush()},1000)
 for(const a of ['pointerdown','keydown','scroll'])document.addEventListener(a,touch)
 window.addEventListener('pagehide',flush)
 clean.push(()=>{clearInterval(tick);flush();flushActive=()=>{};window.removeEventListener('pagehide',flush);for(const a of ['pointerdown','keydown','scroll'])document.removeEventListener(a,touch)})
}
async function practice(id,tab,retry){
 if(!findC(id))throw Error('没有找到这节课。')
 const c=findC(id)
const p=c.p
 if(!tab)tab=c.quiz?'dict':'quiz'
 const panes={quiz:'听力答题',dict:'重点听写',lines:'逐句精听',speak:'口语选做',files:'资料'}
 if(!Object.hasOwn(panes,tab)||(tab==='dict'&&!c.quiz||['lines','speak'].includes(tab)&&!c.dictAnswers))tab='quiz'
 main.innerHTML=`<button class="link" id="toHome">${ic('back')} 课程中心</button>
 <div class="sectionTitle"><div><small>DAY ${num(id)}　/　${esc(c.topic)}</small><h1>${esc(c.en)}</h1><p>${esc(c.title)}　${esc(seniorInfo[id]&&!c.quiz?seniorInfo[id].who+' · 原创模拟':c.goal)}</p></div>${ring(p)}</div>
 <div class="practice"><aside><div class="panel player"><div class="art art${id}">${cover(+id)}</div><div class="pad"><div class="line"><strong>听力原声</strong><select id="rate" aria-label="播放速度">${[.75,.85,1,1.25].map(x=>`<option ${x===1?'selected':''} value="${x}">${x} ×</option>`).join('')}</select></div>
 <audio id="track" src="media/${id}.mp3" preload="metadata"></audio>
 <input type="range" min="0" max="${c.secs}" step=".01" value="0" id="seek" aria-label="播放进度">
 <div class="line"><small id="pos">00:00</small><small>${clock(Math.round(c.secs))}</small></div>
 <div class="controls"><button class="icon" data-skip="-5">−5s</button><button class="round" id="start" aria-label="播放或暂停">${ic('play',22)}</button><button class="icon" data-skip="5">+5s</button></div><small>AI 英语语音　·　${Math.round(c.secs)} 秒</small></div></div>
 <div class="panel slim"><div class="line"><b>必做进度</b><small>${p.steps} / ${p.total}</small></div><div class="meter"><i style="width:${percent(p)}%"></i></div><small>听力答题 · 重点听写</small></div></aside>
 <section><div class="tabs stages">${Object.entries(panes).map(([k,v])=>`<button data-tab="${k}" class="${tab===k?'selected':''}" ${k==='dict'&&!c.quiz||['lines','speak'].includes(k)&&!c.dictAnswers?'disabled':''}>${v}</button>`).join('')}</div><section id="work"></section></section></div>`
 const work=$('#work'),audio=player(c)
 activity(+id)
 if(seniorInfo[id])$('#toHome').innerHTML=ic('back')+' 高三专题听力'
 on('#toHome',()=>go(seniorInfo[id]?'library/senior':'library'))
 on('[data-tab]',b=>openLesson(id,b.dataset.tab))
 const next=(k)=>btn('下一步 · '+panes[k],'arrow','primary',`data-next="${k}"`)
 const replay=(n)=>btn('听第 '+(n+1)+' 句','volume','lite',`type="button" data-clip="${n}"`)
 const fav=(key)=>btn(c.saved.includes(key)?'已收藏':'收藏','star','lite',`data-fav="${key}"`)
 const refresh=dest=>openLesson(id,dest)
 if(tab==='files')work.innerHTML=`<div class="panel"><h2>本课资料</h2>${fileList(c)}</div>`
 if(tab==='quiz'){
 let review=c.quiz&&retry===undefined

 work.innerHTML=`<div class="notice">${review?`首次听力 <b>${p.first} 分</b>　最近一次 ${c.questions.filter((q,i)=>q.ans===c.quiz[i]).length} / 4 正确`:'先完整听一遍，再听一遍核对细节。完成听力和听写即可下载作业，口语录音选做。'}</div>
 <form>${c.questions.map((q,i)=>`<div class="panel question"><small>QUESTION ${num(i+1)}　/　${esc(q.skill)}</small><h3>${esc(q.q)}</h3>
 ${q.options.map((o,j)=>`<label class="option ${review?(j===q.ans?'correct':j===c.quiz[i]?'wrong':''):''}"><input type="radio" name="q${i}" value="${j}" ${review?'disabled '+(j===c.quiz[i]?'checked':''):'required'}><span>${'ABC'[j]}.　${esc(o)}</span>${review&&q.ans===j?ic('check'):''}</label>`).join('')}
 ${review?`<p class="reason">${esc(q.why)}</p>${replay(q.line)}`:''}</div>`).join('')}
 ${review?'':btn('提交听力答案','check','primary','type="submit"')}</form>
 ${review?`<div class="line">${btn('重练','repeat','lite','id="again"')}${next('dict')}</div>`:''}`
 if(!review)bindForm($('form',work),async d=>{const answers=c.questions.map((q,i)=>+d['q'+i]);saveTry(c,'quiz',answers);refresh('quiz')})
 }
 if(tab==='dict'){
 let review=c.dictAnswers&&retry===undefined
 work.innerHTML=`<div class="notice">${review?'本次听写 '+p.dictation+' 分':'播放每个句子，补全空缺的单词或短语。实在没听清，可以输入问号。'}</div><form>${c.blanks.map((v,i)=>`<div class="panel question"><div class="line"><small>DICTATION ${num(i+1)}</small>${replay(v.line)}</div><h3>${esc(v.prompt)}</h3><input aria-label="第${i+1}空" maxlength="240" autocomplete="off" placeholder="写下你听到的内容" spellcheck="false" name="b${i}" ${review?`disabled value="${esc(c.dictAnswers[i])}"`:'required'}>${review?`<p class="${c.checks[i]?'yes':'error'}">${c.checks[i]?'正确':'正确写法'}　${esc(c.vocab[i].word)}　${esc(c.vocab[i].meaning)}</p>`:''}</div>`).join('')}${review?'':btn('提交听写','check','primary','type="submit"')}</form>${review?`<div class="line">${btn('重练','repeat','lite','id="again"')}${next('lines')}</div>`:''}`
 if(review)speaking(c,work,true)
 if(!review)bindForm($('form',work),async d=>{const answers=c.blanks.map((x,i)=>d['b'+i]);saveTry(c,'dict',answers);refresh('dict')})
 }
 if(tab==='lines'){
 eventLog(id,'查看原文')
 work.innerHTML=`<div class="line"><label class="inline"><input id="hideEn" type="checkbox">隐藏英文</label><label class="inline"><input id="zh" type="checkbox">显示中文</label></div>
 ${c.lines.map((x,i)=>`<div class="panel sentence"><small>${num(i+1)}　${clock(x.start)}　${esc(x.speaker)}</small><h3 class="en">${esc(x.text)}</h3><p hidden class="zh">${esc(x.zh)}${x.note?`<br><small>听辨提示　${esc(x.note)}</small>`:''}</p><div class="inline">${replay(i)}${btn('循环','repeat','lite',`data-loop="${i}"`)}${fav('v'+i)}</div></div>`).join('')}
 <div class="panel"><h3>本课表达</h3>${c.vocab.map((v,i)=>`<div class="download"><div><b>${esc(v.word)}</b>　${esc(v.meaning)}</div>${fav('w'+i)}</div>`).join('')}<p>${esc(c.tip)}</p></div>${c.source?`<details class="panel"><summary>素材出处与改编说明</summary><p>${esc(c.source)}</p><a target="_blank" rel="noopener noreferrer" href="${esc(c.source_url)}">阅读原素材 ↗</a></details>`:''}${next('speak')}`
 $('#zh').onchange=e=>{eventLog(id,'翻译',e.target.checked?'开':'关');$$('.zh').forEach(a=>a.hidden=!e.target.checked)}
 $('#hideEn').onchange=e=>$$('.en').forEach(a=>a.hidden=e.target.checked)
 on('[data-fav]',async b=>{let token=b.dataset.fav,on=!c.saved.includes(token);if(on)c.saved.push(token);else c.saved.splice(c.saved.indexOf(token),1);if(!c.delivery?.accepted&&!c.delivery?.local)c.delivery=null;b.innerHTML=ic('star')+(on?'已收藏':'收藏')})
 }
 if(tab==='speak'){speaking(c,work,false,audio);if(c.writing)extension(c,work)}
 on('[data-next]',b=>openLesson(id,b.dataset.next))
 on('#again',()=>go('lesson/'+id+'/'+tab+'/again'))
 audio.bind()
}
