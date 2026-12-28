
const mobile=true
function coverPet(){return '<div class="pet">'+leafArt+'</div>'}
function home(){
 const mic=canSpeak()?ib('voice','mic','语音输入'):''
 return '<div class="between"><h1>今天</h1>'+btn('settings',esc(D.className),'pill','','down')+'</div><div class="muted homeDate">'+dateLine()+'</div><div class="writeRow">'+assistantAI.discover()+btn('write','记一条','soft','pencil')+mic+'</div>'+title('接下来','tasks','全部安排')+hero()+title('最近记录','allNotes','全部')+'<div class="paper">'+feed(3)+'</div>'
}
function detail(){return growthView()}
function frame(content){
 return '<div class="phone"><main class="phoneScroll">'+content+'</main><nav class="phoneTabs" aria-label="主导航">'+navigation('here')+'</nav></div>'
}
function updateState(){}
function celebrate(){}
function petSettings(){return ''}
function petAction(){}
function mountPet(){}

