const reportTab=Vue.component("reportTab",{template:`
        <div class="d-flex flex-1 report-tab-root">
            <div class="report-tab-main d-flex column flex-1">
                <div v-if="openReport == -1" class="d-flex flex-1">
                    <div v-if="!hasTakenSplit" class="d-flex column wrap report-tab-list-single" style="height: 345px; overflow-y: auto;">
                        <button class="c-button mt-5 mr-5 report-tab-btn"
                            v-for="r in reportList"
                            @click="selectReport(r)" :class="{'menu-color-red': !r.hasAns, 'menu-color-white': r.hasAns}">
                            Репорт #{{ r.number }}
                            <span v-if="r.media" class="menu-color-green ml-auto">( МЕДИА )</span>
                            <span v-if="r.leader" class="menu-color-gold ml-auto">( ЛИДЕР )</span>
                        </button>
                    </div>
                    <div v-else class="d-flex flex-1 report-tab-split" style="height: 345px;">
                        <div class="report-tab-col report-tab-col-left d-flex column" style="width: 50%; overflow-y: auto; border-right: 1px solid rgba(255,255,255,0.25); padding-right: 8px;">
                            <button class="c-button mt-5 mr-5 report-tab-btn"
                                v-for="r in takenReports"
                                @click="selectReport(r)" :class="{'menu-color-red': !r.hasAns, 'menu-color-white': r.hasAns}">
                                Репорт #{{ r.number }}
                                <span v-if="r.media" class="menu-color-green ml-auto">( МЕДИА )</span>
                                <span v-if="r.leader" class="menu-color-gold ml-auto">( ЛИДЕР )</span>
                            </button>
                        </div>
                        <div class="report-tab-col report-tab-col-right d-flex column" style="width: 50%; overflow-y: auto; padding-left: 8px;">
                            <button class="c-button mt-5 mr-5 report-tab-btn"
                                v-for="r in otherReports"
                                @click="selectReport(r)" :class="{'menu-color-red': !r.hasAns, 'menu-color-white': r.hasAns}">
                                Репорт #{{ r.number }}
                                <span v-if="r.media" class="menu-color-green ml-auto">( МЕДИА )</span>
                                <span v-if="r.leader" class="menu-color-gold ml-auto">( ЛИДЕР )</span>
                            </button>
                        </div>
                    </div>
                </div>
                <div v-if="openReport != -1" class="d-flex column">
                    <div class="d-flex">
                        <div ref="chat" style="width: 650px; height: 290px; overflow-x: auto;">
                            <div v-for="d in reportData.list" class="mt-5" style="width: 600px;">{{ d.name }} : {{ d.text }}</div>
                        </div>
                        <div class="d-flex ml-10">
                            <div class="d-flex column">
                                <button class="c-button mt-5" @click="reToPlayer(reportPlayerId)">RE</button>
                                <button class="c-button mt-5" @click="teleportTo(reportPlayerId)">GOTO</button>
                                <button class="c-button mt-5" @click="teleportToUp(reportPlayerId)">GOTOUP</button>
                                <button class="c-button mt-5" @click="gethereTo(reportPlayerId)">GETHERE</button>
                                <button class="c-button mt-5" @click="dimension(reportPlayerId)">DIMENSION_SYNC</button>
                                <button class="c-button mt-5" @click="setGPSToPlayer(reportPlayerId, 0)">GPS MY</button>
                                <button class="c-button mt-5" @click="setGPSToPlayer(reportPlayerId, 1)">GPS POINT</button>
                            </div>
                            <div class="d-flex column ml-10">
                                <button class="c-button mt-5" @click="showPlayerHistory(reportData.cId)">HISTORY</button>
                                <button class="c-button mt-5" @click="showPlayersFindJobs">players_find_jobs</button>
                            </div>
                        </div>
                    </div>
                    <div class="d-flex center-align mt-10">
                        <div class="c-input-block" style="width: 300px;">
                            <input v-model="messageForm" @keyup.enter="sendMessage(messageForm)" class="c-input" placeholder="Сообщение">
                        </div>
                        <div @click="openPlayerTab(reportPlayerId)" class="ml-10">Репорт #{{ reportData.number }} | ID Игрока: {{ reportPlayerId }} <span v-if="reportData.media" class="menu-color-green">( МЕДИА )</span> <span v-if="reportData.leader" class="menu-color-gold">( ЛИДЕР )</span></div>
                        <button class="c-button ml-10" @click="openReport = -1; updateAsync();">Закрыть</button>
                        <button class="c-button ml-10" @click="deleteReport(openReport);">Удалить репорт</button>
                    </div>
                </div>
            </div>
            <div class="report-tab-sidebar d-flex column ml-10">
                <button @click="updateAsync()" class="c-button">Обновить</button>
            </div>
        </div>
    `,computed:{hasTakenSplit(){return this.takenReports.length>0},takenReports(){const n=this.adminName;return n?this.reportList.filter(r=>r.blockedBy===n):[]},otherReports(){const n=this.adminName;return n?this.reportList.filter(r=>r.blockedBy!==n):this.reportList}},data:()=>({reportList:[],reportData:[],openReport:-1,reportPlayerId:-1,adminName:"",messageForm:""}),methods:{mapReportRows(rows){return(Array.isArray(rows)?rows:[]).map(e=>({number:e[0],id:e[1],hasAns:!!e[2],media:!!e[3],leader:!!e[4],blockedBy:e[5]||""}))},async updateAsync(){try{const res=await serverAPI.getAsync("server_reportSystem_getReportList");if(Array.isArray(res)){this.reportList=this.mapReportRows(res)}else{this.reportList=this.mapReportRows(res&&res.rows);this.adminName=res&&res.adminName?String(res.adminName):""}}catch(e){adminConsole.notifyError(e)}},async sendMessage(e){try{await serverAPI.getAsync("server_reportSystem_sendMessageToReport",{id:this.openReport,message:e}),this.messageForm=""}catch(e){adminConsole.notifyError(e)}},async selectReport(r){try{if(!r.blockedBy){await serverAPI.getAsync("server_reportSystem_takeReport",r.number);await this.updateAsync()}const t=await serverAPI.getAsync("server_reportSystem_getReportData",r.number);const n=typeof r.id==="number"?r.id:parseInt(r.id,10);this.reportData={number:t[0],cId:t[1],hasAns:!!t[2],media:!!t[3],leader:!!t[4],list:t[5].map(e=>({name:e[0],text:e[1]}))},this.openReport=r.number,this.reportPlayerId=Number.isFinite(n)?n:-1,this.$nextTick(()=>{this.$refs.chat.scrollTop=this.$refs.chat.scrollHeight})}catch(e){adminConsole.notifyError(e),this.openReport=-1,this.reportPlayerId=-1}},async reToPlayer(e){try{await serverAPI.getAsync("server_adminConsole_command",["re",[e]])}catch(e){adminConsole.notifyError(e)}},async teleportTo(e){try{await serverAPI.getAsync("server_adminConsole_command",["goto",[e]])}catch(e){adminConsole.notifyError(e)}},async teleportToUp(e){try{await serverAPI.getAsync("server_adminConsole_command",["gotoup",[e]])}catch(e){adminConsole.notifyError(e)}},async gethereTo(e){try{await serverAPI.getAsync("server_adminConsole_command",["gethere",[e]])}catch(e){adminConsole.notifyError(e)}},async dimension(e){try{await serverAPI.getAsync("server_adminConsole_command",["dimension_sync",[e]])}catch(e){adminConsole.notifyError(e)}},async showPlayerHistory(e){try{await serverAPI.getAsync("server_adminConsole_command",["history",[e]])}catch(e){adminConsole.notifyError(e)}},async showPlayersFindJobs(){try{const e=await serverAPI.getAsync("server_adminConsole_command",["players_find_jobs",[]]);adminConsole.openInfoModal("ИГРОКИ НА РАБОТЕ",(Array.isArray(e)?e:[]).map(e=>({name:Array.isArray(e)?e[0]:e.name,count:Array.isArray(e)?e[1]:e.count})))}catch(e){adminConsole.notifyError(e)}},async setGPSToPlayer(e,t){const n=0===t?await serverAPI.callApiAsync("player.getPosition"):await serverAPI.callApiAsync("player.getWaypointPosition");if(!n)return adminConsole.notifyError("Точка не найдена");try{await serverAPI.getAsync("server_adminConsole_command",["set_gps",[e,n.x,n.y,n.z]]),adminConsole.notifyText(0===t?"Игроку отправлено ваша текущая позиция":"Игроку отправлена позиция метки с вашей карты")}catch(e){adminConsole.notifyError(e)}},async openPlayerTab(e){adminConsole.openTab({template:playerTab},e)},async deleteReport(e){try{await serverAPI.getAsync("server_reportSystem_deleteReport",e),this.openReport=-1,this.reportPlayerId=-1,this.updateAsync()}catch(e){adminConsole.notifyError(e)}},async onOpen(){-1==this.openReport?await this.updateAsync():await this.selectReport({number:this.openReport,id:this.reportPlayerId,blockedBy:this.adminName})}}});
