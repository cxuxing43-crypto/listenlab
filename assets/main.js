'use strict'
const $=(sel,p=document)=>p.querySelector(sel), $$=(sel,p=document)=>[...p.querySelectorAll(sel)]
const esc=x=>String(x??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]))
const main=$('#main'),modal=$('#modal'),num=n=>String(n).padStart(2,'0'),clock=x=>`${num(Math.floor(x/60))}:${num(Math.floor(x%60))}`, labels={read:'逐句影子跟读',retell:'脱稿复述',reply:'情境应答'}
function notify(s){clearTimeout(toastTimer);$('#toast').textContent=s;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3600)}
const run=fn=>async e=>{try{await fn(e)}catch(x){if(modal.open){let el=$('.error',modal);if(!el){el=document.createElement('p');el.className='error';modal.append(el)}el.textContent=x.message;el.scrollIntoView({block:'nearest'})}else notify(x.message)}}
const on=(s,fn,p=document)=>$$(s,p).forEach(b=>b.onclick=run(()=>fn(b)))
function bindForm(f,fn){f.onsubmit=run(async e=>{e.preventDefault();let b=e.submitter||$('button[type=submit]',f);if(b&&b.id!=='deliver')b.disabled=true;try{await fn(Object.fromEntries(new FormData(f)),f,b)}finally{if(b&&b.id!=="deliver")b.disabled=false}})}
function go(loc){if(location.hash==='#'+loc)route();else location.hash=loc}
function btn(text,k='',cls='primary',extra=''){return `<button class="${cls}" ${extra}>${k?ic(k):''}${text}</button>`}
function title(t,sub='',right=''){return `<div class="sectionTitle"><div><h1>${t}</h1>${sub?`<p class="muted">${sub}</p>`:''}</div>${right}</div>`}
function empty(t){return `<div class="blank">${ic('book',30)}<p>${t}</p></div>`}
function pop(t,body,wide=false){modal.className=wide?'wide':'';modal.innerHTML=`<div class="line"><h2>${t}</h2>${btn('','close','icon','id="closeModal" aria-label="关闭"')}</div>${body}`;if(!modal.open)modal.showModal();$('#closeModal').onclick=()=>modal.close()}
modal.addEventListener('close',()=>{modal.querySelectorAll('audio').forEach(a=>a.pause());modal.innerHTML=''})
const percent=p=>p?Math.round(100*p.steps/p.total):0
function ring(p){return `<span class="state ${p.complete?'done':''}">${p.complete?'已完成':p.steps?'进行中':'待学习'}</span>`}
function cards(items){
 return `<div class="cards">${items.map(c=>`<button class="card" data-course="${c.id}"><div class="art art${c.id}"><span class="day">DAY ${num(c.id)}</span>${cover(c.id)}<span class="duration">${ic('wave',14)}${clock(Math.round(c.secs))}</span></div><div class="cardText">${seniorInfo[c.id]&&location.hash==='#library/senior'?`<small class="scene">${esc(seniorInfo[c.id].who)} · ${esc(seniorGroups[seniorInfo[c.id].group])}</small>`:''}<div class="line"><h3 lang="en">${esc(c.en)}</h3>${ic('right',16)}</div><div class="line"><span class="muted">${esc(c.title)}</span>${c.p?ring(c.p):`<span class="level">${ic('bars',14)}${['基础','进阶','挑战'][c.level-1]}</span>`}</div>${c.p?`<div class="meter"><i style="width:${percent(c.p)}%"></i></div>`:''}</div></button>`).join('')}</div>`+(items.length?'':empty('这里还没有课程。'))
}
function wave(){
 return `<div class="wave">${Array.from({length:54},(_,i)=>`<b style="height:${13+Math.abs(Math.round(75*Math.sin(i*1.79)*Math.sin(i*.19)))+i%4}%"></b>`).join('')}</div>`
}
function home(){
 if(!courses.length){main.innerHTML=empty('暂无课程。');return}
 const c=courses.find(x=>!x.p?.complete)||courses[0], count=courses.filter(x=>x.p?.complete).length
 main.innerHTML=`<section class="hero"><div class="heroText"><div class="over"><span class="spark"></span>今日练习 <em></em> DAY ${num(c.id)}</div><h1 lang="en">${esc(c.en)}</h1><h2>${esc(c.title)}</h2><div class="meta"><span>${ic('book',16)}${esc(c.topic)}</span><span>${ic('clock',16)}约 15 分钟</span><span>${ic('bars',16)}${['基础','进阶','挑战'][c.level-1]}</span></div><div class="heroButtons"><button class="gold" data-course="${c.id}">${c.p?.complete?'再练一次':c.p?.steps?'继续练习':'开始练习'}${ic('arrow')}</button><button class="listen" aria-label="试听本课音频" id="sample"><i>${ic('play',15)}</i>${wave()}<small>${clock(Math.round(c.secs))}</small></button></div></div><img src="assets/hero.svg" alt="" class="heroArt"></section>
 <div class="study"><strong>${count===courses.length?'本次练习已完成':'本次学习进度'}</strong><div class="meter"><i style="width:${count*100/courses.length}%"></i></div><span>已完成 ${count} / ${courses.length} 课</span></div>
 <a href="gaokao/" target="_blank" rel="noopener noreferrer" class="line" style="margin:18px 0;padding:16px clamp(14px,2.2vw,24px);background:var(--mint);border-radius:var(--radius);color:var(--forest);gap:12px">
   <span class="inline" style="gap:6px 16px"><strong style="display:inline-flex;align-items:center;gap:9px;font-size:18px">${ic('wave',22)}高考听力</strong><span style="font-size:14px;font-weight:500">2022–2026 全国卷 · 7 套原卷 · 逐句跟读</span></span>
   <span class="more" style="white-space:nowrap;margin-left:auto">进入练习 ${ic('arrow',17)}</span>
 </a>
 <a href="#library/senior" class="line seniorEntry"><span class="inline"><strong>${ic('listen',22)}高三专题听力</strong><span>DAY 08–24　·　17 课　·　按考点选练</span></span><span class="more">进入专题 ${ic('arrow',17)}</span></a>
 <div id="resume"></div><div class="sectionTitle"><div class="inline"><h2>听说课程</h2><span class="count">${courses.length} 课</span></div><a href="#library" class="more">全部课程 ${ic('arrow',16)}</a></div>${cards(courses)}`
 showResume()
 const sample=$('#sample')
 if(sample){
 let a=new Audio('media/'+c.id+'.mp3')
 clean.push(()=>a.pause())
 sample.onclick=run(async()=>{if(a.paused){await a.play();eventLog(c.id,'播放','首页试听')}else a.pause()})
 a.onplay=()=>{$('i',sample).innerHTML=ic('pause',14)}
 a.onpause=()=>{$('i',sample).innerHTML=ic('play',14)}
 a.ontimeupdate=()=>{$$('b',sample).forEach((b,i)=>b.classList.toggle('played',i/54<a.currentTime/a.duration));$('small',sample).textContent=clock(Math.max(0,Math.ceil(c.secs-a.currentTime)))}
 }

 on('[data-course]',b=>openLesson(b.dataset.course))
}
function library(){
 if(location.hash==='#library/senior')return seniorLibrary()
 main.innerHTML=title('课程中心','按难度筛选，或按课程标题和话题搜索。','<a class="more" href="#library/senior">高三专题听力 '+ic('arrow',16)+'</a>')+`<div class="filters"><div id="chips" class="tabs">${['全部','基础','进阶','挑战'].map((x,i)=>`<button data-level="${i}" class="${!i?'selected':''}">${x}</button>`).join('')}</div><label class="search">${ic('search')}<input id="query" placeholder="搜索课程" type="search"></label></div><section id="list"></section>`
 let level=0
 const show=()=>{let q=$('#query').value.toLowerCase();$('#list').innerHTML=cards(courses.filter(c=>(!level||c.level===level)&&[num(c.id),c.topic,c.title,c.en].join(' ').toLowerCase().includes(q)));on('[data-course]',b=>openLesson(b.dataset.course))}
 on('[data-level]',b=>{level=+b.dataset.level;$$('[data-level]').forEach(x=>x.classList.toggle('selected',x===b));show()});$('#query').oninput=show;show()
}
function fileList(c){
 let id=c.id
 let types=[['questions','听力试题'],['english','纯英文原文'],['bilingual','中英对照'],['words','表达与搭配'],['practice','听写与口语']]

 return `<div class="downloads"><div class="download"><span>${ic('listen')} 课程原声</span><a download href="media/${id}.mp3">MP3 ${ic('down',15)}</a></div>${types.map(([k,n])=>`<div class="download"><span>${ic('file')} ${n}</span><span>${['pdf','docx'].map(x=>`<a download href="files/${id}/${k}.${x}">${x==='pdf'?'PDF':'Word'} ${ic('down',15)}</a>`).join('')}</span></div>`).join('')}<a class="primary" download href="files/${id}/Lesson-${num(id)}.zip">${ic('down')} 打包下载整课资料</a></div>`
}
function files(){
 main.innerHTML=title('资料下载','每课提供 MP3、可编辑 Word 和打印版 PDF。')+`<section class="panel" id="exam-files"><h2>高考听力</h2><p>每套含 20 道试题和空白答题栏，配整卷录音。</p><div class="download"><span>${ic('file')} 2026 全国Ⅰ卷</span><span><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2026 全国Ⅰ卷听力试题 PDF" download="2026 全国Ⅰ卷-英语听力试题.pdf" href="gaokao/files/2026-1.pdf">PDF ${ic('down',15)}</a><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2026 全国Ⅰ卷听力试题 Word" download="2026 全国Ⅰ卷-英语听力试题.docx" href="gaokao/files/2026-1.docx">Word ${ic('down',15)}</a><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2026 全国Ⅰ卷听力录音 MP3" download="2026 全国Ⅰ卷-英语听力录音.mp3" href="gaokao/media/2026-1.mp3">MP3 ${ic('down',15)}</a></span></div><div class="download"><span>${ic('file')} 2026 全国Ⅱ卷</span><span><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2026 全国Ⅱ卷听力试题 PDF" download="2026 全国Ⅱ卷-英语听力试题.pdf" href="gaokao/files/2026-2.pdf">PDF ${ic('down',15)}</a><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2026 全国Ⅱ卷听力试题 Word" download="2026 全国Ⅱ卷-英语听力试题.docx" href="gaokao/files/2026-2.docx">Word ${ic('down',15)}</a><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2026 全国Ⅱ卷听力录音 MP3" download="2026 全国Ⅱ卷-英语听力录音.mp3" href="gaokao/media/2026-2.mp3">MP3 ${ic('down',15)}</a></span></div><div class="download"><span>${ic('file')} 2025 新课标Ⅰ卷</span><span><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2025 新课标Ⅰ卷听力试题 PDF" download="2025 新课标Ⅰ卷-英语听力试题.pdf" href="gaokao/files/2025-1.pdf">PDF ${ic('down',15)}</a><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2025 新课标Ⅰ卷听力试题 Word" download="2025 新课标Ⅰ卷-英语听力试题.docx" href="gaokao/files/2025-1.docx">Word ${ic('down',15)}</a><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2025 新课标Ⅰ卷听力录音 MP3" download="2025 新课标Ⅰ卷-英语听力录音.mp3" href="gaokao/media/2025-1.mp3">MP3 ${ic('down',15)}</a></span></div><div class="download"><span>${ic('file')} 2024 新课标Ⅰ卷</span><span><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2024 新课标Ⅰ卷听力试题 PDF" download="2024 新课标Ⅰ卷-英语听力试题.pdf" href="gaokao/files/2024-1.pdf">PDF ${ic('down',15)}</a><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2024 新课标Ⅰ卷听力试题 Word" download="2024 新课标Ⅰ卷-英语听力试题.docx" href="gaokao/files/2024-1.docx">Word ${ic('down',15)}</a><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2024 新课标Ⅰ卷听力录音 MP3" download="2024 新课标Ⅰ卷-英语听力录音.mp3" href="gaokao/media/2024-1.mp3">MP3 ${ic('down',15)}</a></span></div><div class="download"><span>${ic('file')} 2024 新课标Ⅱ卷</span><span><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2024 新课标Ⅱ卷听力试题 PDF" download="2024 新课标Ⅱ卷-英语听力试题.pdf" href="gaokao/files/2024-2.pdf">PDF ${ic('down',15)}</a><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2024 新课标Ⅱ卷听力试题 Word" download="2024 新课标Ⅱ卷-英语听力试题.docx" href="gaokao/files/2024-2.docx">Word ${ic('down',15)}</a><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2024 新课标Ⅱ卷听力录音 MP3" download="2024 新课标Ⅱ卷-英语听力录音.mp3" href="gaokao/media/2024-2.mp3">MP3 ${ic('down',15)}</a></span></div><div class="download"><span>${ic('file')} 2023 新课标Ⅰ·Ⅱ卷</span><span><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2023 新课标Ⅰ·Ⅱ卷听力试题 PDF" download="2023 新课标Ⅰ·Ⅱ卷-英语听力试题.pdf" href="gaokao/files/2023-1.pdf">PDF ${ic('down',15)}</a><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2023 新课标Ⅰ·Ⅱ卷听力试题 Word" download="2023 新课标Ⅰ·Ⅱ卷-英语听力试题.docx" href="gaokao/files/2023-1.docx">Word ${ic('down',15)}</a><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2023 新课标Ⅰ·Ⅱ卷听力录音 MP3" download="2023 新课标Ⅰ·Ⅱ卷-英语听力录音.mp3" href="gaokao/media/2023-1.mp3">MP3 ${ic('down',15)}</a></span></div><div class="download"><span>${ic('file')} 2022 新高考Ⅰ·Ⅱ卷</span><span><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2022 新高考Ⅰ·Ⅱ卷听力试题 PDF" download="2022 新高考Ⅰ·Ⅱ卷-英语听力试题.pdf" href="gaokao/files/2022-1.pdf">PDF ${ic('down',15)}</a><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2022 新高考Ⅰ·Ⅱ卷听力试题 Word" download="2022 新高考Ⅰ·Ⅱ卷-英语听力试题.docx" href="gaokao/files/2022-1.docx">Word ${ic('down',15)}</a><a style="min-height:40px;display:inline-flex;align-items:center" aria-label="下载2022 新高考Ⅰ·Ⅱ卷听力录音 MP3" download="2022 新高考Ⅰ·Ⅱ卷-英语听力录音.mp3" href="gaokao/media/2022-1.mp3">MP3 ${ic('down',15)}</a></span></div></section>`+courses.map(c=>`<details class="panel"><summary>Day ${num(c.id)}　${esc(c.title)}</summary>${fileList(c)}</details>`).join('')
}
async function notebook(){
 const items=collectNotes()
 let types=['全部错题','听力错题','听写错题','收藏词句']
 main.innerHTML=title('错题与收藏','本页只显示当前窗口里的练习。关闭前记得导出作业。')+`<div class="tabs">${types.map((x,i)=>btn(x,'',!i?'selected':'',`data-filter="${i}"`)).join('')}</div><div id="items"></div>`
 function show(i){
 let rows=items.filter(a=>[a.ok!==undefined,a.kind==='quiz',a.kind==='dict',a.ok===undefined][i])
 $('#items').innerHTML=rows.map(a=>`<div class="panel"><div class="line"><small>${esc(a.title)}　${esc(a.skill||'收藏')}</small><span class="state">${a.ok?'已订正':a.kind==='quiz'||a.kind==='dict'?'待复习':'已收藏'}</span></div><h3>${esc(a.q)}</h3>${a.answer?`<p>${esc(a.answer)}</p>`:''}<button class="lite" data-redo="${a.c}/${a.ok===undefined?'lines':a.kind}/${a.i}">${ic('repeat')} ${a.ok===undefined?'回到精听':'重练本课'}</button></div>`).join('')||empty('还没有相应的内容。')
 on('[data-redo]',b=>go('lesson/'+b.dataset.redo))
 }
 on('[data-filter]',b=>{$$('[data-filter]').forEach(x=>x.classList.toggle('selected',x===b));show(+b.dataset.filter)});show(0)
}

