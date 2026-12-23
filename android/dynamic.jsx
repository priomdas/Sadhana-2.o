import {lazy,Suspense} from 'react'
export default function dynamic(load,{loading:Loading}){
 const C=lazy(async()=>{const m=await load();return {default:m.default||m}})
 return props=><Suspense fallback={<Loading/>}><C {...props}/></Suspense>
}