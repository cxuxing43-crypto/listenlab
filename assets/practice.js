function player(c){
 const a=$('#track'),range=$('#seek')
 let clip=null,loop=false,timer
 const rate=$('#rate')
 function toggle(){if(!clip&&a.ended)a.currentTime=0;return a.paused?a.play():a.pause()}
 function clear(){clip=null;loop=false;clearInterval(timer);$$('.sounding').forEach(e=>e.classList.remove('sounding'));$$('[data-loop]').forEach(e=>e.classList.remove('selected'))}
 function sync(){
 $('#pos').textContent=clock(a.currentTime)
 range.value=a.currentTime
 if(clip&&a.currentTime>=clip.end-.025){if(loop){a.currentTime=clip.start;a.play()}else{a.pause();clear()}}
 }
 a.ontimeupdate=sync
 a.onplay=()=>{$('#start').innerHTML=ic('pause',22)}
 a.onpause=()=>{$('#start').innerHTML=ic('play',22)}
 a.onended=()=>{if(loop&&clip){a.currentTime=clip.start;a.play()}else clear()}
 $('#start').onclick=run(()=>{clear();if(a.paused)eventLog(c.id,'播放','整段');return toggle()})
 rate.onchange=()=>{a.playbackRate=+rate.value;eventLog(c.id,'调速',rate.value)}
 range.oninput=()=>{clear();a.currentTime=+range.value}
 on('[data-skip]',b=>{clear();a.currentTime=Math.min(a.duration,Math.max(0,a.currentTime+(+b.dataset.skip)))})
 function bind(){
 on('[data-clip],[data-loop]',async b=>{
 const n=+(b.dataset.clip??b.dataset.loop),old=clip
 let same=c.clips[n]===clip&&(b.dataset.loop!==undefined)===loop
 clear()
 if(old&&same&&!a.paused){a.pause();return}
 clip=c.clips[n];loop=b.dataset.loop!==undefined
 eventLog(c.id,loop?'循环':'精听',n+1)
 b.closest('.sentence,.question')?.classList.add('sounding')
 if(loop)b.classList.add('selected')
 a.currentTime=clip.start;timer=setInterval(sync,35);await a.play()
 })
 }
 clean.push(()=>{clear();a.pause();a.removeAttribute('src');a.load()})
 return {bind,stop:()=>{clear();a.pause()}}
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
 if(!tab)tab=!c.quiz?'quiz':!c.dictAnswers?'dict':p.complete?'speak':'lines'
 const panes={quiz:'听力答题',dict:'重点听写',lines:'逐句精听',speak:'口语交作业',files:'资料'}
 if(!Object.hasOwn(panes,tab)||(tab==='dict'&&!c.quiz||['lines','speak'].includes(tab)&&!c.dictAnswers))tab='quiz'
 main.innerHTML=`<button class="link" id="toHome">${ic('back')} 课程中心</button>
 <div class="sectionTitle"><div><small>DAY ${num(id)}　/　${esc(c.topic)}</small><h1>${esc(c.en)}</h1><p>${esc(c.title)}　${esc(c.goal)}</p></div>${ring(p)}</div>
 <div class="practice"><aside><div class="panel player"><div class="art art${id}">${cover(+id)}</div><div class="pad"><div class="line"><strong>听力原声</strong><select id="rate" aria-label="播放速度">${[.75,.85,1,1.25].map(x=>`<option ${x===1?'selected':''} value="${x}">${x} ×</option>`).join('')}</select></div>
 <audio id="track" src="media/${id}.mp3" preload="metadata"></audio>
 <input type="range" min="0" max="${c.secs}" step=".01" value="0" id="seek" aria-label="播放进度">
 <div class="line"><small id="pos">00:00</small><small>${clock(Math.round(c.secs))}</small></div>
 <div class="controls"><button class="icon" data-skip="-5">−5s</button><button class="round" id="start" aria-label="播放或暂停">${ic('play',22)}</button><button class="icon" data-skip="5">+5s</button></div><small>AI 英语语音　·　${c.secs} 秒</small></div></div>
 <div class="panel slim"><div class="line"><b>作业进度</b><small>${p.steps} / ${p.total}</small></div><div class="meter"><i style="width:${percent(p)}%"></i></div><small>首听 · 听写 ${p.types.map(x=>'· '+labels[x]).join(' ')}</small></div></aside>
 <section><div class="tabs stages">${Object.entries(panes).map(([k,v])=>`<button data-tab="${k}" class="${tab===k?'selected':''}" ${k==='dict'&&!c.quiz||['lines','speak'].includes(k)&&!c.dictAnswers?'disabled':''}>${v}</button>`).join('')}</div><section id="work"></section></section></div>`
 const work=$('#work'),audio=player(c)
 activity(+id)
 on('#toHome',()=>go('library'))
 on('[data-tab]',b=>openLesson(id,b.dataset.tab))
 const next=(k)=>btn('下一步 · '+panes[k],'arrow','primary',`data-next="${k}"`)
 const replay=(n)=>btn('听第 '+(n+1)+' 句','volume','lite',`type="button" data-clip="${n}"`)
 const fav=(key)=>btn(c.saved.includes(key)?'已收藏':'收藏','star','lite',`data-fav="${key}"`)
 const refresh=dest=>openLesson(id,dest)
 if(tab==='files')work.innerHTML=`<div class="panel"><h2>本课资料</h2>${fileList(c)}</div>`
 if(tab==='quiz'){
 let review=c.quiz&&retry===undefined

 work.innerHTML=`<div class="notice">${review?`首次听力 <b>${p.first} 分</b>　最近一次 ${c.questions.filter((q,i)=>q.ans===c.quiz[i]).length} / 4 正确`:'先完整听一遍，再听一遍核对细节。完成听写和口语后可以交作业。'}</div>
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
 if(!review)bindForm($('form',work),async d=>{const answers=c.blanks.map((x,i)=>d['b'+i]);saveTry(c,'dict',answers);refresh('dict')})
 }
 if(tab==='lines'){
 eventLog(id,'查看原文')
 work.innerHTML=`<div class="line"><label class="inline"><input id="hideEn" type="checkbox">隐藏英文</label><label class="inline"><input id="zh" type="checkbox">显示中文</label></div>
 ${c.lines.map((x,i)=>`<div class="panel sentence"><small>${num(i+1)}　${clock(x.start)}</small><h3 class="en">${esc(x.text)}</h3><p hidden class="zh">${esc(x.zh)}</p><div class="inline">${replay(i)}${btn('循环','repeat','lite',`data-loop="${i}"`)}${fav('v'+i)}</div></div>`).join('')}
 <div class="panel"><h3>本课表达</h3>${c.vocab.map((v,i)=>`<div class="download"><div><b>${esc(v.word)}</b>　${esc(v.meaning)}</div>${fav('w'+i)}</div>`).join('')}<p>${esc(c.tip)}</p></div>${next('speak')}`
 $('#zh').onchange=e=>{eventLog(id,'翻译',e.target.checked?'开':'关');$$('.zh').forEach(a=>a.hidden=!e.target.checked)}
 $('#hideEn').onchange=e=>$$('.en').forEach(a=>a.hidden=e.target.checked)
 on('[data-fav]',async b=>{let token=b.dataset.fav,on=!c.saved.includes(token);if(on)c.saved.push(token);else c.saved.splice(c.saved.indexOf(token),1);b.innerHTML=ic('star')+(on?'已收藏':'收藏')})
 }
 if(tab==='speak')speaking(c,work)
 on('[data-next]',b=>openLesson(id,b.dataset.next))
 on('#again',()=>go('lesson/'+id+'/'+tab+'/again'))
 audio.bind()
}
