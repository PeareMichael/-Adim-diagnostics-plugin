"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createDiagnosticsRunner, createPlatformChecks, MAX_CHECKS } = require("../src/diagnostics-core");
const { createHostPanelReporter, formatReport } = require("../src/host-panel");
const resultSchema = JSON.parse(fs.readFileSync(path.join(__dirname, "../schemas/diagnostics-result.schema.json"), "utf8"));

test("runner normalizes all supported outcomes and calculates aggregate status", async () => {
  const runner = createDiagnosticsRunner({ checks: [
    { id: "runtime.start", title: "Runtime", category: "runtime", run: async () => ({ status: "pass", summary: "Ready" }) },
    { id: "permissions.optional", title: "Optional permission", category: "permissions", run: async () => ({ status: "skip", summary: "Not granted" }) },
    { id: "storage.health", title: "Storage", category: "storage", run: async () => ({ status: "warn", summary: "Near quota" }) },
    { id: "feature.config", title: "Feature", category: "feature", run: async () => ({ status: "fail", summary: "Invalid configuration" }) }
  ] });
  const report = await runner.run();
  assert.deepEqual(report.counts, { pass: 1, warn: 1, fail: 1, skip: 1 });
  assert.equal(report.overallStatus, "fail");
  assert.equal(report.results.length, 4);
});

test("one thrown check does not prevent later checks from running", async () => {
  let laterRan = false;
  const runner = createDiagnosticsRunner({ checks: [
    { id: "first.check", title: "First", category: "test", run: async () => { throw new Error("secret details"); } },
    { id: "second.check", title: "Second", category: "test", run: async () => { laterRan = true; return { status: "pass", summary: "OK" }; } }
  ] });
  const report = await runner.run();
  assert.equal(report.results[0].status, "fail");
  assert.equal(report.results[0].summary, "Check failed unexpectedly.");
  assert.equal(report.results[0].details.length, 0);
  assert.equal(laterRan, true);
});

test("timed-out check receives abort signal and is reported as failure", async () => {
  let aborted = false;
  const runner = createDiagnosticsRunner({ timeoutMs: 10, checks: [
    { id: "slow.check", title: "Slow", category: "runtime", run: ({ signal }) => new Promise(resolve => {
      signal.addEventListener("abort", () => { aborted = true; resolve({ status: "pass", summary: "late" }); });
    }) }
  ] });
  const report = await runner.run();
  assert.equal(report.results[0].status, "fail");
  assert.equal(report.results[0].summary, "Check timed out.");
  assert.equal(aborted, true);
});

test("invalid result shapes fail closed and output strings are bounded", async () => {
  const runner = createDiagnosticsRunner({ checks: [
    { id: "bad.result", title: "Bad", category: "test", run: async () => ({ status: "unknown", summary: "x".repeat(500) }) }
  ] });
  const report = await runner.run();
  assert.equal(report.results[0].status, "fail");
  assert.equal(report.results[0].summary, "Check returned an unsupported status.");
});

test("runner rejects duplicate and unknown check identifiers", async () => {
  assert.throws(() => createDiagnosticsRunner({ checks: [
    { id: "same.id", title: "A", category: "x", run() {} },
    { id: "same.id", title: "B", category: "x", run() {} }
  ] }), /Duplicate diagnostic check id/);
  const runner = createDiagnosticsRunner({ checks: [] });
  await assert.rejects(runner.run({ ids: ["missing.check"] }), /Unknown diagnostic check id/);
});

test("selected checks run only the requested group in stable order", async () => {
  const calls = [];
  const runner = createDiagnosticsRunner({ checks: [
    { id: "alpha.check", title: "Alpha", category: "x", run: async () => { calls.push("alpha"); return { status: "pass", summary: "ok" }; } },
    { id: "beta.check", title: "Beta", category: "x", run: async () => { calls.push("beta"); return { status: "pass", summary: "ok" }; } }
  ] });
  const report = await runner.run({ ids: ["beta.check"] });
  assert.deepEqual(calls, ["beta"]);
  assert.deepEqual(report.results.map(x => x.id), ["beta.check"]);
});

