'use strict'
// Deliberately per tab. No durable recording cache or public score list.
let page='home', clean=[], toastTimer, flushActive=()=>{}, alias='', working=false
const courses=lessons.map(c=>({
 ...c, clips:c.lines,
 blanks:c.vocab.map(v=>({line:v.line,prompt:c.lines[v.line].text.replace(new RegExp(v.word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'),'________')})),
 attempts:[],saved:[],events:[],recordings:{},p:{steps:0,total:2,complete:false}
}))
const findC=id=>courses.find(c=>String(c.id)===String(id))
const openLesson=(id,tab='')=>go('lesson/'+id+'/'+tab)
const normalize=s=>s.normalize('NFKC').trim().toLowerCase().replaceAll('’',"'").replace(/\s+/g,' ').replace(/[ .!?,]+$/,'')
const match=(c,k,a)=>k==='quiz'?c.questions.map((q,i)=>q.ans===a[i]):c.vocab.map((v,i)=>normalize(v.word)===normalize(a[i]))
function revise(c){
 c.delivery=null
 c.p.steps=Number(!!c.quiz)+Number(!!c.dictAnswers)
 c.p.complete=c.p.steps===c.p.total
}
function saveTry(c,kind,answers){
 if(kind==='dict'&&answers.some(s=>!s.trim()))throw Error('请填完听写内容。')
 const checks=match(c,kind,answers),score=Math.round(100*checks.filter(Boolean).length/checks.length)
 if(kind==='quiz'){c.quiz=answers;c.p.first??=score}
 else{c.dictAnswers=answers;c.checks=checks;c.p.dictation=score}
 c.attempts.push({kind,answers,at:Date.now()})
 if(c.attempts.length>100)c.attempts.splice(2,1)
 revise(c)
}
function eventLog(id,action,value=''){
 const c=findC(id)
 if(!c)return
 c.events.push({action,value:String(value).slice(0,40),at:Date.now()})
 if(c.events.length>1000)c.events.shift()
}
function collectNotes(){
 const out=[]
 for(const c of courses){
  for(const kind of ['quiz','dict']){
   const history=c.attempts.filter(x=>x.kind===kind).map(x=>match(c,kind,x.answers))
   if(!history.length)continue
   history[0].forEach((_,i)=>{
    if(history.every(h=>h[i]))return
    const q=(kind==='quiz'?c.questions:c.vocab)[i]
    out.push({c:c.id,i,kind,title:c.title,skill:q.skill||'听写',q:q.q||q.meaning,ok:history.at(-1)[i]})
   })
  }
  for(const tag of c.saved){
   const i=+tag.slice(1), x=(tag[0]==='v'?c.lines:c.vocab)[i]
   out.push({c:c.id,i,title:c.title,kind:'lines',q:x.text||x.word,answer:x.zh||x.meaning})
  }
 }
 return out
}
function showResume(){
 $('#resume').innerHTML=courses.filter(c=>c.p.complete).map(c=>`<a class="rowBtn panel" href="#lesson/${c.id}/dict">${esc(c.title)} · ${c.delivery?.accepted?'邮件已交给发信服务器':c.delivery?'查看交件方式':'下载作业'} ${ic('arrow')}</a>`).join('')
}
function nav(){
 const links=[['home','学习首页','home'],['library','课程中心','grid'],['notebook','错题与收藏','star'],['files','资料下载','down']]
 $('#header').innerHTML=`<div class="wrap nav"><a href="#home" class="brand"><img alt="" src="assets/mark.svg">ListenLab</a><nav>${links.map(([k,v,icon])=>`<a href="#${k}" class="${page===k||page==='lesson'&&k==='library'?'active':''}">${ic(icon,17)}${v}</a>`).join('')}</nav><button id="account" class="lite">${ic('lock',16)} 本次练习</button></div>`
 on('#account',()=>{
  pop('本次练习',`<p>答题、收藏和录音仅暂存在当前页面。刷新或关闭会丢失，请先下载加密作业。共用设备请在交卷后清空。</p>
   ${courses.filter(c=>c.attempts.length).map(c=>`<a href="#lesson/${c.id}/${c.p.complete?'dict':''}" class="rowBtn">${esc(c.title)} <span>${c.p.complete?'查看交件':'继续练习'} ${ic('right')}</span></a>`).join('')}
   <button class="lite full" id="clear">清空本次练习</button>`)
  on('#clear',clearSession)
 })
}
function clearSession(){
 if(working||activeRecording)return notify('请先结束录音或等待交件完成。')
 if(!confirm('清空当前页全部课程的作答、收藏与录音？已下载的作业包会保留。'))return
 window.removeEventListener('beforeunload',guard)
 history.replaceState(null,'',location.pathname)
 location.reload()
}
function guard(e){
 if(working||activeRecording||courses.some(c=>c.attempts.length&&!c.delivery)){e.preventDefault();e.returnValue=''}
}
async function route(){
 if(working||activeRecording){history.replaceState(null,'',route.last);notify('请先结束录音或等待处理完成。');return}
 clean.splice(0).forEach(f=>f())
 modal.close()
 window.scrollTo(0,0)
 const [section,id,tab,retry]=location.hash.slice(1).split('/')
 page=section||'home'
 route.last=location.href
 nav()
 if(page==='library')library()
 else if(page==='notebook')await notebook()
 else if(page==='lesson'&&findC(id))await practice(id,tab,retry)
 else if(page==='files')files()
 else home()
}
addEventListener('hashchange',run(route))
addEventListener('beforeunload',guard)
addEventListener('DOMContentLoaded',run(()=>{
 const n=new URLSearchParams(location.search).get('lesson')
 if(n&&findC(n)&&!location.hash)history.replaceState(null,'','#lesson/'+n)
 return route()
}))
document.addEventListener('click',e=>{
 const a=e.target.closest('a[download]')
 if(a){const path=a.getAttribute('href').split('/');eventLog(parseInt(path[1]),'下载',path.at(-1))}
})