const seniorInfo={
 "8": {
  "group": 2,
  "who": "同学对话"
 },
 "9": {
  "group": 1,
  "who": "校园广播"
 },
 "10": {
  "group": 1,
  "who": "同学对话"
 },
 "11": {
  "group": 1,
  "who": "校园新闻"
 },
 "12": {
  "group": 2,
  "who": "编辑部简报"
 },
 "13": {
  "group": 2,
  "who": "博物馆导览"
 },
 "14": {
  "group": 2,
  "who": "学生来稿"
 },
 "15": {
  "group": 3,
  "who": "社团发言"
 },
 "16": {
  "group": 2,
  "who": "校园访谈"
 },
 "17": {
  "group": 1,
  "who": "美术社讲评"
 },
 "18": {
  "group": 3,
  "who": "语音留言"
 },
 "19": {
  "group": 3,
  "who": "行前通知"
 },
 "20": {
  "group": 3,
  "who": "家庭对话"
 },
 "21": {
  "group": 2,
  "who": "社团通知"
 },
 "22": {
  "group": 4,
  "who": "同学对话"
 },
 "23": {
  "group": 4,
  "who": "学生故事"
 },
 "24": {
  "group": 4,
  "who": "社区广播"
 }
}
const seniorGroups=['全部','数字与细节','推断与态度','计划与变化','习语与语境']
function seniorLibrary(){
 const items=courses.filter(c=>seniorInfo[c.id])
 main.innerHTML=''+title('高三专题听力','原创模拟 · AI 配音。每课 4 道选择题、3 处听写，口语和写作选做。','<a class="more" href="#library">全部课程 '+ic('arrow',16)+'</a>')+
 `<div class="filters seniorTools"><div class="tabs" id="seniorTopics">${seniorGroups.map((t,i)=>`<button data-scope="${i}" aria-pressed="${!i}" class="${i?'':'selected'}">${t}</button>`).join('')}</div>
 <label class="search">${ic('search')}<input id="query" aria-label="搜索专题课程" placeholder="搜索课名、话题或场景" type="search"></label></div>
 <div class="line"><small role="status" id="seniorCount"></small><a href="#files" class="more">资料下载 ${ic('down',16)}</a></div>
 <section id="list" class="seniorGrid"></section>`
 let focus=0
 const show=()=>{
  const q=$('#query').value.trim().toLowerCase()
  const result=items.filter(c=>{
   const s=seniorInfo[c.id]
   return (!focus||s.group===focus)&&[num(c.id),c.topic,c.title,c.en,s.who,seniorGroups[s.group]].join(' ').toLowerCase().includes(q)
  })
  $('#seniorCount').textContent=`共 ${result.length} 课　/　DAY 08 – 24`
  $('#list').innerHTML=result.length?cards(result):empty('没有匹配的课程，试试其他关键词。')
  on('[data-course]',b=>openLesson(b.dataset.course))
 }
 on('[data-scope]',b=>{
  focus=+b.dataset.scope
  $$('[data-scope]').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',String(x===b))})
  show()
 })
 $('#query').oninput=show;show()
}
function extension(c,work){
 const box=document.createElement('section')
 box.className='panel extension'
 box.innerHTML=`<h2>情境应答计时</h2><p>准备 30 秒，再用英语说 60 秒。计时不会开启麦克风。</p><div class="inline"><button class="lite" type="button" id="startOral">开始准备</button><b id="oralTime">00:30</b><span id="phase" role="status"></span></div>
 <h2>听后写作</h2><p>${esc(c.writing)}</p><p class="muted">自查　${esc(c.rubric)}</p>`
 work.insertBefore(box,$('#submission'))
 const b=$('#startOral'),phase=$('#phase'),time=$('#oralTime')
 let interval
 const stop=()=>{clearInterval(interval);interval=null}
 b.onclick=()=>{
  if(interval){stop();b.textContent='重新开始';phase.textContent='已停止';return}
  const end=Date.now()+90000
  b.textContent='停止计时'
  const tick=()=>{
   const t=Math.max(0,Math.ceil((end-Date.now())/1000))
   const state=t>60?'准备中':t?'请开口说':'时间到'
   if(phase.textContent!==state)phase.textContent=state
   time.textContent=clock(t>60?t-60:t)
   if(!t){stop();b.textContent='再来一次'}
  }
  interval=setInterval(tick,250);tick()
 }
 clean.push(stop)
}
