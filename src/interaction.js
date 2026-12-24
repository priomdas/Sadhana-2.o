import {useEffect,useRef,useState} from 'react'

// Display ticks never own elapsed time. A resumed WebView reads the saved timestamps.
export function useSessionClock(timer,set){
 const started=timer?.started,elapsed=timer?.elapsed||0
 useEffect(()=>{
  if(!started)return
  let id
  function tick(){
   clearTimeout(id)
   if(document.hidden)return
   const now=Date.now()
   set(now)
   id=setTimeout(tick,1000-((now-started+elapsed)%1000)+8)
  }
  tick()
  document.addEventListener('visibilitychange',tick)
  return ()=>{clearTimeout(id);document.removeEventListener('visibilitychange',tick)}
 },[started,elapsed,set])
}

export function feedback(enabled){
 if(enabled)try{window.Native?.haptic?.()}catch{}
}

// Observe only a single vertical pull from the outer scroll boundary.
export function usePullSync(enabled,sync){
 const [state,set]=useState('')
 const running=useRef(false)
 useEffect(()=>{
  if(!enabled||!window.Native?.installed)return
  let start,armed=false,live=true,timeout
  function clear(){start=null;armed=false;set('')}
  function down(e){
   if(running.current)return
   clearTimeout(timeout);clear()
   if(window.scrollY>0||e.touches.length!==1||document.querySelector('dialog[open]')||
      e.target.closest('button,a,input,select,textarea,svg,canvas,[role=slider],[contenteditable]'))return
   let node=e.target
   while(node&&node!==document.body){
    if(node.scrollHeight>node.clientHeight&&/auto|scroll/.test(getComputedStyle(node).overflowY))return
    node=node.parentElement
   }
   start=e.touches[0]
  }
  function move(e){
   if(!start)return
   const touch=e.touches[0],dy=touch.clientY-start.clientY
   if(e.touches.length!==1||window.scrollY>0||dy<0||Math.abs(touch.clientX-start.clientX)>24)return clear()
   armed=dy>=88
   set(armed?'Release to sync':dy>22?'Pull to sync':'')
  }
  async function up(){
   if(!start)return
   if(!armed||document.querySelector('dialog[open]'))return clear()
   start=null;running.current=true;set('Syncing…')
   try{
    const status=await sync()
    if(live){set(status||'Sync already running');timeout=setTimeout(clear,2400)}
   }finally{running.current=false}
  }
  const events={touchstart:down,touchmove:move,touchend:up,touchcancel:clear}
  for(const [name,fn] of Object.entries(events))document.addEventListener(name,fn,{passive:true})
  return ()=>{live=false;clearTimeout(timeout);clear();for(const [name,fn] of Object.entries(events))document.removeEventListener(name,fn)}
 },[enabled,sync])
 return state
}
