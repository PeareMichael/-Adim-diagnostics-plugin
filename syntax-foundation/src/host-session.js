"use strict";
const PROTOCOL="syntax.plugin/1";
const METHOD_CAP={"ui.panel.present":"ui.panel.present","health.summary.read":"health.summary.read","storage.get":"storage.private","storage.put":"storage.private","storage.delete":"storage.private"};
const CAPS=new Set(["ui.panel.present","health.summary.read","storage.private"]);
const ERRORS=new Set(["INVALID_MESSAGE","UNSUPPORTED_PROTOCOL","UNKNOWN_METHOD","INVALID_PARAMS","PERMISSION_DENIED","PLUGIN_DISABLED","SESSION_CLOSED","REQUEST_TIMEOUT","RESOURCE_LIMIT","STORAGE_QUOTA_EXCEEDED","SCHEMA_MISMATCH","HOST_UNAVAILABLE","INTERNAL_ERROR"]);
const HEALTH=new Set(["ok","degraded","unavailable","unknown"]),SUBSYSTEMS=new Set(["browser","update","plugin_runtime","plugin_storage","network"]);
const SEMVER=/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/,SAFE=/^[A-Za-z0-9._-]+$/;
const STOP=new Set(["user_disabled","permission_revoked","host_shutdown","update","uninstall","runtime_failure","resource_limit"]);
function obj(x){
 if(x===null||typeof x!=="object"||Array.isArray(x))return false;
 try{
  const prototype=Object.getPrototypeOf(x);
  if(prototype!==Object.prototype&&prototype!==null)return false;
  return Reflect.ownKeys(x).every(key=>{
   if(typeof key!=="string")return false;
   const descriptor=Object.getOwnPropertyDescriptor(x,key);
   return Boolean(descriptor&&descriptor.enumerable&&Object.hasOwn(descriptor,"value"));
  });
 }catch(_){return false;}
}
function denseDataArray(value,maxItems=256){
 if(!Array.isArray(value)||value.length>maxItems)return false;
 try{
  if(Object.getPrototypeOf(value)!==Array.prototype)return false;
  const keys=Reflect.ownKeys(value);
  if(keys.length!==value.length+1||keys.some(key=>typeof key==="symbol"||(key!=="length"&&!/^(0|[1-9][0-9]*)$/.test(key))))return false;
  for(let i=0;i<value.length;i++){
   const descriptor=Object.getOwnPropertyDescriptor(value,String(i));
   if(!descriptor||!descriptor.enumerable||!Object.hasOwn(descriptor,"value"))return false;
  }
  return true;
 }catch(_){return false;}
}
function isUtcDateTime(value){
 const m=typeof value==="string"&&/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?Z$/.exec(value);
 if(!m)return false;
 const year=Number(m[1]),month=Number(m[2]),day=Number(m[3]),hour=Number(m[4]),minute=Number(m[5]),second=Number(m[6]);
 if(month<1||month>12||hour>23||minute>59||second>59)return false;
 const leap=year%4===0&&(year%100!==0||year%400===0);
 const days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
 return day>=1&&day<=days[month-1];
}
function exact(x,keys){return obj(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));}
function err(message,code="INVALID_MESSAGE"){const e=new Error(message);e.code=code;return e;}
function snapshotData(value,maxBytes=16384){
 const seen=new WeakSet(),encoder=new TextEncoder();let nodes=0;
 function copy(item,depth){
  if(++nodes>4096||depth>32)throw new TypeError("Data value exceeds traversal limits");
  if(item===null||typeof item==="string"||typeof item==="boolean")return item;
  if(typeof item==="number"){if(!Number.isFinite(item))throw new TypeError("Non-finite data number");return item;}
  if(typeof item!=="object"||seen.has(item))throw new TypeError("Value is not bounded JSON data");
  seen.add(item);
  if(Array.isArray(item)){
   if(Object.getPrototypeOf(item)!==Array.prototype)throw new TypeError("Array prototype is not plain");
   const lengthDescriptor=Object.getOwnPropertyDescriptor(item,"length");
   if(!lengthDescriptor||!Object.hasOwn(lengthDescriptor,"value")||lengthDescriptor.value>4096)throw new TypeError("Invalid array length");
   const length=lengthDescriptor.value,keys=Reflect.ownKeys(item);
   if(keys.length!==length+1||keys.some(key=>typeof key==="symbol"||(key!=="length"&&!/^(0|[1-9][0-9]*)$/.test(key))))throw new TypeError("Array is sparse or extended");
   const out=new Array(length);
   for(let i=0;i<length;i++){const d=Object.getOwnPropertyDescriptor(item,String(i));if(!d||!d.enumerable||!Object.hasOwn(d,"value"))throw new TypeError("Array contains accessor or hidden value");out[i]=copy(d.value,depth+1);}
   return out;
  }
  const prototype=Object.getPrototypeOf(item);
  if(prototype!==Object.prototype&&prototype!==null)throw new TypeError("Object prototype is not plain");
  const keys=Reflect.ownKeys(item);if(keys.length>4096||keys.some(key=>typeof key!=="string"))throw new TypeError("Object has invalid keys");
  const out={};
  for(const key of keys){const d=Object.getOwnPropertyDescriptor(item,key);if(!d||!d.enumerable||!Object.hasOwn(d,"value"))throw new TypeError("Object contains accessor or hidden value");Object.defineProperty(out,key,{value:copy(d.value,depth+1),enumerable:true,writable:true,configurable:true});}
  return out;
 }
 try{const result=copy(value,0),encoded=JSON.stringify(result);if(typeof encoded!=="string"||encoder.encode(encoded).length>maxBytes)return null;return result;}catch(_){return null;}
}
function deepFreeze(value){
 if(value&&typeof value==="object"){for(const key of Object.keys(value))deepFreeze(value[key]);Object.freeze(value);}
 return value;
}
function isBoundedJsonValue(value, maxBytes = 16384) {
 const MAX_DEPTH=32,MAX_NODES=4096,encoder=new TextEncoder();
 const seen=new WeakSet(),root={value:undefined},pending=[{item:value,parent:root,key:"value",depth:0}];
 let nodes=0,budget=0;
 function account(text){if(text.length>maxBytes)return false;budget+=encoder.encode(text).length;return budget<=maxBytes;}
 try{
  if(typeof Object.prototype.toJSON!=="undefined"||typeof Array.prototype.toJSON!=="undefined")return false;
  while(pending.length){
   const {item,parent,key,depth}=pending.pop();
   if(++nodes>MAX_NODES||depth>MAX_DEPTH)return false;
   if(item===null||typeof item==="boolean"){parent[key]=item;budget+=5;if(budget>maxBytes)return false;continue;}
   if(typeof item==="string"){if(!account(item))return false;parent[key]=item;continue;}
   if(typeof item==="number"){if(!Number.isFinite(item))return false;parent[key]=item;budget+=24;if(budget>maxBytes)return false;continue;}
   if(typeof item!=="object"||seen.has(item))return false;
   seen.add(item);
   if(Array.isArray(item)){
    if(Object.getPrototypeOf(item)!==Array.prototype)return false;
    const keys=Reflect.ownKeys(item);
    if(item.length>MAX_NODES||keys.length!==item.length+1||keys.some(k=>typeof k==="symbol"||(k!=="length"&&!/^(0|[1-9][0-9]*)$/.test(k))))return false;
    const copy=new Array(item.length);parent[key]=copy;budget+=2+item.length;if(budget>maxBytes)return false;
    for(let i=0;i<item.length;i++){
     const descriptor=Object.getOwnPropertyDescriptor(item,String(i));
     if(!descriptor||!descriptor.enumerable||!Object.hasOwn(descriptor,"value"))return false;
     pending.push({item:descriptor.value,parent:copy,key:i,depth:depth+1});
    }
   }else{
    const prototype=Object.getPrototypeOf(item);
    if(prototype!==Object.prototype&&prototype!==null)return false;
    const keys=Reflect.ownKeys(item);
    if(keys.length>MAX_NODES||keys.some(k=>typeof k==="symbol"))return false;
    const copy=Object.create(null);parent[key]=copy;budget+=2+keys.length*2;if(budget>maxBytes)return false;
    for(const name of keys){
     const descriptor=Object.getOwnPropertyDescriptor(item,name);
     if(!descriptor||!descriptor.enumerable||!Object.hasOwn(descriptor,"value")||!account(name))return false;
     pending.push({item:descriptor.value,parent:copy,key:name,depth:depth+1});
    }
   }
  }
  const encoded=JSON.stringify(root.value);
  return typeof encoded==="string"&&encoder.encode(encoded).length<=maxBytes;
 }catch(_){return false;}
}
function validateParams(m,p){
 if(!obj(p))throw err("Params must be an object.");
 if(m==="ui.panel.present"){if(!exact(p,["title","body","severity","actions"])||typeof p.title!=="string"||p.title.length<1||p.title.length>80||typeof p.body!=="string"||p.body.length>8192||!["info","success","warning","error"].includes(p.severity)||!Array.isArray(p.actions)||p.actions.length!==0)throw err("Invalid panel params.");return;}
 if(m==="health.summary.read"){if(Object.keys(p).length!==0)throw err("Health summary requires empty params.");return;}
 if(m==="storage.get"||m==="storage.delete"){if(!exact(p,["key"])||typeof p.key!=="string"||!/^[a-z0-9][a-z0-9._-]{0,127}$/.test(p.key))throw err("Invalid storage key.");return;}
 if(m==="storage.put"){if(!exact(p,["key","value"])||typeof p.key!=="string"||!/^[a-z0-9][a-z0-9._-]{0,127}$/.test(p.key)||!isBoundedJsonValue(p.value))throw err("Invalid storage params or value exceeds v1 JSON limit.");return;}
 throw err("Unknown method.");
}
function validateResult(m,r){
 if(!obj(r))throw err("Host result must be an object.");
 if(m==="ui.panel.present"){if(!exact(r,["panelId","presentation"])||r.presentation!=="accepted"||typeof r.panelId!=="string"||r.panelId.length<1||r.panelId.length>64||!SAFE.test(r.panelId))throw err("Invalid panel response.");}
 else if(m==="health.summary.read"){if(!exact(r,["schemaVersion","checkedAt","overallStatus","subsystems"])||r.schemaVersion!==1||!isUtcDateTime(r.checkedAt)||!HEALTH.has(r.overallStatus)||!denseDataArray(r.subsystems,5)||r.subsystems.length<1)throw err("Invalid health summary.");const seen=new Set();for(const s of r.subsystems){if(!exact(s,["id","status"])||!SUBSYSTEMS.has(s.id)||!HEALTH.has(s.status)||seen.has(s.id))throw err("Invalid health subsystem.");seen.add(s.id);}}
 else if(m==="storage.get"){if(r.found===false){if(!exact(r,["found"]))throw err("Invalid storage result.");}else if(r.found===true){if(!exact(r,["found","value"])||!isBoundedJsonValue(r.value))throw err("Invalid or oversized storage result.");}else throw err("Invalid storage result.");}
 else if(m==="storage.put"&&(!exact(r,["stored"])||r.stored!==true))throw err("Invalid storage result.");
 else if(m==="storage.delete"&&(!exact(r,["deleted"])||typeof r.deleted!=="boolean"))throw err("Invalid storage result.");
}
function createHostSession(options={}){
 const transport=options.transport,defaultTimeout=options.requestTimeoutMs===undefined?5000:options.requestTimeoutMs;
 if(typeof transport!=="function")throw new TypeError("transport must be a session-bound broker transport");
 if(!Number.isSafeInteger(defaultTimeout)||defaultTimeout<1||defaultTimeout>30000)throw new RangeError("Invalid request timeout");
 let state="awaiting_start",hostState="ready",sessionContext=null,hostApiVersion=null,pluginVersion=null,seq=0;
 const grants=new Map(),pending=new Set(),sessionAbort=new AbortController();
 function cancel(cap,code,msg){for(const p of pending)if(!cap||p.capability===cap)p.controller.abort(err(msg,code));}
 function active(){if(state!=="active")throw err("Session is not active.","SESSION_CLOSED");if(hostState==="offline"||hostState==="recovering")throw err("Host is unavailable.","HOST_UNAVAILABLE");}
 function getGrantedCapabilities(){return Object.freeze(Array.from(grants,([id,version])=>Object.freeze({id,version})));}
 function handleEvent(e){
  e=snapshotData(e);if(!obj(e)||e.protocol!==PROTOCOL||e.type!=="event"||typeof e.event!=="string"||!obj(e.params))throw err("Invalid lifecycle envelope.");
  if(e.event==="lifecycle.start"){
   if(state!=="awaiting_start"||!exact(e,["protocol","type","event","params"])||!exact(e.params,["hostApiVersion","pluginVersion","grantedCapabilities","sessionContext"])||typeof e.params.hostApiVersion!=="string"||!SEMVER.test(e.params.hostApiVersion)||typeof e.params.pluginVersion!=="string"||!SEMVER.test(e.params.pluginVersion)||typeof e.params.sessionContext!=="string"||e.params.sessionContext.length<16||e.params.sessionContext.length>256||!denseDataArray(e.params.grantedCapabilities,16))throw err("Invalid or repeated lifecycle.start.");
   const initialGrants=new Map();
   for(const g of e.params.grantedCapabilities){if(!exact(g,["id","version"])||!CAPS.has(g.id)||g.version!==1||initialGrants.has(g.id))throw err("Invalid or duplicate grant.");initialGrants.set(g.id,1);}
   for(const [id,version] of initialGrants)grants.set(id,version);
   hostApiVersion=e.params.hostApiVersion;pluginVersion=e.params.pluginVersion;sessionContext=e.params.sessionContext;state="active";return Object.freeze({accepted:true,state});
  }
  if(state!=="active"||!exact(e,["protocol","type","event","params"]))throw err("Lifecycle event is invalid in current state.");
  if(e.event==="lifecycle.stop"){if(!exact(e.params,["reason"])||!STOP.has(e.params.reason))throw err("Invalid stop event.");state="stopped";sessionAbort.abort(err("Host stopped session.","SESSION_CLOSED"));cancel(null,"SESSION_CLOSED","Host stopped session.");}
  else if(e.event==="lifecycle.permission_changed"){const p=e.params;if(!exact(p,["capabilityId","version","granted"])||!CAPS.has(p.capabilityId)||p.version!==1||typeof p.granted!=="boolean")throw err("Invalid permission event.");if(p.granted)grants.set(p.capabilityId,1);else{grants.delete(p.capabilityId);cancel(p.capabilityId,"PERMISSION_DENIED","Capability revoked.");}}
  else if(e.event==="lifecycle.host_state_changed"){if(!exact(e.params,["state"])||!["ready","degraded","offline","recovering"].includes(e.params.state))throw err("Invalid host state event.");hostState=e.params.state;if(hostState==="offline"||hostState==="recovering")cancel(null,"HOST_UNAVAILABLE","Host unavailable.");}
  else if(e.event==="lifecycle.update_pending"){if(!exact(e.params,["targetVersion"])||typeof e.params.targetVersion!=="string"||!SEMVER.test(e.params.targetVersion))throw err("Invalid update event.");state="stopped";sessionAbort.abort(err("Update pending.","SESSION_CLOSED"));cancel(null,"SESSION_CLOSED","Update pending.");}
  else throw err("Unknown lifecycle event.");
  return Object.freeze({accepted:true,state,hostState});
 }
 async function request(method,p,opts={}){
  active();if(!Object.hasOwn(METHOD_CAP,method))throw err("Unknown method.");p=snapshotData(p,32768);if(!p)throw err(method==="storage.put"?"Invalid storage params or value exceeds v1 JSON limit.":"Params must be an object.");validateParams(method,p);p=deepFreeze(p);
  const capability=METHOD_CAP[method];if(!grants.has(capability))throw err("Capability not granted.","PERMISSION_DENIED");
  const timeout=opts.timeoutMs===undefined?defaultTimeout:opts.timeoutMs;if(!Number.isSafeInteger(timeout)||timeout<1||timeout>30000)throw new RangeError("Invalid timeout");
  const external=opts.signal;if(external!==undefined&&(!external||typeof external.addEventListener!=="function"||typeof external.removeEventListener!=="function"||typeof external.aborted!=="boolean"))throw new TypeError("signal must be AbortSignal");if(external&&external.aborted)throw err("Request cancelled.","REQUEST_TIMEOUT");if(seq>=999999999)throw new RangeError("Request ID exhausted");
  const id="r-"+String(++seq).padStart(6,"0"),controller=new AbortController(),item={controller,capability};pending.add(item);let timer,externalAbort,sessionAbortHandler,abortListener;
  try{
   const aborted=new Promise((_,reject)=>{abortListener=()=>reject(controller.signal.reason||err("Request aborted.","REQUEST_TIMEOUT"));controller.signal.addEventListener("abort",abortListener,{once:true});});
   if(external){externalAbort=()=>controller.abort(err("Caller cancelled.","REQUEST_TIMEOUT"));external.addEventListener("abort",externalAbort,{once:true});}
   sessionAbortHandler=()=>controller.abort(sessionAbort.signal.reason||err("Session ended.","SESSION_CLOSED"));sessionAbort.signal.addEventListener("abort",sessionAbortHandler,{once:true});
   timer=setTimeout(()=>controller.abort(err("Request deadline expired.","REQUEST_TIMEOUT")),timeout);
   const message=Object.freeze({protocol:PROTOCOL,type:"request",id,method,params:p});
   const rawResponse=await Promise.race([Promise.resolve().then(()=>transport(message,Object.freeze({signal:controller.signal,timeoutMs:timeout}))),aborted]);
   if(controller.signal.aborted)throw controller.signal.reason;
   const response=snapshotData(rawResponse,32768);if(!response)throw err("Host result must be an object.");if(!obj(response)||response.protocol!==PROTOCOL||response.type!=="response"||response.id!==id)throw err("Response does not match outstanding request/session.");
   if(response.ok===false){if(!exact(response,["protocol","type","id","ok","error"])||!exact(response.error,["code","message"])||!ERRORS.has(response.error.code)||typeof response.error.message!=="string"||response.error.message.length<1||response.error.message.length>240)throw err("Invalid host error response.");throw err("Host request failed: "+response.error.code,response.error.code);}
   if(!exact(response,["protocol","type","id","ok","result"])||response.ok!==true)throw err("Invalid success response.");
   validateResult(method,response.result);active();if(!grants.has(capability))throw err("Grant revoked during request.","PERMISSION_DENIED");return deepFreeze(response.result);
  }finally{if(timer)clearTimeout(timer);if(external&&externalAbort){try{external.removeEventListener("abort",externalAbort);}catch(_){}}if(sessionAbortHandler)sessionAbort.signal.removeEventListener("abort",sessionAbortHandler);if(abortListener)controller.signal.removeEventListener("abort",abortListener);pending.delete(item);}
 }
 return Object.freeze({handleEvent,request,getGrantedCapabilities,get state(){return state;},get hostState(){return hostState;},get signal(){return sessionAbort.signal;},get sessionContext(){return sessionContext;},get hostInfo(){return hostApiVersion?Object.freeze({available:state==="active",contractId:"syntax.plugin-host",protocol:PROTOCOL,hostApiVersion,pluginVersion}):null;}});
}
module.exports={createHostSession,PROTOCOL,CAPABILITY_BY_METHOD:METHOD_CAP};
