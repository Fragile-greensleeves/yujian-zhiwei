'use strict'
const fs=require('node:fs'),path=require('node:path')
const {exampleClass,demoClass}=require('../cloud/dist/ecs/demo.js')
const additions=[
 ['小城','cheng-1222','2026-12-22','10:15','课堂观察','小城读完行程题，在草稿纸上画了一张示意图，用两个箭头标出两个人从哪里出发。'],
 ['小城','cheng-1224','2026-12-24','14:20','课堂观察','小城给同桌讲折纸步骤时，见对方把纸折反了，就在草图上补了虚线和箭头。同桌照着图折出了下一步。'],
 ['小溪','xi-1223','2026-12-23','09:30','课堂观察','英语听写时，小溪听到开头就动笔了。读到词尾时，她停下来，把刚写的两个字母擦掉重写。'],
 ['小溪','xi-1225','2026-12-25','10:05','课堂观察','同桌互报单词时，小溪请同桌把整个词读完，自己先轻声重复一遍再写。这一轮的三个词，她都写完才翻书核对。'],
 ['小雨','yu-1222','2026-12-22','11:05','课堂观察','做几何题时，小雨在两条相等的边上做了标记，又在草稿纸上写下每一步用到的条件。'],
 ['小雨','yu-1224','2026-12-24','09:50','课堂观察','课间，一位同学问起昨天那道几何题。小雨用纸遮住答案，指着图问：“你先看到了哪两个相等的角？”等对方指出来，她才接着讲。']
].map(([name,id,date,at,type,text])=>({name,id:'yj-growth-'+id,date,at,type,text}))
additions[5].type='日常观察'

function seed(){
 const data=exampleClass()
 const reference=Date.parse(data.notes.find(n=>n.id==='cheng').date)
 for(const {name,...item} of additions){
   const offset=Date.parse(item.date)-Date.parse('2026-12-28')
   data.notes.push({...item,date:new Date(reference+offset).toISOString().slice(0,10),s:data.names.indexOf(name)})
 }
 if(!demoClass(data)||data.notes.length!==55)throw Error('Invalid example class')
 return {revision:1,data}
}
function init(dir){
 fs.mkdirSync(dir,{mode:0o700,recursive:true})
 const file=path.join(dir,'initial.json')
 if(!fs.existsSync(file)&&!fs.existsSync(path.join(dir,'class.sqlite'))){
  fs.writeFileSync(file,JSON.stringify(seed(),null,2),{mode:0o600,flag:'wx'})
 }
 return dir
}
if(require.main===module){
 if(!process.argv[2])throw Error('Provide an empty data directory')
 console.log(init(path.resolve(process.argv[2])))
}
module.exports={init,seed}
