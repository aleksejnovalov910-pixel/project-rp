const fs = require("fs");
const path = require("path");
const roots = ["json","src_cef/src/json/clothes","client_packages/interface/lifehud/json/clothes"];
const files = ["tattoo_Head.json","tattoo_Torso.json","tattoo_LeftArm.json","tattoo_RightArm.json","tattoo_LeftLeg.json","tattoo_RightLeg.json"];
const BLACK_HEAD = new Set(["Blackwork Shade Neck","Blackwork Shade Chin","Blackwork Full Neck"]);
const BLACK_TORSO = new Set(["Blackwork Shade Torso","Blackwrok Comb Torso","Blackwrok Ink Torso"]);
function readJson(p){let raw=fs.readFileSync(p,"utf8");if(raw.charCodeAt(0)===0xfeff)raw=raw.slice(1);return JSON.parse(raw);}
function remapHash(h){if(!h||typeof h!=="string")return h;const m=h.match(/^MP_Hstattoos_Tattoo_(\d{3})_(M|F)$/);return m?"MP_Gta5rptattoo_Tat_"+m[1]+"_"+m[2]:h;}
function fillFemale(e){if((!e.FemaleHash||e.FemaleHash==="")&&e.MaleHash&&e.MaleHash.endsWith("_M")){e.FemaleHash=e.MaleHash.slice(0,-2)+"_F";return true;}return false;}
function customPrice(entry){if(BLACK_HEAD.has(entry.Name))return 315789;if(BLACK_TORSO.has(entry.Name))return 684211;if(entry.Dictionary!=="gta5rptattoo_overlays")return null;const hash=entry.MaleHash||"";if(!hash.startsWith("MP_Gta5rptattoo_Tat_")&&!hash.startsWith("MP_Hstattoos_Tattoo_"))return null;const n=(entry.Slots||[]).length;if(n<=2)return 184210;if(n<=4)return 263158;return 368421;}
function fixEntry(e){let changed=false;const wasHstat=e.Dictionary==="hstattoos_overlays"||(e.MaleHash||"").startsWith("MP_Hstattoos_Tattoo_");if(wasHstat){e.Dictionary="gta5rptattoo_overlays";e.MaleHash=remapHash(e.MaleHash);e.FemaleHash=remapHash(e.FemaleHash);changed=true;}if(fillFemale(e))changed=true;const p=customPrice(e);if(p!=null&&e.Price!==p){e.Price=p;changed=true;}return changed;}
function writeOneLineDict(data){const keys=Object.keys(data).sort((a,b)=>Number(a)-Number(b));return "{\n"+keys.map(k=>'\t"'+k+'": '+JSON.stringify(data[k])).join(",\n")+"\n}\n";}
let total=0;
for(const root of roots){for(const file of files){const p=path.join(__dirname,"..",root,file);if(!fs.existsSync(p)){console.log("skip",p);continue;}const data=readJson(p);let n=0;for(const k of Object.keys(data)){if(fixEntry(data[k]))n++;}fs.writeFileSync(p,writeOneLineDict(data),"utf8");total+=n;console.log(root+"/"+file+": "+n);}}
console.log("done",total);
