<script>const mainVue=new Vue(
{
el:"#characterEditRootElement",data:
{
loaded:!1,data:
{
changeSex:!0,changeParents:!0,changeFace:!0,changeHair:!0,changeSkin:!0,changeClothes:!0
}
,creatorData:
{
motherList:[21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,45,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,42,43,44],fatherList:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,42,43,44,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,45],motherNameList:["\u0425\u0430\u043D\u043D\u0430","\u041E\u0434\u0440\u0438","\u0416\u0430\u0441\u043C\u0438\u043D","\u0416\u0438\u0437\u0435\u043B\u044C","\u0410\u043C\u0435\u043B\u0438\u044F","\u0418\u0437\u0430\u0431\u0435\u043B\u043B\u0430","\u0417\u043E\u0443\u0438","\u0410\u0432\u0430","\u041A\u0430\u043C\u0438\u043B\u0430","\u0412\u0438\u043E\u043B\u0435\u0442\u0442\u0430","\u0421\u043E\u0444\u0430\u044F","\u042D\u0432\u0435\u043B\u0438\u043D","\u041D\u0438\u043A\u043E\u043B\u044C","\u042D\u0448\u043B\u0438","\u0413\u0440\u0435\u0439\u0441","\u0411\u0440\u0438\u0430\u043D\u043D\u0430","\u041D\u0430\u0442\u0430\u043B\u0438","\u041E\u043B\u0438\u0432\u0438\u044F","\u0415\u043B\u0438\u0437\u0430\u0432\u0435\u0442\u0430","\u0428\u0430\u0440\u043B\u043E\u0442\u0442\u0430","\u042D\u043C\u043C\u0430","\u041C\u0438\u0441\u0442\u0438","\u0411\u0435\u043D\u0434\u0436\u0430\u043C\u0438\u043D","\u0414\u0430\u043D\u0438\u044D\u043B\u044C","\u0414\u0436\u043E\u0448\u0443\u0430","\u041D\u043E\u0430","\u042D\u043D\u0434\u0440\u044E","\u0425\u0443\u0430\u043D","\u0410\u043B\u0435\u043A\u0441","\u0410\u0439\u0437\u0435\u043A","\u042D\u0432\u0430\u043D","\u0418\u0442\u0430\u043D","\u0412\u0438\u043D\u0441\u0435\u043D\u0442","\u042D\u043D\u0434\u0436\u0435\u043B","\u0414\u0438\u0435\u0433\u043E","\u042D\u0439\u0434\u0440\u0438\u0435\u043D","\u0413\u0430\u0431\u0440\u0438\u044D\u043B\u044C","\u041C\u0430\u0439\u043A\u043B","\u0421\u0430\u043D\u0442\u044C\u044F\u0433\u043E","\u041A\u0435\u0432\u0438\u043D","\u041B\u0443\u0438","\u0421\u0430\u043C\u044E\u044D\u043B\u044C","\u042D\u043D\u0442\u043E\u043D\u0438","\u041A\u043B\u043E\u0434","\u0414\u0436\u043E\u043D","\u041D\u0438\u043A\u043E"],fatherNameList:["\u0411\u0435\u043D\u0434\u0436\u0430\u043C\u0438\u043D","\u0414\u0430\u043D\u0438\u044D\u043B\u044C","\u0414\u0436\u043E\u0448\u0443\u0430","\u041D\u043E\u0430","\u042D\u043D\u0434\u0440\u044E","\u0425\u0443\u0430\u043D","\u0410\u043B\u0435\u043A\u0441","\u0410\u0439\u0437\u0435\u043A","\u042D\u0432\u0430\u043D","\u0418\u0442\u0430\u043D","\u0412\u0438\u043D\u0441\u0435\u043D\u0442","\u042D\u043D\u0434\u0436\u0435\u043B","\u0414\u0438\u0435\u0433\u043E","\u042D\u0439\u0434\u0440\u0438\u0435\u043D","\u0413\u0430\u0431\u0440\u0438\u044D\u043B\u044C","\u041C\u0430\u0439\u043A\u043B","\u0421\u0430\u043D\u0442\u044C\u044F\u0433\u043E","\u041A\u0435\u0432\u0438\u043D","\u041B\u0443\u0438","\u0421\u0430\u043C\u044E\u044D\u043B\u044C","\u042D\u043D\u0442\u043E\u043D\u0438","\u041A\u043B\u043E\u0434","\u0414\u0436\u043E\u043D","\u041D\u0438\u043A\u043E","\u0425\u0430\u043D\u043D\u0430","\u041E\u0434\u0440\u0438","\u0416\u0430\u0441\u043C\u0438\u043D","\u0416\u0438\u0437\u0435\u043B\u044C","\u0410\u043C\u0435\u043B\u0438\u044F","\u0418\u0437\u0430\u0431\u0435\u043B\u043B\u0430","\u0417\u043E\u0443\u0438","\u0410\u0432\u0430","\u041A\u0430\u043C\u0438\u043B\u0430","\u0412\u0438\u043E\u043B\u0435\u0442\u0442\u0430","\u0421\u043E\u0444\u0430\u044F","\u042D\u0432\u0435\u043B\u0438\u043D","\u041D\u0438\u043A\u043E\u043B\u044C","\u042D\u0448\u043B\u0438","\u0413\u0440\u0435\u0439\u0441","\u0411\u0440\u0438\u0430\u043D\u043D\u0430","\u041D\u0430\u0442\u0430\u043B\u0438","\u041E\u043B\u0438\u0432\u0438\u044F","\u0415\u043B\u0438\u0437\u0430\u0432\u0435\u0442\u0430","\u0428\u0430\u0440\u043B\u043E\u0442\u0442\u0430","\u042D\u043C\u043C\u0430","\u041C\u0438\u0441\u0442\u0438"],hairMaleList:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,24,25,26,27,28,29,30,31,32,33,34,35,36,72,73],hairFemaleList:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,25,26,27,28,29,30,31,32,33,34,35,36,37,38],beards:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29],eyebrows:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33],appearance0:[255,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23],appearance3:[255,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14],appearance7:[255,0,1,2,3,4,5,6,7,8,9,10],appearance9:[255,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17],clothesM:[[[0,0,"top-0-0.png",[0,0,0]],[0,1,"top-0-1.png",[0,0,1]],[1,0,"top-1-0.png",[5,5,0]],[1,1,"top-1-1.png",[5,5,1]],[2,0,"top-2-0.png",[33,0,0]]],[[0,0,"bottom-0-0.png",[0,0]],[0,1,"bottom-0-1.png",[0,1]],[1,0,"bottom-1-0.png",[5,0]],[1,1,"bottom-1-1.png",[5,1]],[1,2,"bottom-1-2.png",[5,2]],[2,0,"bottom-2-0.png",[15,0]],[2,1,"bottom-2-1.png",[15,1]],[2,2,"bottom-2-2.png",[15,2]],[2,3,"bottom-2-3.png",[15,3]]],[[0,0,"shoes-0-0.png",[1,0]],[0,1,"shoes-0-1.png",[1,1]],[1,0,"shoes-1-0.png",[6,0]]]],clothesF:[[[0,0,"top-0-0.png",[0,0,0]],[1,0,"top-1-0.png",[5,4,0]],[1,1,"top-1-1.png",[5,4,1]],[2,0,"top-2-0.png",[3,3,0]],[2,1,"top-2-1.png",[3,3,1]],[2,2,"top-2-2.png",[3,3,2]]],[[0,0,"bottom-0-0.png",[0,0]],[0,1,"bottom-0-1.png",[0,1]],[0,2,"bottom-0-2.png",[0,2]],[1,0,"bottom-1-0.png",[12,0]],[1,1,"bottom-1-1.png",[12,1]],[1,2,"bottom-1-2.png",[12,2]],[1,3,"bottom-1-3.png",[12,3]],[1,4,"bottom-1-4.png",[12,4]],[1,5,"bottom-1-5.png",[12,5]],[2,0,"bottom-2-0.png",[2,0]],[2,1,"bottom-2-1.png",[2,1]],[2,2,"bottom-2-2.png",[2,2]]],[[0,0,"shoes-0-0.png",[0,0]],[0,1,"shoes-0-1.png",[0,1]],[0,2,"shoes-0-2.png",[0,2]],[1,0,"shoes-1-0.png",[1,0]],[1,1,"shoes-1-1.png",[1,1]]]]
}
,menu:
{
currentTab:0,currentSub:0
}
,characterData:
{
man:!0,father:0,mother:0,similarity:.5,skin:.5,hair:0,hairColor:0,bearId:0,eyeBrownId:0,eyeColor:0,appearance0:0,appearance3:0,appearance7:0,appearance9:0,features:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],appearance:[255,255,255,255,255,255,255,255,255,255,255],clothes:[0,0,0,0,0,0]
}
,blockUpdate:!1,blockGender:!1,blockEnd:!1
}
,methods:
{
updateSexAsync()
{
return new Promise(async a=>
{
if(this.blockGender)return a();
this.blockGender=!0,this.characterData.man||(this.characterData.bearId=0,this.characterData.appearance[1]=255),await global.rpc.callClient("__client_character_setSex",this.characterData.man);
const b=setInterval(async()=>
{
if(await global.rpc.callClient("__client_character_isPlayerLoad"))return await global.rpc.callClient("__client_character_resetClothes",this.characterData.man),clearInterval(b),this.blockGender=!1,a()
}
,200)
}
)
}
,async updateParents()
{
await global.rpc.callClient("__client_character_updateParents",[this.creatorData.motherList[this.characterData.mother],this.creatorData.fatherList[this.characterData.father],this.characterData.similarity,this.characterData.skin])
}
,async updateFace()
{
await global.rpc.callClient("__client_character_updateFace",[this.characterData.features,this.characterData.eyeColor])
}
,async updateSkin()
{
await global.rpc.callClient("__client_character_updateSkin",this.characterData.appearance)
}
,async updateHair()
{
await global.rpc.callClient("__client_character_updateHair",[this.characterData.man?this.creatorData.hairMaleList[this.characterData.hair]:this.creatorData.hairFemaleList[this.characterData.hair],this.characterData.hairColor,this.characterData.appearance[1],this.characterData.appearance[2],this.characterData.eyeColor])
}
,async updateClothes(a,b)
{
a!==void 0&&b!==void 0&&(await global.rpc.callClient("__client_character_updateClothes",[a,b]))
}
,async updateAll()
{
this.blockUpdate||(this.blockUpdate=!0,await this.updateSexAsync(),await this.updateParents(),await this.updateFace(),await this.updateSkin(),await this.updateHair(),this.blockUpdate=!1)
}
,resetDataToDefault(a,b)
{
const c=(a,c)=>
{
if(!b.appearance)return 0;
const d=c.findIndex(c=>c==b.appearance[a]);
return-1==d?0:d
}
;
this.characterData=
{
man:a,father:b.stockValues&&-1!=this.creatorData.fatherList.findIndex(a=>a==b.stockValues[1])?this.creatorData.fatherList.findIndex(a=>a==b.stockValues[1]):0,mother:b.stockValues&&-1!=this.creatorData.motherList.findIndex(a=>a==b.stockValues[2])?this.creatorData.motherList.findIndex(a=>a==b.stockValues[2]):0,similarity:b.stockValues?b.stockValues[3]:.5,skin:b.stockValues?b.stockValues[4]:.5,hair:0,hairColor:0,bearId:0,eyeBrownId:0,eyeColor:0,appearance0:c(0,this.creatorData.appearance0),appearance3:c(3,this.creatorData.appearance3),appearance7:c(7,this.creatorData.appearance7),appearance9:c(9,this.creatorData.appearance9),features:b.faceFeatures||[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],appearance:b.appearance||[255,255,255,255,255,255,255,255,255,255,255],clothes:[0,0,0,0,0,0]
}
,$("#inputSimilar").val(this.characterData.similarity),$("#inputSimilar").rangeslider(
{
polyfill:!1
}
),$("#inputSimilar").on("input",()=>
{
this.characterData.similarity=parseFloat(parseFloat($("#inputSimilar").val()).toFixed(2)),this.updateParents()
}
),$("#inputSkinColor").val(this.characterData.skin),$("#inputSkinColor").rangeslider(
{
polyfill:!1
}
),$("#inputSkinColor").on("input",()=>
{
this.characterData.skin=parseFloat(parseFloat($("#inputSkinColor").val()).toFixed(2)),this.updateParents()
}
);
for(let c=0;
c<this.characterData.features.length;
c++)try
{
$(`[face-value=$
{
c
}
]`).val(this.characterData.features[c])
}
catch(a)
{

}
$("[face-value]").rangeslider(
{
polyfill:!1
}
),$("[face-value]").on("input",a=>
{
const b=parseInt($(a.target).attr("face-value")),c=parseFloat(parseFloat($(a.target).val()).toFixed(2));
this.characterData.features[b]=c,Vue.set(this.characterData.features,b,c),this.updateFace()
}
),this.updateAll()
}
,changeAppearance(a,b,c)
{
this.characterData["appearance"+a]+=b,0>this.characterData["appearance"+a]?this.characterData["appearance"+a]=c.length-1:this.characterData["appearance"+a]>=c.length&&(this.characterData["appearance"+a]=0),this.characterData.appearance[a]=c[this.characterData["appearance"+a]],this.updateSkin()
}
,selectTab(a)
{
3>=this.menu.currentTab&&4===a?global.rpc.triggerClient("__client_character_camera",!0):4===this.menu.currentTab&&3>=a&&global.rpc.triggerClient("__client_character_camera",!1),this.menu.currentTab=a,this.selectSub(0)
}
,selectSub(a)
{
this.menu.currentSub=a
}
,end()
{
if(this.blockEnd)return;
this.blockEnd=true;
const d=this.characterData;
const hairId=d.man?this.creatorData.hairMaleList[d.hair]:this.creatorData.hairFemaleList[d.hair];
const av=[];
av.push(
{
Value:d.appearance[0]!==255?d.appearance[0]:255,Opacity:100
}
);
av.push(
{
Value:d.appearance[1]!==255?d.appearance[1]:255,Opacity:100
}
);
av.push(
{
Value:d.appearance[2]!==255?d.appearance[2]:255,Opacity:100
}
);
av.push(
{
Value:d.appearance[3]!==255?d.appearance[3]:255,Opacity:100
}
);
av.push(
{
Value:255,Opacity:100
}
);
av.push(
{
Value:255,Opacity:100
}
);
av.push(
{
Value:255,Opacity:100
}
);
av.push(
{
Value:d.appearance[7]!==255?d.appearance[7]:255,Opacity:100
}
);
av.push(
{
Value:255,Opacity:100
}
);
av.push(
{
Value:d.appearance[9]!==255?d.appearance[9]:255,Opacity:100
}
);
const hc=[hairId,d.hairColor,d.hairColor,d.appearance[2]!==255?d.appearance[2]:0,d.appearance[1]!==255?d.appearance[1]:0,d.eyeColor,0,0,0];
const cl=[
{
Drawable:-1,Texture:0
}
,
{
Drawable:d.clothes[0],Texture:d.clothes[1]
}
,
{
Drawable:d.clothes[2],Texture:d.clothes[3]
}
,
{
Drawable:d.clothes[4],Texture:d.clothes[5]
}
];
mp.trigger("client_character_saveCreator",this.data.slot||0,this.data.firstName||"",this.data.lastName||"",d.man,this.creatorData.fatherList[d.father],this.creatorData.motherList[d.mother],d.similarity,d.skin,JSON.stringify(d.features),JSON.stringify(av),JSON.stringify(hc),JSON.stringify(cl));
setTimeout(()=>
{
this.blockEnd=false
}
,1000),load(a)
{
this.data=typeof a==="object"&&a!==null?a:JSON.parse(typeof a==="string"&&a.charAt(0)==="{"?a:unescape(a)),this.resetDataToDefault(this.data.defaultSex,this.data.defalutData||
{

}
),this.selectTab(0),this.loaded=!0
}
;
window.mainVueReady=true
}

}

}
);
var characterStartRotate=!1,characterMousePositionX=0,characterMousePositionY=0;
document.addEventListener("mousedown",function(a)
{
characterStartRotate=!0,characterMousePositionX=a.clientX,characterMousePositionY=a.clientY
}
),document.addEventListener("mouseup",function()
{
characterStartRotate=!1
}
),document.addEventListener("mousemove",function(a)
{
if(characterStartRotate)
{
const b=a.clientX-characterMousePositionX;
0!=b&&global.rpc.triggerClient("__client_character_rotate",b),characterMousePositionX=a.clientX,characterMousePositionY=a.clientY
}

}
);
</script>