test("panel reporter does not call host without an explicit capability grant", async () => {
  let calls = 0;
  const reporter = createHostPanelReporter({ request: async () => { calls += 1; return { panelId: "p1", presentation: "accepted" }; } });
  const result = await reporter.present({
    overallStatus: "skip", counts: { pass: 0, warn: 0, fail: 0, skip: 0 }, results: []
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.reason, "capability_not_granted");
  assert.equal(calls, 0);
});

test("panel reporter uses only display-only v1 panel request with empty actions", async () => {
  let captured;
  const reporter = createHostPanelReporter({
    grantedCapabilities: [{ id: "ui.panel.present", version: 1 }],
    request: async (method, params) => { captured = { method, params }; return { panelId: "diag-1", presentation: "accepted" }; }
  });
  const result = await reporter.present({
    overallStatus: "warn",
    counts: { pass: 0, warn: 1, fail: 0, skip: 0 },
    results: [{ id: "runtime.start", status: "warn", summary: "Limited" }]
  });
  assert.equal(result.status, "shown");
  assert.equal(captured.method, "ui.panel.present");
  assert.deepEqual(captured.params.actions, []);
  assert.equal(captured.params.severity, "warning");
});

test("panel reporter treats permission denial as unavailable and never leaks exception text", async () => {
  const reporter = createHostPanelReporter({
    grantedCapabilities: [{ id: "ui.panel.present", version: 1 }],
    request: async () => { const error = new Error("sensitive internal detail"); error.code = "PERMISSION_DENIED"; throw error; }
  });
  const result = await reporter.present({ overallStatus: "skip", counts: { pass: 0, warn: 0, fail: 0, skip: 0 }, results: [] });
  assert.deepEqual(result, { status: "unavailable", reason: "permission_denied" });
  assert.equal(formatReport({ overallStatus: "skip", counts: { pass: 0, warn: 0, fail: 0, skip: 0 }, results: [] }).includes("sensitive"), false);
});

test("diagnostics result schema is independently versioned from host health summary", () => {
  assert.equal(resultSchema.$schema, "https://json-schema.org/draft/2020-12/schema");
  assert.equal(resultSchema.properties.schema.const, "syntax.diagnostics-result/0.1.0-draft");
  assert.deepEqual(resultSchema.properties.overallStatus.enum, ["pass", "warn", "fail", "skip"]);
  assert.equal(resultSchema.additionalProperties, false);
});

test("formatted report keeps separate lines for readable host presentation", () => {
  const body = formatReport({
    overallStatus: "pass",
    counts: { pass: 1, warn: 0, fail: 0, skip: 0 },
    results: [{ id: "runtime.start", status: "pass", summary: "Ready" }]
  });
  assert.equal(body.includes(String.fromCharCode(10)), true);
});


test("caller cancellation aborts the active check and marks remaining checks skipped", async () => {
  const controller = new AbortController();
  let secondRan = false;
  const runner = createDiagnosticsRunner({ timeoutMs: 1000, checks: [
    { id: "first.wait", title: "Wait", category: "test", run: ({ signal }) => new Promise(resolve => {
      signal.addEventListener("abort", () => resolve({ status: "pass", summary: "late" }));
    }) },
    { id: "second.never", title: "Never", category: "test", run: async () => { secondRan = true; return { status: "pass", summary: "unexpected" }; } }
  ] });
  const pending = runner.run({ signal: controller.signal });
  setTimeout(() => controller.abort(), 5);
  const report = await pending;
  assert.equal(report.results[0].status, "skip");
  assert.equal(report.results[1].status, "skip");
  assert.equal(secondRan, false);
  assert.equal(report.overallStatus, "skip");
});

test("runner enforces the maximum check count and identifier length", () => {
  const makeCheck = id => ({ id, title: "Check", category: "test", run: async () => ({ status: "pass", summary: "OK" }) });
  assert.throws(() => createDiagnosticsRunner({ checks: Array.from({ length: MAX_CHECKS + 1 }, (_, i) => makeCheck("check." + i)) }), /cannot exceed/);
  assert.throws(() => createDiagnosticsRunner({ checks: [makeCheck("a".repeat(97))] }), /valid id/);
});

test("platform probes are injected, privacy-minimal and normalize unavailable capabilities", async () => {
  const checks = createPlatformChecks({
    getHostInfo: async () => ({ available: true, contractId: "syntax.plugin-host", protocol: "syntax.plugin/1" }),
    getGrantedCapabilities: async () => [{ id: "storage.private", version: 1 }],
    getStorageEstimate: async () => ({ usageBytes: 95, quotaBytes: 100 })
  });
  const report = await createDiagnosticsRunner({ checks }).run();
  assert.deepEqual(report.results.map(result => result.status), ["pass", "skip", "pass", "skip", "warn"]);
  assert.equal(JSON.stringify(report).includes("usageBytes"), false);
  assert.equal(JSON.stringify(report).includes("quotaBytes"), false);
});

test("platform probes report an unverified or mismatched host as warning", async () => {
  const checks = createPlatformChecks({
    getHostInfo: async () => ({ available: true, contractId: "other.host", protocol: "other/1" })
  });
  const report = await createDiagnosticsRunner({ checks }).run();
  assert.equal(report.results[0].status, "warn");
  assert.equal(report.results[0].summary, "Host contract identifier or protocol does not match the pinned draft.");
});

test("panel output contains real line breaks and never submits panel actions", async () => {
  let captured;
  const reporter = createHostPanelReporter({
    grantedCapabilities: [{ id: "ui.panel.present", version: 1 }],
    request: async (method, params) => {
      captured = { method, params };
      return { panelId: "panel.123", presentation: "accepted" };
    }
  });
  const report = {
    overallStatus: "pass",
    counts: { pass: 1, warn: 0, fail: 0, skip: 0 },
    results: [{ id: "runtime.start", status: "pass", summary: "Ready" }]
  };
  const body = formatReport(report);
  assert.equal(body.includes(String.fromCharCode(10)), true);
  assert.equal(body.includes(String.fromCharCode(92) + "n"), false);
  const result = await reporter.present(report);
  assert.equal(result.status, "shown");
  assert.deepEqual(captured.params.actions, []);
  assert.equal(captured.params.severity, "success");
});

test("panel reporter rejects malformed host panel identifiers", async () => {
  const reporter = createHostPanelReporter({
    grantedCapabilities: [{ id: "ui.panel.present", version: 1 }],
    request: async () => ({ panelId: "not a valid panel id", presentation: "accepted" })
  });
  const result = await reporter.present({ overallStatus: "skip", counts: { pass: 0, warn: 0, fail: 0, skip: 0 }, results: [] });
  assert.deepEqual(result, { status: "unavailable", reason: "invalid_host_response" });
});


test("panel formatter rejects inconsistent counts and aggregate status", () => {
  assert.throws(() => formatReport({
    overallStatus: "pass",
    counts: { pass: 2, warn: 0, fail: 0, skip: 0 },
    results: [{ id: "runtime.start", status: "pass", summary: "Ready" }]
  }), /counts do not match/);
  assert.throws(() => formatReport({
    overallStatus: "warn",
    counts: { pass: 1, warn: 0, fail: 0, skip: 0 },
    results: [{ id: "runtime.start", status: "pass", summary: "Ready" }]
  }), /overall status does not match/);
});

test("diagnostic result details are bounded, sanitized and immutable", async () => {
  const runner = createDiagnosticsRunner({ checks: [
    { id: "safe.output", title: "Safe", category: "test", run: async () => ({
      status: "pass",
      summary: "Ready\\u0000\\u0001",
      details: Array.from({ length: 20 }, () => "x".repeat(400))
    }) }
  ] });
  const report = await runner.run();
  assert.equal(report.results[0].summary.includes(String.fromCharCode(0)), false);
  assert.equal(report.results[0].details.length, 12);
  assert.equal(report.results[0].details[0].length, 240);
  assert.equal(Object.isFrozen(report.results[0]), true);
  assert.equal(Object.isFrozen(report.results[0].details), true);
});


test("health-summary probe accepts only the coarse host allowlist", async () => {
  const checks = createPlatformChecks({
    getGrantedCapabilities: async () => [{ id: "health.summary.read", version: 1 }],
    getHealthSummary: async () => ({
      schemaVersion: 1,
      checkedAt: "2026-12-25T12:00:00Z",
      overallStatus: "degraded",
      subsystems: [
        { id: "browser", status: "ok" },
        { id: "network", status: "degraded" }
      ]
    })
  });
  const report = await createDiagnosticsRunner({ checks }).run();
  const health = report.results.find(result => result.id === "host.health-summary");
  assert.equal(health.status, "warn");
  assert.deepEqual(health.details, ["network: degraded"]);
  assert.equal(JSON.stringify(report).includes("2026-12-25T12:00:00Z"), false);
});

test("health-summary probe rejects duplicate and unapproved subsystem identifiers", async () => {
  const checks = createPlatformChecks({
    getGrantedCapabilities: async () => [{ id: "health.summary.read", version: 1 }],
    getHealthSummary: async () => ({
      schemaVersion: 1,
      checkedAt: "2026-12-26T12:00:00Z",
      overallStatus: "ok",
      subsystems: [
        { id: "browser", status: "ok" },
        { id: "cookies", status: "ok" }
      ]
    })
  });
  const report = await createDiagnosticsRunner({ checks }).run();
  const health = report.results.find(result => result.id === "host.health-summary");
  assert.equal(health.status, "warn");
  assert.equal(health.summary, "Host health summary contains unsupported subsystem data.");
});


test("storage and host health probes are not called without their capability grants", async () => {
  let storageCalls = 0;
  let healthCalls = 0;
  const checks = createPlatformChecks({
    getGrantedCapabilities: async () => [],
    getStorageEstimate: async () => { storageCalls += 1; return { usageBytes: 1, quotaBytes: 10 }; },
    getHealthSummary: async () => { healthCalls += 1; return { schemaVersion: 1, overallStatus: "ok", subsystems: [{ id: "browser", status: "ok" }] }; }
  });
  const report = await createDiagnosticsRunner({ checks }).run();
  assert.equal(storageCalls, 0);
  assert.equal(healthCalls, 0);
  assert.equal(report.results.find(result => result.id === "storage.quota").status, "skip");
  assert.equal(report.results.find(result => result.id === "host.health-summary").status, "skip");
});


test("panel reporter does not treat an unsupported grant version as permission", async () => {
  let calls = 0;
  const reporter = createHostPanelReporter({
    grantedCapabilities: [{ id: "ui.panel.present", version: 2 }],
    request: async () => { calls += 1; return { panelId: "p1", presentation: "accepted" }; }
  });
  const result = await reporter.present({ overallStatus: "skip", counts: { pass: 0, warn: 0, fail: 0, skip: 0 }, results: [] });
  assert.equal(result.reason, "capability_not_granted");
  assert.equal(calls, 0);
});


const {createHostSession}=require("../src/host-session");
const {createDiagnosticsHostAdapter}=require("../src/diagnostics-host-adapter");
function startEvent(grants=["ui.panel.present","health.summary.read"]){return{protocol:"syntax.plugin/1",type:"event",event:"lifecycle.start",params:{hostApiVersion:"1.0.0",pluginVersion:"0.1.0",grantedCapabilities:grants.map(id=>({id,version:1})),sessionContext:"opaque-session-context-1234"}};}
function hostResponse(request,result){return{protocol:"syntax.plugin/1",type:"response",id:request.id,ok:true,result};}

test("broker rejects accessor-backed envelopes and capability arrays without invoking getters",()=>{
 let getterCalls=0;
 const session=createHostSession({transport:async()=>null});
 const event=startEvent();
 Object.defineProperty(event,"protocol",{enumerable:true,get(){getterCalls++;return "syntax.plugin/1";}});
 assert.throws(()=>session.handleEvent(event),/Invalid lifecycle envelope/);
 const nested=startEvent();
 Object.defineProperty(nested.params,"hostApiVersion",{enumerable:true,get(){getterCalls++;return "1.0.0";}});
 assert.throws(()=>session.handleEvent(nested),/Invalid lifecycle envelope/);
 const grants=startEvent([]);
 const grant={id:"health.summary.read",version:1};
 Object.defineProperty(grants.params.grantedCapabilities,"0",{enumerable:true,configurable:true,get(){getterCalls++;return grant;}});
 grants.params.grantedCapabilities.length=1;
 assert.throws(()=>session.handleEvent(grants),/Invalid lifecycle envelope|Invalid or repeated lifecycle.start/);
 assert.equal(getterCalls,0);
});

test("broker rejects accessor-backed host response records and subsystem arrays",async()=>{
 let getterCalls=0;
 const health=createHostSession({transport:async request=>{
  const result={schemaVersion:1,checkedAt:"2026-12-26T15:00:00Z",overallStatus:"ok",subsystems:[]};
  Object.defineProperty(result,"overallStatus",{enumerable:true,get(){getterCalls++;return "ok";}});
  return hostResponse(request,result);
 }});
 health.handleEvent(startEvent(["health.summary.read"]));
 await assert.rejects(health.request("health.summary.read",{}),/Host result must be an object/);
 assert.equal(getterCalls,0);
 const list=createHostSession({transport:async request=>{
  const subsystems=[{id:"browser",status:"ok"}];
  Object.defineProperty(subsystems,"0",{enumerable:true,configurable:true,get(){getterCalls++;return {id:"browser",status:"ok"};}});
  return hostResponse(request,{schemaVersion:1,checkedAt:"2026-12-26T15:00:00Z",overallStatus:"ok",subsystems});
 }});
 list.handleEvent(startEvent(["health.summary.read"]));
 await assert.rejects(list.request("health.summary.read",{}),/Invalid health summary|Host result must be an object/);
 assert.equal(getterCalls,0);
});

test("host session requires start before requests and rejects duplicate starts",async()=>{const s=createHostSession({transport:async()=>{throw Error("must not send");}});await assert.rejects(s.request("health.summary.read",{}),e=>e.code==="SESSION_CLOSED");s.handleEvent(startEvent());assert.equal(s.state,"active");assert.equal(s.hostInfo.contractId,"syntax.plugin-host");assert.throws(()=>s.handleEvent(startEvent()),/Invalid or repeated/);});
test("host session rejects unsupported grants and malformed lifecycle envelopes",()=>{const s=createHostSession({transport:async()=>null});assert.throws(()=>s.handleEvent(startEvent(["camera"])),/Invalid or duplicate grant/);assert.throws(()=>s.handleEvent({protocol:"syntax.plugin/2",type:"event",event:"lifecycle.start",params:{}}),/Invalid lifecycle/);});
test("broker request envelopes use v1 protocol and correlated monotonic IDs",async()=>{const seen=[];const s=createHostSession({transport:async r=>{seen.push(r);return hostResponse(r,{schemaVersion:1,checkedAt:"2026-12-25T12:00:00Z",overallStatus:"ok",subsystems:[{id:"browser",status:"ok"}]});}});s.handleEvent(startEvent());assert.equal((await s.request("health.summary.read",{})).overallStatus,"ok");assert.equal(seen[0].protocol,"syntax.plugin/1");assert.equal(seen[0].id,"r-000001");await assert.rejects(s.request("health.summary.read",{url:"https://private.invalid"}),/empty params/);});
test("storage broker values are JSON-safe and bounded on both request and response",async()=>{
 const session=createHostSession({transport:async request=>{
  if(request.method==="storage.put")return hostResponse(request,{stored:true});
  if(request.method==="storage.get")return hostResponse(request,{found:true,value:{message:"ok"}});
  throw Error("unexpected method");
 }});
 session.handleEvent(startEvent(["storage.private"]));
 assert.deepEqual(await session.request("storage.put",{key:"small",value:{items:[1,true,"ok"]}}),{stored:true});
 assert.deepEqual(await session.request("storage.get",{key:"small"}),{found:true,value:{message:"ok"}});
 await assert.rejects(session.request("storage.put",{key:"nan",value:NaN}),/Invalid storage params or value exceeds v1 JSON limit/);
 await assert.rejects(session.request("storage.put",{key:"undefined",value:undefined}),/Invalid storage params or value exceeds v1 JSON limit/);
 const oversized=createHostSession({transport:async request=>hostResponse(request,{found:true,value:"x".repeat(16385)})});
 oversized.handleEvent(startEvent(["storage.private"]));
 await assert.rejects(oversized.request("storage.get",{key:"large"}),/Invalid or oversized storage result|Host result must be an object/);
 const nonJson=createHostSession({transport:async request=>hostResponse(request,{found:true,value:NaN})});
 nonJson.handleEvent(startEvent(["storage.private"]));
 await assert.rejects(nonJson.request("storage.get",{key:"bad"}),/Invalid or oversized storage result|Host result must be an object/);
});

test("storage JSON validation rejects accessors, symbols and hidden properties without executing getters",async()=>{
 let getterCalls=0;
 const getterValue={};
 Object.defineProperty(getterValue,"secret",{enumerable:true,get(){getterCalls++;return "unexpected";}});
 const symbolValue={safe:true};symbolValue[Symbol("hidden")]="unexpected";
 const hiddenValue={safe:true};Object.defineProperty(hiddenValue,"hidden",{value:"unexpected",enumerable:false});
 const arrayValue=[1];arrayValue.extra="unexpected";
 const session=createHostSession({transport:async request=>hostResponse(request,{stored:true})});
 session.handleEvent(startEvent(["storage.private"]));
 for(const value of [getterValue,symbolValue,hiddenValue,arrayValue]){
  await assert.rejects(session.request("storage.put",{key:"unsafe",value}),/Invalid storage params or value exceeds v1 JSON limit/);
 }
 assert.equal(getterCalls,0);
 const responseSession=createHostSession({transport:async request=>hostResponse(request,{found:true,value:getterValue})});
 responseSession.handleEvent(startEvent(["storage.private"]));
 await assert.rejects(responseSession.request("storage.get",{key:"unsafe"}),/Invalid or oversized storage result|Host result must be an object/);
 assert.equal(getterCalls,0);
});

test("storage JSON validation bounds traversal and safely rejects hostile proxies",async()=>{
 const deep={};let cursor=deep;
 for(let i=0;i<40;i++){cursor.next={};cursor=cursor.next;}
 const many=Object.fromEntries(Array.from({length:4100},(_,i)=>["k"+i,i]));
 const hostile=new Proxy({safe:true},{ownKeys(){throw new Error("proxy trap");}});
 const session=createHostSession({transport:async request=>hostResponse(request,{stored:true})});
 session.handleEvent(startEvent(["storage.private"]));
 for(const value of [deep,many,hostile]){
  await assert.rejects(session.request("storage.put",{key:"bounded",value}),/Invalid storage params or value exceeds v1 JSON limit/);
 }
 const responseSession=createHostSession({transport:async request=>hostResponse(request,{found:true,value:hostile})});
 responseSession.handleEvent(startEvent(["storage.private"]));
 await assert.rejects(responseSession.request("storage.get",{key:"proxy"}),/Invalid or oversized storage result|Host result must be an object/);
});

test("missing grants block requests and revocation cancels an outstanding operation",async()=>{let calls=0,entered;const started=new Promise(r=>{entered=r;});const s=createHostSession({transport:async(_,{signal})=>{calls++;entered();return new Promise((resolve,reject)=>signal.addEventListener("abort",()=>reject(signal.reason),{once:true}));}});s.handleEvent(startEvent(["health.summary.read"]));await assert.rejects(s.request("ui.panel.present",{title:"x",body:"x",severity:"info",actions:[]}),e=>e.code==="PERMISSION_DENIED");const p=s.request("health.summary.read",{});await started;s.handleEvent({protocol:"syntax.plugin/1",type:"event",event:"lifecycle.permission_changed",params:{capabilityId:"health.summary.read",version:1,granted:false}});await assert.rejects(p,e=>e.code==="PERMISSION_DENIED");assert.equal(calls,1);assert.deepEqual(s.getGrantedCapabilities(),[]);});
test("host recovery cancels pending work and stop closes the session",async()=>{const s=createHostSession({transport:async(_,{signal})=>new Promise((resolve,reject)=>signal.addEventListener("abort",()=>reject(signal.reason),{once:true}))});s.handleEvent(startEvent());const p=s.request("health.summary.read",{});await new Promise(r=>setImmediate(r));s.handleEvent({protocol:"syntax.plugin/1",type:"event",event:"lifecycle.host_state_changed",params:{state:"recovering"}});await assert.rejects(p);await assert.rejects(s.request("health.summary.read",{}),e=>e.code==="HOST_UNAVAILABLE");s.handleEvent({protocol:"syntax.plugin/1",type:"event",event:"lifecycle.host_state_changed",params:{state:"ready"}});s.handleEvent({protocol:"syntax.plugin/1",type:"event",event:"lifecycle.stop",params:{reason:"user_disabled"}});assert.equal(s.state,"stopped");await assert.rejects(s.request("health.summary.read",{}),e=>e.code==="SESSION_CLOSED");});
test("host session rejects mismatched response IDs",async()=>{const s=createHostSession({transport:async()=>({protocol:"syntax.plugin/1",type:"response",id:"wrong",ok:true,result:{}})});s.handleEvent(startEvent());await assert.rejects(s.request("health.summary.read",{}),/does not match/);});
test("host request deadline rejects even if transport ignores abort",async()=>{const s=createHostSession({requestTimeoutMs:5,transport:async()=>new Promise(()=>{})});s.handleEvent(startEvent());await assert.rejects(s.request("health.summary.read",{}),e=>e.code==="REQUEST_TIMEOUT");});
test("diagnostics host adapter runs health check and presents display-only report",async()=>{const calls=[];const s=createHostSession({transport:async r=>{calls.push(r.method);if(r.method==="health.summary.read")return hostResponse(r,{schemaVersion:1,checkedAt:"2026-12-25T12:00:00Z",overallStatus:"degraded",subsystems:[{id:"browser",status:"ok"},{id:"network",status:"degraded"}]});if(r.method==="ui.panel.present"){assert.deepEqual(r.params.actions,[]);return hostResponse(r,{panelId:"diag-panel-1",presentation:"accepted"});}throw Error("unexpected method");}});s.handleEvent(startEvent());const result=await createDiagnosticsHostAdapter({session:s}).runAndPresent();assert.equal(result.report.results.find(x=>x.id==="host.health-summary").status,"warn");assert.equal(result.presentation.status,"shown");assert.deepEqual(calls,["health.summary.read","ui.panel.present"]);});
test("diagnostics adapter skips health and panel calls when grants are absent",async()=>{let calls=0;const s=createHostSession({transport:async()=>{calls++;throw Error("must not send");}});s.handleEvent(startEvent([]));const a=createDiagnosticsHostAdapter({session:s});const report=await a.run();assert.equal(report.results.find(x=>x.id==="host.health-summary").status,"skip");assert.equal((await a.present(report)).reason,"capability_not_granted");assert.equal(calls,0);});
test("update pending ends session and blocks later lifecycle events",()=>{const s=createHostSession({transport:async()=>null});s.handleEvent(startEvent());s.handleEvent({protocol:"syntax.plugin/1",type:"event",event:"lifecycle.update_pending",params:{targetVersion:"0.2.0"}});assert.equal(s.state,"stopped");assert.throws(()=>s.handleEvent({protocol:"syntax.plugin/1",type:"event",event:"lifecycle.permission_changed",params:{capabilityId:"health.summary.read",version:1,granted:true}}),/invalid in current state/);});


test("host session rejects impossible UTC calendar timestamps in health responses", async () => {
  const invalidTimes = [
    "2026-13-01T12:00:00Z",
    "2026-02-29T12:00:00Z",
    "2026-04-31T12:00:00Z",
    "2026-12-25T24:00:00Z",
    "2026-12-25T12:60:00Z",
    "2026-12-25T12:00:60Z"
  ];
  for (const checkedAt of invalidTimes) {
    const session = createHostSession({
      transport: async request => hostResponse(request, {
        schemaVersion: 1,
        checkedAt,
        overallStatus: "ok",
        subsystems: [{ id: "browser", status: "ok" }]
      })
    });
    session.handleEvent(startEvent());
    await assert.rejects(session.request("health.summary.read", {}), /Invalid health summary/);
  }
});

test("host session accepts valid leap-day and fractional UTC timestamps", async () => {
  const session = createHostSession({
    transport: async request => hostResponse(request, {
      schemaVersion: 1,
      checkedAt: "2024-02-29T23:59:59.123456Z",
      overallStatus: "ok",
      subsystems: [{ id: "browser", status: "ok" }]
    })
  });
  session.handleEvent(startEvent());
  const result = await session.request("health.summary.read", {});
  assert.equal(result.checkedAt, "2024-02-29T23:59:59.123456Z");
});

test("independent sample plugin reuses the shared core without Admin Diagnostics",async()=>{
 const {createSamplePluginDiagnostics}=require("../examples/independent-sample-plugin");
 const runner=createSamplePluginDiagnostics({configuration:{enabled:true},featureProbe:async()=>true});
 const report=await runner.run();
 assert.deepEqual(report.results.map(item=>item.id),["sample.configuration","sample.feature-ready"]);
 assert.deepEqual(report.results.map(item=>item.status),["pass","pass"]);
 assert.equal(report.overallStatus,"pass");
 assert.equal(runner.checkIds.some(id=>id.startsWith("admin.")),false);
});


test("diagnostic result accessors and hostile records fail closed without invoking getters", async () => {
  let getterCalls = 0;
  const accessor = {};
  Object.defineProperty(accessor, "status", {
    enumerable: true,
    get() { getterCalls += 1; return "pass"; }
  });
  const detailAccessor = ["safe"];
  Object.defineProperty(detailAccessor, "0", {
    enumerable: true,
    configurable: true,
    get() { getterCalls += 1; return "secret"; }
  });
  const detailResult = { status: "pass", summary: "Ready", details: detailAccessor };
  const proxy = new Proxy({ status: "pass", summary: "Ready" }, {
    ownKeys() { throw new Error("hostile diagnostic result"); }
  });
  const runner = createDiagnosticsRunner({ checks: [
    { id: "accessor.result", title: "Accessor", category: "test", run: async () => accessor },
    { id: "accessor.details", title: "Details", category: "test", run: async () => detailResult },
    { id: "proxy.result", title: "Proxy", category: "test", run: async () => proxy }
  ] });
  const report = await runner.run();
  assert.deepEqual(report.results.map(result => result.status), ["fail", "fail", "fail"]);
  assert.equal(getterCalls, 0);
  assert.equal(report.results.every(result => result.details.length === 0), true);
});


test("diagnostics adapter removes session and caller abort listeners after each run", async () => {
  const session = createHostSession({ transport: async () => { throw new Error("no broker call expected"); } });
  session.handleEvent(startEvent([]));
  const caller = new AbortController();
  const counts = { sessionAdded: 0, sessionRemoved: 0, callerAdded: 0, callerRemoved: 0 };
  const sessionSignal = session.signal;
  const sessionAdd = sessionSignal.addEventListener.bind(sessionSignal);
  const sessionRemove = sessionSignal.removeEventListener.bind(sessionSignal);
  const callerAdd = caller.signal.addEventListener.bind(caller.signal);
  const callerRemove = caller.signal.removeEventListener.bind(caller.signal);
  sessionSignal.addEventListener = (...args) => { counts.sessionAdded++; return sessionAdd(...args); };
  sessionSignal.removeEventListener = (...args) => { counts.sessionRemoved++; return sessionRemove(...args); };
  caller.signal.addEventListener = (...args) => { counts.callerAdded++; return callerAdd(...args); };
  caller.signal.removeEventListener = (...args) => { counts.callerRemoved++; return callerRemove(...args); };
  const adapter = createDiagnosticsHostAdapter({ session });
  await adapter.run({ signal: caller.signal });
  assert.equal(counts.sessionAdded, 1);
  assert.equal(counts.sessionRemoved, 1);
  assert.equal(counts.callerAdded, 1);
  assert.equal(counts.callerRemoved, 1);
});


test("lifecycle and broker boundaries use descriptor snapshots instead of Proxy get traps", async () => {
  let lifecycleGets = 0;
  const lifecycle = new Proxy(startEvent(), {
    get(target, key, receiver) {
      lifecycleGets++;
      if (key === "protocol") return "spoofed.protocol";
      return Reflect.get(target, key, receiver);
    }
  });
  const session = createHostSession({
    transport: async request => {
      const response = hostResponse(request, {
        schemaVersion: 1,
        checkedAt: "2026-12-26T12:00:00Z",
        overallStatus: "ok",
        subsystems: [{ id: "browser", status: "ok" }]
      });
      return new Proxy(response, {
        get(target, key, receiver) {
          if (key === "result") return { schemaVersion: 99 };
          return Reflect.get(target, key, receiver);
        }
      });
    }
  });
  session.handleEvent(lifecycle);
  assert.equal(session.state, "active");
  assert.equal(lifecycleGets, 0);
  const result = await session.request("health.summary.read", {});
  assert.equal(result.schemaVersion, 1);
  assert.equal(result.overallStatus, "ok");
  assert.equal(Object.isFrozen(result), true);
});

test("storage JSON validation rejects arrays with modified prototypes", async () => {
  const value = [1, 2];
  Object.setPrototypeOf(value, { custom: true });
  const session = createHostSession({ transport: async request => hostResponse(request, { stored: true }) });
  session.handleEvent(startEvent(["storage.private"]));
  await assert.rejects(
    session.request("storage.put", { key: "custom-array", value }),
    /Invalid storage params or value exceeds v1 JSON limit/
  );
});


test("caller cancellation wins a late broker response even when transport ignores abort", async () => {
  let resolveTransport;
  const session = createHostSession({
    transport: () => new Promise(resolve => { resolveTransport = resolve; })
  });
  session.handleEvent(startEvent());
  const controller = new AbortController();
  const pending = session.request("health.summary.read", {}, { signal: controller.signal });
  await new Promise(resolve => setImmediate(resolve));
  controller.abort();
  await assert.rejects(pending, error => error.code === "REQUEST_TIMEOUT");
  resolveTransport(hostResponse({ id: "r-000001" }, {
    schemaVersion: 1,
    checkedAt: "2026-12-26T12:00:00Z",
    overallStatus: "ok",
    subsystems: [{ id: "browser", status: "ok" }]
  }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(session.state, "active");
});

test("broker request parameter snapshots are deeply immutable", async () => {
  const session = createHostSession({
    transport: async request => {
      assert.equal(Object.isFrozen(request.params), true);
      assert.equal(Object.isFrozen(request.params.value), true);
      assert.equal(Object.isFrozen(request.params.value.items), true);
      return hostResponse(request, { stored: true });
    }
  });
  session.handleEvent(startEvent(["storage.private"]));
  await session.request("storage.put", { key: "immutable", value: { items: [1, 2] } });
});


test("rejected lifecycle start does not partially mutate capability grants", () => {
  const session = createHostSession({ transport: async () => null });
  assert.throws(
    () => session.handleEvent(startEvent(["health.summary.read", "camera"])),
    /Invalid or duplicate grant/
  );
  assert.deepEqual(session.getGrantedCapabilities(), []);
  assert.equal(session.state, "awaiting_start");
  session.handleEvent(startEvent(["health.summary.read"]));
  assert.equal(session.state, "active");
  assert.deepEqual(session.getGrantedCapabilities(), [{ id: "health.summary.read", version: 1 }]);
});


test("platform diagnostics snapshot hostile capability, health and storage probe records", async () => {
  let getterCalls = 0;
  const hostileGrant = {};
  Object.defineProperty(hostileGrant, "id", { enumerable: true, get() { getterCalls++; return "health.summary.read"; } });
  Object.defineProperty(hostileGrant, "version", { enumerable: true, value: 1 });
  const hostileHealth = { schemaVersion: 1, checkedAt: "2026-12-26T12:00:00Z", overallStatus: "ok", subsystems: [{ id: "browser", status: "ok" }] };
  Object.defineProperty(hostileHealth, "overallStatus", { enumerable: true, configurable: true, get() { getterCalls++; return "ok"; } });
  const hostileStorage = { usageBytes: 1, quotaBytes: 10 };
  Object.defineProperty(hostileStorage, "usageBytes", { enumerable: true, configurable: true, get() { getterCalls++; return 1; } });

  const grantChecks = createPlatformChecks({ getGrantedCapabilities: async () => [hostileGrant] });
  const grantReport = await createDiagnosticsRunner({ checks: grantChecks }).run();
  assert.equal(grantReport.results.every(item => item.status === "warn"), true);

  const healthChecks = createPlatformChecks({
    getGrantedCapabilities: async () => [{ id: "health.summary.read", version: 1 }],
    getHealthSummary: async () => hostileHealth
  });
  const healthReport = await createDiagnosticsRunner({ checks: healthChecks }).run();
  assert.equal(healthReport.results.find(item => item.id === "host.health-summary").status, "warn");

  const storageChecks = createPlatformChecks({
    getGrantedCapabilities: async () => [{ id: "storage.private", version: 1 }],
    getStorageEstimate: async () => hostileStorage
  });
  const storageReport = await createDiagnosticsRunner({ checks: storageChecks }).run();
  assert.equal(storageReport.results.find(item => item.id === "storage.quota").status, "skip");
  assert.equal(getterCalls, 0);
});

test("platform diagnostics reject extra fields in health and storage probe records", async () => {
  const healthChecks = createPlatformChecks({
    getGrantedCapabilities: async () => [{ id: "health.summary.read", version: 1 }],
    getHealthSummary: async () => ({
      schemaVersion: 1,
      checkedAt: "2026-12-26T12:00:00Z",
      overallStatus: "ok",
      subsystems: [{ id: "browser", status: "ok" }],
      deviceSerial: "must-not-be-consumed"
    })
  });
  const healthReport = await createDiagnosticsRunner({ checks: healthChecks }).run();
  assert.equal(healthReport.results.find(item => item.id === "host.health-summary").status, "warn");

  const storageChecks = createPlatformChecks({
    getGrantedCapabilities: async () => [{ id: "storage.private", version: 1 }],
    getStorageEstimate: async () => ({ usageBytes: 1, quotaBytes: 10, privatePath: "/private" })
  });
  const storageReport = await createDiagnosticsRunner({ checks: storageChecks }).run();
  assert.equal(storageReport.results.find(item => item.id === "storage.quota").status, "skip");
});


test("broker isolates concurrent requests when one capability is revoked", async () => {
  const resolvers = new Map();
  const session = createHostSession({
    transport: request => new Promise(resolve => resolvers.set(request.method, () => resolve(hostResponse(
      request,
      request.method === "ui.panel.present"
        ? { panelId: "panel-1", presentation: "accepted" }
        : { schemaVersion: 1, checkedAt: "2026-12-26T15:00:00Z", overallStatus: "ok", subsystems: [{ id: "browser", status: "ok" }] }
    ))))
  });
  session.handleEvent(startEvent(["ui.panel.present", "health.summary.read"]));
  const panel = session.request("ui.panel.present", { title: "Ready", body: "Ready", severity: "info", actions: [] });
  const health = session.request("health.summary.read", {});
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(resolvers.size, 2);
  session.handleEvent({
    protocol: "syntax.plugin/1", type: "event", event: "lifecycle.permission_changed",
    params: { capabilityId: "health.summary.read", version: 1, granted: false }
  });
  await assert.rejects(health, error => error.code === "PERMISSION_DENIED");
  resolvers.get("ui.panel.present")();
  assert.deepEqual(await panel, { panelId: "panel-1", presentation: "accepted" });
  assert.deepEqual(session.getGrantedCapabilities(), [{ id: "ui.panel.present", version: 1 }]);
});

test("broker rejects incomplete caller abort signal interfaces before dispatch", async () => {
  let calls = 0;
  const session = createHostSession({ transport: async request => {
    calls++;
    return hostResponse(request, { panelId: "panel-1", presentation: "accepted" });
  } });
  session.handleEvent(startEvent(["ui.panel.present"]));
  await assert.rejects(
    session.request("ui.panel.present", { title: "Ready", body: "Ready", severity: "info", actions: [] }, {
      signal: { aborted: false, addEventListener() {} }
    }),
    error => error instanceof TypeError && /AbortSignal/.test(error.message)
  );
  assert.equal(calls, 0);
});

test("broker cleanup failure from a caller signal cannot mask a validated response", async () => {
  const session = createHostSession({ transport: async request => hostResponse(
    request, { panelId: "panel-1", presentation: "accepted" }
  ) });
  session.handleEvent(startEvent(["ui.panel.present"]));
  const signal = {
    aborted: false,
    addEventListener() {},
    removeEventListener() { throw new Error("synthetic cleanup failure"); }
  };
  const result = await session.request("ui.panel.present", {
    title: "Ready", body: "Ready", severity: "info", actions: []
  }, { signal });
  assert.deepEqual(result, { panelId: "panel-1", presentation: "accepted" });
});
