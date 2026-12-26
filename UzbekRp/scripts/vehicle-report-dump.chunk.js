var VEHICLE_LIST=[];const vehicleTab=Vue.component("vehicleTab",{template:`
        <div class="d-flex flex-1">
            <div class="d-flex column" style="width: 540px;">
                <div class="c-scroll" style="height: 340px;">
                    <div v-for="v in vehicleList" class="d-flex center-align mt-5">
                        <div class="menu-text">{{ v.model }} {{ v.id }} ( {{ v.creator }} )</div>
                        <div class="ml-auto">
                            <button v-on:click="gotoVeh(v);" class="c-button" style="width: 90px;">goto</button>
                            <button v-on:click="gethereVeh(v);" class="c-button ml-5" style="width: 90px;">gethere</button>
                            <button v-on:click="deleteVeh(v);" class="c-button ml-5" style="width: 90px;">Удалить</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="d-flex column flex-1 ml-10">
                <div class="d-flex center-align">
                    <div class="c-input-block" style="width: 150px;">
                        <input v-model="vehicleModel" class="c-input" placeholder="Модель">
                    </div>
                    <div class="c-input-block ml-5" style="width: 100px;">
                        <input v-model="vehicleNumber" class="c-input" placeholder="Номер">
                    </div>
                    <button v-on:click="createVeh(vehicleModel, 0, putToVehicle);" class="c-button ml-5">Для себя</button>
                    <button v-on:click="createVeh(vehicleModel, 1, putToVehicle);" class="c-button ml-5">Для всех</button>
                    <input v-model="putToVehicle" class="c-checkbox ml-5" type="checkbox">
                    <div class="menu-text ml-5">Посадить себя</div>
                </div>
                <div v-if="vehicleCategorySelected == ''" class="d-flex wrap mt-15">
                    <button v-for="c in vehicleCategoryList" v-on:click="vehicleCategorySelected = c" class="c-button mt-5 ml-5" style="flex: 1 0 auto;">{{ c }}</button>
                </div>
                <div v-else class="d-flex wrap mt-15">
                    <button v-for="v in vehicleModelList[vehicleCategorySelected]" v-on:click="vehicleModel = v" class="c-button mt-5 ml-5" style="flex: 1 0 auto;">{{ v }}</button>
                    <button v-on:click="vehicleCategorySelected = ''" class="c-button mt-5 ml-5" style="flex: 1 0 auto;">Отмена</button>
                </div>
            </div>
        </div>
    `,data:()=>({vehicleList:[],vehicleModelList:{Boats:["dinghy","dinghy2","dinghy3","dinghy4","jetmax","marquis","seashark","seashark2","seashark3","speeder","speeder2","squalo","submersible","submersible2","suntrap","toro","toro2","tropic","tropic2","tug"],Commercials:["benson","biff","hauler","hauler2","mule","mule2","mule3","packer","phantom","phantom2","phantom3","pounder","stockade","stockade3"],Compacts:["blista","brioso","dilettante","dilettante2","issi2","panto","prairie","rhapsody"],Coupes:["cogcabrio","exemplar","f620","felon","felon2","jackal","oracle","oracle2","sentinel","sentinel2","windsor","windsor2","zion","zion2"],Cycles:["bmx","cruiser","fixter","scorcher","tribike","tribike2","tribike3"],Emergency:["ambulance","fbi","fbi2","firetruck","lguard","pbus","police","police2","police3","police4","policeb","polmav","policeold1","policeold2","policet","pranger","predator","riot","riot2","sheriff","sheriff2"],Industrial:["bulldozer","cutter","dump","flatbed","guardian","handler","mixer","mixer2","rubble","tiptruck","tiptruck2"],Military:["apc","barracks","barracks2","barracks3","barrage","chernobog","crusader","halftrack","khanjali","rhino","thruster","trailersmall2"],Motorcycles:["akuma","avarus","bagger","bati","bati2","bf400","carbonrs","chimera","cliffhanger","daemon","daemon2","defiler","diablous","diablous2","double","enduro","esskey","faggio","faggio2","faggio3","fcr","fcr2","gargoyle","hakuchou","hakuchou2","hexer","innovation","lectro","manchez","nemesis","nightblade","oppressor","pcj","ratbike","ruffian","sanchez2","sanctus","shotaro","sovereign","thrust","vader","vindicator","vortex","wolfsbane","zombiea","zombieb"],Muscle:["blade","buccaneer","buccaneer2","chino","chino2","coquette3","dominator","dominator2","dukes","dukes2","faction","faction2","faction3","gauntlet","gauntlet2","hermes","hotknife","lurcher","moonbeam","moonbeam2","nightshade","pheonix","picador","ratloader","ratloader2","ruiner","ruiner2","ruiner3","sabregt","sabregt2","slamvan","slamvan2","slamvan3","stalion","stalion2","tampa","tampa3","vigero","virgo","virgo2","virgo3","voodoo","voodoo2","yosemite"],"Off-Road":["bfinjection","bifta","blazer","blazer2","blazer3","blazer4","blazer5","bodhi2","brawler","dloader","dubsta3","dune","dune2","dune3","dune4","dune5","insurgent","insurgent2","insurgent3","kalahari","marshall","mesa3","monster","nightshark","rancherxl","rancherxl2","rebel","rebel2","riata","sandking","sandking2","technical","technical2","technical3","trophytruck","trophytruck2"],Planes:["alphaz1","avenger","besra","blimp","blimp2","bombushka","cargoplane","cuban800","dodo","duster","howard","hydra","jet","lazer","luxor","luxor2","mammatus","microlight","miljet","mogul","molotok","nimbus","nokota","pyro","rogue","seabreeze","shamal","starling","stunt","titan","tula","velum","velum2","vestra","volatol"],SUVs:["baller","baller2","baller3","baller4","baller5","baller6","bjxl","cavalcade","cavalcade2","contender","dubsta","dubsta2","fq2","granger","gresley","habanero","huntley","landstalker","mesa","mesa2","patriot","radi","rocoto","seminole","serrano","xls","xls2"],Sedans:["asea","asea2","asterope","cog55","cog552","cognoscenti","cognoscenti2","emperor","emperor2","emperor3","fugitive","glendale","ingot","intruder","limo2","premier","primo","primo2","regina","romero","schafter2","schafter5","schafter6","stanier","stratum","stretch","superd","surge","tailgater","warrener","washington"],Service:["airbus","brickade","bus","coach","rallytruck","rentalbus","taxi","tourbus","trash","trash2","wastelander"],Sports:["alpha","banshee","bestiagts","blista2","blista3","buffalo","buffalo2","buffalo3","carbonizzare","comet2","comet3","comet4","coquette","elegy","elegy2","feltzer2","furoregt","fusilade","futo","jester","jester2","khamelion","kuruma","kuruma2","lynx2","massacro","massacro2","neon","ninef","ninef2","omnis","pariah","penumbra","raiden","rapidgt","rapidgt2","raptor","revolter","ruston","schafter3","schafter4","schwarzer","sentinel3","seven70","specter","specter2","streiter","sultan","surano","tampa2","tropos","verlierer2"],"Sports Classic":["ardent","btype","btype2","btype3","casco","cheetah2","coquette2","deluxo","feltzer3","gt500","infernus2","jb700","mamba","manana","monroe","peyote","pigalle","rapidgt3","retinue","savestra","stinger","stingergt","stromberg","torero","tornado","tornado2","tornado3","tornado4","tornado5","tornado6","turismo2","viseris","ztype"],Super:["adder","autarch","banshee2","bullet","cheetah","cyclone","entityxf","fmj","gp1","infernus","italigtb","italigtb2","le7b","nero","nero2","osiris","penetrator","pfister811","prototipo","reaper","sc1","sheava","sultanrs","t20","tempesta","turismor","tyrus","vacca","vagner","vigilante","visione","voltic","voltic2","xa21","zentorno"],Trains:["freight","freightcar","freightcont1","freightcont2","freightgrain","tankercar"],Utility:["airtug","caddy","caddy2","caddy3","docktug","forklift","mower","ripley","sadler","sadler2","scrap","towtruck","towtruck2","tractor","tractor2","tractor3","utillitruck","utillitruck2","utillitruck3"],REAL:["camry35","a45","merse63","rs6","GL63","p90d","2019M5","g63","m8","maybach"]},vehicleCategoryList:["Boats","Commercials","Compacts","Coupes","Cycles","Emergency","Industrial","Military","Motorcycles","Muscle","Off-Road","Planes","SUVs","Sedans","Service","Sports","Sports Classic","Super","Trains","Utility","Vans","REAL"],vehicleCategorySelected:"",vehicleModel:"",vehicleNumber:"ADMIN",putToVehicle:!0}),methods:{createVeh(e,t,n){rpc.triggerServer("server_adminConsole_vehicle_create",{model:e,number:this.vehicleNumber,mode:t,put:n})},gotoVeh(e){rpc.triggerServer("server_adminConsole_vehicle_goto",e.id)},gethereVeh(e){rpc.triggerServer("server_adminConsole_vehicle_gethere",e.id)},deleteVeh(e){rpc.triggerServer("server_adminConsole_vehicle_delete",e.id)},updateLsit(){this.vehicleList=VEHICLE_LIST},onOpen(){this.updateLsit()}}});rpc.on("client_browser_adminConsole_newAdminVehicle",function(e){VEHICLE_LIST.push(e),adminConsole.isCurrentTab(vehicleTab)&&adminConsole.getCurrentTab().updateLsit()}),rpc.on("client_browser_adminConsole_loadVehicleList",function(e){VEHICLE_LIST=e,adminConsole.isCurrentTab(vehicleTab)&&adminConsole.getCurrentTab().updateLsit()});const reportTab=Vue.component("reportTab",{template:`
        <div class="d-flex column flex-1">
            <div style="position: absolute; right: 10px;">
                <button @click="updateAsync()" class="c-button">Обновить</button>
            </div>
            <div v-if="openReport == -1" class="d-flex column wrap" style="height: 345px; overflow-x: auto;">
                <button class="c-button mt-5 mr-5" style="width: 200px;"
                    v-for="r in reportList" 
                    @click="selectReport(r.id)" :class="{'menu-color-red': !r.hasAns}">
                        Репорт #{{ r.number }}
                        <span v-if="r.media" class="menu-color-green">( МЕДИА )</span>
                        <span v-if="r.leader" class="menu-color-gold">( ЛИДЕР )</span>
                    </button>
            </div>
            <div v-if="openReport != -1" class="d-flex column">
                <div class="d-flex">
                    <div ref="chat" style="width: 650px; height: 290px; overflow-x: auto;">
                        <div v-for="d in reportData.list" class="mt-5" style="width: 600px;">{{ d.name }} : {{ d.text }}</div>
                    </div>
                    <div class="d-flex column ml-10">
                        <button class="c-button mt-5" @click="reToPlayer(openReport)">RE</button>
                        <button class="c-button mt-5" @click="teleportTo(openReport)">GOTO</button>
                        <button class="c-button mt-5" @click="teleportToUp(openReport)">GOTOUP</button>
                        <button class="c-button mt-5" @click="gethereTo(openReport)">GETHERE</button>
                        <button class="c-button mt-5" @click="dimension(openReport)">DIMENSION_SYNC</button>
                        <button class="c-button mt-5" @click="showPlayerHistory(reportData.cId)">HISTORY</button>
                        <button class="c-button mt-5" @click="setGPSToPlayer(openReport, 0)">GPS MY</button>
                        <button class="c-button mt-5" @click="setGPSToPlayer(openReport, 1)">GPS POINT</button>
                    </div>
                </div>
                <div class="d-flex center-align mt-10">
                    <div class="c-input-block" style="width: 300px;">
                        <input v-model="messageForm" @keyup.enter="sendMessage(messageForm)" class="c-input" placeholder="Сообщение">
                    </div>
                    <div @click="openPlayerTab(openReport)" class="ml-10">Репорт #{{ reportData.number }} | ID Игрока: {{ openReport }} <span v-if="reportData.media" class="menu-color-green">( МЕДИА )</span> <span v-if="reportData.leader" class="menu-color-gold">( ЛИДЕР )</span></div>
                    <button class="c-button ml-10" @click="openReport = -1; updateAsync();">Закрыть</button>
                    <button class="c-button ml-10" @click="deleteReport(openReport);">Удалить репорт</button>
                </div>
            </div>
        </div>
    `,data:()=>({reportList:[],reportData:[],openReport:-1,messageForm:""}),methods:{async updateAsync(){try{this.reportList=(await serverAPI.getAsync("server_reportSystem_getReportList")).map(e=>({number:e[0],id:e[1],hasAns:e[2],media:e[3],leader:e[4]}))}catch(e){adminConsole.notifyError(e)}},async sendMessage(e){try{await serverAPI.getAsync("server_reportSystem_sendMessageToReport",{id:this.openReport,message:e}),this.messageForm=""}catch(e){adminConsole.notifyError(e)}},async selectReport(e){try{const t=await serverAPI.getAsync("server_reportSystem_getReportData",e);this.reportData={number:t[0],id:e,cId:t[1],hasAns:!!t[2],media:!!t[3],leader:!!t[4],list:t[5].map(e=>({name:e[0],text:e[1]}))},this.openReport=e,this.$nextTick(()=>{this.$refs.chat.scrollTop=this.$refs.chat.scrollHeight})}catch(e){adminConsole.notifyError(e),this.openReport=-1}},async reToPlayer(e){await rpc.callServer("server_adminConsole_command",["re",[e]])},async teleportTo(e){await rpc.callServer("server_adminConsole_command",["goto",[e]])},async teleportToUp(e){await rpc.callServer("server_adminConsole_command",["gotoup",[e]])},async gethereTo(e){await rpc.callServer("server_adminConsole_command",["gethere",[e]])},async dimension(e){await rpc.callServer("server_adminConsole_command",["dimension_sync",[e]])},async showPlayerHistory(e){await rpc.callServer("server_adminConsole_command",["history",[e]])},async setGPSToPlayer(e,t){const n=0===t?await serverAPI.callApiAsync("player.getPosition"):await serverAPI.callApiAsync("player.getWaypointPosition");return n?void(await rpc.callServer("server_adminConsole_command",["set_gps",[e,n.x,n.y,n.z]]),adminConsole.notifyText(0===t?"\u0418\u0433\u0440\u043E\u043A\u0443 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043E \u0432\u0430\u0448\u0430 \u0442\u0435\u043A\u0443\u0449\u0430\u044F \u043F\u043E\u0437\u0438\u0446\u0438\u044F":"\u0418\u0433\u0440\u043E\u043A\u0443 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0430 \u043F\u043E\u0437\u0438\u0446\u0438\u044F \u043C\u0435\u0442\u043A\u0438 \u0441 \u0432\u0430\u0448\u0435\u0439 \u043A\u0430\u0440\u0442\u044B")):adminConsole.notifyError("\u0422\u043E\u0447\u043A\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430")},async openPlayerTab(e){adminConsole.openTab({template:playerTab},e)},async deleteReport(e){try{await serverAPI.getAsync("server_reportSystem_deleteReport",e),this.openReport=-1,this.updateAsync()}catch(e){adminConsole.notifyError(e)}},async onOpen(){-1==this.openReport?await this.updateAsync():await this.selectReport(this.openReport)}}});function console_reportNewMessage(e,t,n){if(adminConsole.isOpen()&&adminConsole.isCurrentTab(reportTab)){const r=adminConsole.getCurrentTab();r.openReport==e&&r.reportData.list.push({name:unescape(t),text:unescape(n)})}}var LOGS_UPDATE=!1,LOGS=[],KILL_LOGS_UPDATE=!1,KILL_LOGS=[];