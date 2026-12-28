exports.results={
 organize:{draft:'该生课间主动练习拼写。',quote:'',timeHint:'',source:'教师观察',check:'核对发生日期。'},
 clues:{found:true,refs:['E1','E2'],support1:'拼写',support2:'来不及写完',clue:'两次都留意到听写节奏',question:'听到一个词之后，你通常怎么做？'},
 insights:{headline:'听写后主动核对拼写，也提到来不及写完',support1:'拼写',support2:'来不及写完',alternativeQuote:'',hypothesis:'留出书写时间可能有帮助',reason1:'主动核对单词。',reason2:'有时来不及写完。',alternative:'',uncertainty:'尚不能判断其他课堂中的情况。',question:'什么节奏比较舒服？'},
 plans:{name:'试试自己控制停顿',goal:'了解不同停顿的感受',activity:'用五分钟和三张词卡，自己选择间隔。',observe:'是否愿意再次尝试',invite:'你想试试看吗？',fallback:'下次只聊聊。',followUp:'一周后回顾。'},
 review:{progress:true,change:'这次主动要求再试。',revision:'可能更愿意掌握节奏。',uncertainty:'需了解换词后是否相同。',next:'一周后再聊聊。'}
}
exports.respond=result=>new Response(JSON.stringify({choices:[{finish_reason:'stop',message:{content:JSON.stringify(result)}}]}))
