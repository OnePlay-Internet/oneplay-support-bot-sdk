"use strict";var OneplaySupportBot=(()=>{var de=Object.defineProperty;var Ve=Object.getOwnPropertyDescriptor;var Fe=Object.getOwnPropertyNames;var qe=Object.prototype.hasOwnProperty;var Ge=(r,e)=>{for(var o in e)de(r,o,{get:e[o],enumerable:!0})},Je=(r,e,o,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let t of Fe(e))!qe.call(r,t)&&t!==o&&de(r,t,{get:()=>e[t],enumerable:!(n=Ve(e,t))||n.enumerable});return r};var Ye=r=>Je(de({},"__esModule",{value:!0}),r);var ct={};Ge(ct,{ACTION_TYPES:()=>Y,API_BASE_URLS:()=>Q,DEFAULT_ENVIRONMENT:()=>pe,ELEMENT_TAG:()=>he,EVENT_NAMES:()=>A,SupportBotApiError:()=>M,SupportBotController:()=>L,VERSION:()=>at,WorkflowValidationError:()=>U,builtinActions:()=>$,builtinValidators:()=>j,createSupportBot:()=>I,createWorkflowEngine:()=>ee,defaultLabels:()=>K,defaultWorkflow:()=>fe,defineSupportBotElement:()=>be,defineWorkflow:()=>Ce,findWorkflowIssues:()=>ue,formatTemplate:()=>Z,getInstance:()=>pt,init:()=>He,registerJQueryPlugin:()=>ge,validateWorkflow:()=>z});var A=["ready","open","close","message","node","select","input","action","ticket","error","back","restart","state"];var Y={SHOW_ANSWER:"show_answer",CREATE_TICKET:"create_ticket"},$={[Y.SHOW_ANSWER]:(r,e)=>({text:e.format(typeof r.answer=="string"?r.answer:e.labels.defaultAnswer)}),[Y.CREATE_TICKET]:async(r,e)=>{let{type:o,...n}=r,t=await e.createTicket(n);return{text:e.format(e.labels.ticketCreated,{ticketId:t.ticketId}),data:{ticketId:t.ticketId}}}};var Q=Object.freeze({staging:"https://rendermix.qa.oneream.com/support-bot-api",prod:"https://rendermix.oneplay.in/support-bot-api"}),pe="prod";function ce(r){var o;let e=(o=r==null?void 0:r.environment)!=null?o:pe;if(!Object.prototype.hasOwnProperty.call(Q,e))throw new Error(`Unknown api.environment '${String(e)}'. Use "staging" or "prod".`);return Q[e]}var M=class extends Error{constructor(e,o,n){super(e),this.name="SupportBotApiError",this.status=o,this.code=n}};async function Qe(r,e){let o,n=e;try{let t=await r.json();typeof(t==null?void 0:t.error)=="string"&&(o=t.error),typeof(t==null?void 0:t.message)=="string"&&(n=`${e} ${t.message}`)}catch{}return new M(n,r.status,o)}function Ae(r){var o;let e=(o=r==null?void 0:r.fetch)!=null?o:globalThis.fetch;if(!e)throw new Error("No fetch implementation available. Pass `api.fetch`.");return e.bind(globalThis)}function Xe(r,e){return`${r.replace(/\/+$/,"")}/${e.replace(/^\/+/,"")}`}async function Te(r,e){var t,a;if(r!=null&&r.createTicket)return r.createTicket(e);let o=typeof(r==null?void 0:r.headers)=="function"?await r.headers():r==null?void 0:r.headers,n=await Ae(r)(Xe(ce(r),(t=r==null?void 0:r.ticketPath)!=null?t:"/api/support/tickets"),{method:"POST",headers:{"Content-Type":"application/json",...r!=null&&r.key?{"X-Api-Key":r.key}:{},...o},credentials:(a=r==null?void 0:r.credentials)!=null?a:"include",body:JSON.stringify(e)});if(!n.ok)throw await Qe(n,`Unable to create ticket (HTTP ${n.status}).`);return await n.json()}async function Pe(r,e){let o=await Ae(r)(e,{headers:{Accept:"application/json"}});if(!o.ok)throw new M(`Unable to load workflow (HTTP ${o.status}).`,o.status);return await o.json()}var X=class{constructor(){this.handlers=new Map}on(e,o){let n=this.handlers.get(e);return n||this.handlers.set(e,n=new Set),n.add(o),()=>{n.delete(o)}}emit(e,o){let n=this.handlers.get(e);if(n)for(let t of[...n])try{t(o)}catch(a){console.error(`[support-bot] '${e}' handler threw:`,a)}}clear(){this.handlers.clear()}};var K={title:"Support",subtitle:"",send:"Send",back:"Back",restart:"Restart",retry:"Try again",open:"Open support chat",close:"Close support chat",inputPlaceholder:"Type here...",skipped:"Skipped",typing:"Working on it\u2026",ticketCreated:"Your ticket has been created. Ticket ID: {{ticketId}}",defaultAnswer:"Our support team will help you shortly.",actionError:"Something went wrong. Please try again.",workflowLoadError:"Support is unavailable right now. Please try again.",required:"This field is required.",invalidEmail:"Please enter a valid email address.",invalidPhone:"Please enter a valid phone number.",invalidOrderId:"Order ID must be at least 3 characters.",invalidPattern:"Please enter a valid value."};function Ze(r){try{return r==="local"?globalThis.localStorage:globalThis.sessionStorage}catch{return null}}function Oe(r,e){let o=r?Ze(r):null;return o?{load(){var n;try{let t=JSON.parse((n=o.getItem(e))!=null?n:"null");return(t==null?void 0:t.v)!==1||!Array.isArray(t.messages)||!t.engine?null:t}catch{return null}},save(n){try{o.setItem(e,JSON.stringify({v:1,...n}))}catch{}},clear(){try{o.removeItem(e)}catch{}}}:{load:()=>null,save:()=>{},clear:()=>{}}}function et(r,e){let o=r;for(let n of e.split(".")){if(typeof o!="object"||o===null)return;o=o[n]}return o}function Z(r,e){return r.replace(/\{\{\s*([\w$.-]+)\s*\}\}/g,(o,n)=>{let t=et(e,n);return t==null?"":String(t)})}var j={email:(r,{labels:e})=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r)?null:e.invalidEmail,phone:(r,{labels:e})=>/^\+?[\d\s\-()]{7,15}$/.test(r)?null:e.invalidPhone,orderId:(r,{labels:e})=>r.trim().length>=3?null:e.invalidOrderId};var Be={id:"oneplay-support",startNode:"topLevel",nodes:{topLevel:{message:"Hi! What issue do you need help with today?",options:[{id:"store_issue",label:"Store issue",next:"storeIssueMenu"},{id:"order_issue",label:"Order issue",next:"orderIssueMenu"},{id:"payment_issue",label:"Payment issue",next:"paymentIssueMenu"},{id:"delivery_issue",label:"Delivery issue",next:"deliveryIssueMenu"},{id:"account_issue",label:"Account issue",next:"accountIssueMenu"}]},storeIssueMenu:{message:"Select the type of store issue:",options:[{id:"missing_items",label:"Items missing from the order",next:"storeMissing_orderId"},{id:"wrong_items",label:"Wrong items were delivered",next:"storeWrong_orderId"}]},storeMissing_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"storeMissing_email"}},storeMissing_email:{message:"Please enter your email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"storeMissing_details"}},storeMissing_details:{message:"Which items are missing? Please describe briefly:",input:{field:"issueDetails",type:"textarea",placeholder:"e.g., 2x Burger, 1x Fries were missing",next:"storeMissingItems"}},storeMissingItems:{message:"Got it. We are creating a ticket for the missing items now.",action:{type:"create_ticket",template:"missing_items",department:"Store Support",priority:"High"}},storeWrong_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"storeWrong_email"}},storeWrong_email:{message:"Please enter your email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"storeWrong_details"}},storeWrong_details:{message:"What wrong items did you receive? Please describe briefly:",input:{field:"issueDetails",type:"textarea",placeholder:"e.g., Received Veg Burger instead of Chicken Burger",next:"storeWrongItems"}},storeWrongItems:{message:"Got it. We are creating a ticket for the wrong items now.",action:{type:"create_ticket",template:"wrong_items",department:"Store Support",priority:"High"}},orderIssueMenu:{message:"Select the order issue:",options:[{id:"order_not_received",label:"Order was not received",next:"orderNotReceived_orderId"},{id:"order_cancelled",label:"Order was cancelled unexpectedly",next:"orderCancelled_orderId"}]},orderNotReceived_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"orderNotReceived_email"}},orderNotReceived_email:{message:"Please enter your email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"orderNotReceived_phone"}},orderNotReceived_phone:{message:"Please enter your phone number (optional, press Send to skip):",input:{field:"phone",type:"tel",placeholder:"e.g., +91 98765 43210",validation:"phone",optional:!0,next:"orderNotReceived"}},orderNotReceived:{message:"Thank you. A ticket is being created for your order.",action:{type:"create_ticket",template:"order_not_received",department:"Order Support",priority:"High"}},orderCancelled_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"orderCancelled_email"}},orderCancelled_email:{message:"Please enter your email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"orderCancelled"}},orderCancelled:{message:"We are raising a ticket for the unexpected cancellation.",action:{type:"create_ticket",template:"order_cancelled",department:"Order Support",priority:"High"}},paymentIssueMenu:{message:"Select the payment issue:",options:[{id:"refund_delay",label:"Refund delay",next:"paymentRefund_orderId"},{id:"double_charged",label:"Charged twice / extra amount",next:"paymentDouble_orderId"}]},paymentRefund_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"paymentRefund_email"}},paymentRefund_email:{message:"Please enter your email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"paymentRefundDelay"}},paymentRefundDelay:{message:"Refunds are usually completed within 3 to 5 business days.",action:{type:"show_answer",answer:"If it has been more than 5 business days, please raise a payment ticket from this menu."}},paymentDouble_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"paymentDouble_email"}},paymentDouble_email:{message:"Please enter your email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"paymentDouble_details"}},paymentDouble_details:{message:"Please describe the payment issue (amount, date, etc.):",input:{field:"issueDetails",type:"textarea",placeholder:"e.g., Charged \u20B9500 twice on 10th April",next:"paymentDoubleCharged"}},paymentDoubleCharged:{message:"We are raising a payment support ticket for you.",action:{type:"create_ticket",template:"double_charged",department:"Payment Support",priority:"High"}},deliveryIssueMenu:{message:"Select the delivery issue:",options:[{id:"late_delivery",label:"Delivery is late",next:"deliveryLate_orderId"},{id:"wrong_address",label:"Delivered to wrong address",next:"deliveryWrongAddr_orderId"}]},deliveryLate_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"deliveryLate"}},deliveryLate:{message:"The delay has been noted.",action:{type:"show_answer",answer:"Please wait another 10 minutes. If it is still late, you can raise a support ticket from here."}},deliveryWrongAddr_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"deliveryWrongAddr_email"}},deliveryWrongAddr_email:{message:"Please enter your email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"deliveryWrongAddr_details"}},deliveryWrongAddr_details:{message:"Please describe the address issue:",input:{field:"issueDetails",type:"textarea",placeholder:"e.g., Delivered to flat 302 instead of flat 202",next:"deliveryWrongAddress"}},deliveryWrongAddress:{message:"We are raising a ticket for the wrong delivery address.",action:{type:"create_ticket",template:"wrong_address_delivery",department:"Delivery Support",priority:"High"}},accountIssueMenu:{message:"Select the account issue:",options:[{id:"login_issue",label:"Unable to log in",next:"accountLogin_email"},{id:"update_info",label:"Update account info",next:"accountUpdate_email"}]},accountLogin_email:{message:"Please enter your registered email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"accountLogin_details"}},accountLogin_details:{message:"What error or issue are you seeing when trying to log in?",input:{field:"issueDetails",type:"textarea",placeholder:"e.g., Getting 'invalid password' error after reset",next:"accountLoginIssue"}},accountLoginIssue:{message:"A ticket will be created for the login issue.",action:{type:"create_ticket",template:"account_login_issue",department:"Account Support",priority:"Medium"}},accountUpdate_email:{message:"Please enter your registered email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"accountUpdate_details"}},accountUpdate_details:{message:"What would you like to update? (name, phone, address, etc.)",input:{field:"issueDetails",type:"textarea",placeholder:"e.g., Need to update my phone number to +91 99999 00000",next:"accountUpdateIssue"}},accountUpdateIssue:{message:"We are raising a ticket to update your account information.",action:{type:"create_ticket",template:"account_update_info",department:"Account Support",priority:"Low"}}}};function ee(r){let e=r.startNode,o=[],n={},t=()=>r.nodes[e],a=()=>o.push({nodeId:e,data:{...n}});function l(){return{nodeId:e,node:t(),canGoBack:o.length>0,collectedData:{...n}}}return{snapshot:l,chooseOption(s){var p;let d=(p=t().options)==null?void 0:p.find(u=>u.id===s);if(!d)throw new Error(`Invalid option '${s}' for node '${e}'.`);return a(),d.set&&Object.assign(n,d.set),e=d.next,d},submitInput(s){let d=t().input;if(!d)throw new Error(`Node '${e}' does not accept input.`);a(),n[d.field]=s,e=d.next},goTo(s){if(!r.nodes[s])throw new Error(`Unknown node '${s}'.`);e=s},goBack(){let s=o.pop();return s?(e=s.nodeId,n=s.data,!0):!1},restart(){e=r.startNode,o=[],n={}},setData(s){Object.assign(n,s)},serialize(){return{nodeId:e,history:o.map(s=>({nodeId:s.nodeId,data:{...s.data}})),collectedData:{...n}}},restore(s){var p;if(!s||typeof s.nodeId!="string"||!r.nodes[s.nodeId])return!1;let d=Array.isArray(s.history)?s.history:[];return d.some(u=>!u||!r.nodes[u.nodeId])?!1:(e=s.nodeId,o=d.map(u=>{var f;return{nodeId:u.nodeId,data:{...(f=u.data)!=null?f:{}}}}),n={...(p=s.collectedData)!=null?p:{}},!0)}}}var U=class extends Error{constructor(e){super(`Invalid support bot workflow:
- ${e.join(`
- `)}`),this.name="WorkflowValidationError",this.issues=e}};function _(r){return typeof r=="object"&&r!==null&&!Array.isArray(r)}function ue(r,e={}){let o=[];if(!_(r))return["Workflow must be an object."];let{startNode:n,nodes:t}=r;if(!_(t))return["Workflow must contain a `nodes` object."];typeof n!="string"||!n?o.push("Workflow must contain a `startNode`."):_(t[n])||o.push(`startNode '${n}' does not exist in nodes.`);let a=(l,s)=>{typeof s!="string"||!s?o.push(`${l} is missing \`next\`.`):_(t[s])||o.push(`${l} points to unknown node '${s}'.`)};for(let[l,s]of Object.entries(t)){let d=`Node '${l}'`;if(!_(s)){o.push(`${d} must be an object.`);continue}if(typeof s.message!="string"&&o.push(`${d} is missing a \`message\`.`),s.options!==void 0&&s.input!==void 0&&o.push(`${d} cannot have both \`options\` and \`input\`.`),s.options!==void 0)if(!Array.isArray(s.options)||s.options.length===0)o.push(`${d} \`options\` must be a non-empty array.`);else{let p=new Set;s.options.forEach((u,f)=>{if(!_(u)||typeof u.id!="string"||!u.id){o.push(`${d} option #${f+1} is missing an \`id\`.`);return}let b=`${d} option '${u.id}'`;p.has(u.id)&&o.push(`${b} is defined more than once.`),p.add(u.id),(typeof u.label!="string"||!u.label)&&o.push(`${b} is missing a \`label\`.`),u.set!==void 0&&!_(u.set)&&o.push(`${b} \`set\` must be an object.`),a(b,u.next)})}if(s.input!==void 0){let p=s.input;if(!_(p))o.push(`${d} \`input\` must be an object.`);else{(typeof p.field!="string"||!p.field)&&o.push(`${d} input is missing a \`field\`.`),a(`${d} input`,p.next);let u=p.validation===void 0?[]:[].concat(p.validation);for(let f of u)typeof f!="string"?o.push(`${d} input \`validation\` must be a string or array of strings.`):e.validators&&!e.validators.includes(f)&&o.push(`${d} uses unknown validator '${f}'. Register it in the \`validators\` option.`);if(p.pattern!==void 0)try{new RegExp(String(p.pattern))}catch{o.push(`${d} input \`pattern\` is not a valid regular expression.`)}}}if(s.action!==void 0){let p=s.action;!_(p)||typeof p.type!="string"||!p.type?o.push(`${d} action is missing a \`type\`.`):e.actions&&!e.actions.includes(p.type)&&o.push(`${d} uses unknown action '${p.type}'. Register it in the \`actions\` option.`)}s.next!==void 0&&(s.action===void 0&&o.push(`${d} has \`next\` but no \`action\`; use options or input to move on.`),a(d,s.next))}return o}function z(r,e){let o=ue(r,e);if(o.length>0)throw new U(o)}function Ce(r){return z(r),r}var fe=Be,ot=25,rt={load:()=>null,save:()=>{},clear:()=>{}},L=class{constructor(e={}){this.emitter=new X;this.workflow=null;this.engine=null;this.store=rt;this.messages=[];this.status="loading";this.retryFn=null;this.epoch=0;this.sequence=0;this.validating=!1;var n,t,a;(n=e.api)!=null&&n.createTicket||ce(e.api),this.options=e,this.labels={...K,...e.labels},this.profile={...e.profile},this.metadata={...e.metadata};for(let l of A){let s=(t=e.on)==null?void 0:t[l];s&&this.emitter.on(l,s)}this.state=this.computeState();let o=(a=e.workflow)!=null?a:fe;if(typeof o=="string")this.ready=this.loadRemote(o);else{this.install(o);let l=this.epoch;this.ready=Promise.resolve().then(()=>this.begin(l))}}getState(){return this.state}getLabels(){return this.labels}getWorkflow(){return this.workflow}on(e,o){return this.emitter.on(e,o)}emit(e,o){this.emitter.emit(e,o)}subscribe(e){return this.emitter.on("state",e)}async selectOption(e){var s;let o=this.engine;if(!o||this.status!=="ready")return;let{nodeId:n,node:t}=o.snapshot(),a=(s=t.options)==null?void 0:s.find(d=>d.id===e);if(!a)throw new Error(`Invalid option '${e}' for node '${n}'.`);let l=this.epoch;this.pushMessage("user",a.label,"text",n),o.chooseOption(e),this.emitter.emit("select",{nodeId:n,option:a}),await this.enterCurrent(l,0)}async submitInput(e){let o=this.engine;if(!o||this.status!=="ready"||this.validating)return{ok:!1,error:null};let{nodeId:n,node:t}=o.snapshot(),a=t.input;if(!a)throw new Error(`Node '${n}' does not accept input.`);let l=String(e!=null?e:"").trim();if(!l&&!a.optional)return{ok:!1,error:this.labels.required};let s=this.epoch;if(l){this.validating=!0;let d;try{d=await this.validate(a,l,n)}catch(p){this.emitter.emit("error",{error:p,nodeId:n}),d=this.labels.actionError}finally{this.validating=!1}if(s!==this.epoch)return{ok:!1,error:null};if(d)return{ok:!1,error:d}}return this.pushMessage("user",l||this.labels.skipped,"text",n),o.submitInput(l),this.emitter.emit("input",{nodeId:n,field:a.field,value:l}),await this.enterCurrent(s,0),{ok:!0}}getInputDefault(){var t,a;let e=(t=this.engine)==null?void 0:t.snapshot(),o=e==null?void 0:e.node.input;if(!e||!o||o.prefill===!1)return"";let n=(a=e.collectedData[o.field])!=null?a:this.profile[o.field];return n==null?"":String(n)}back(){let e=this.engine;if(!e||this.status!=="ready"&&this.status!=="error"||!e.goBack())return;this.retryFn=null;let{nodeId:o,node:n}=e.snapshot();this.pushMessage("bot",this.format(n.message),"text",o),this.emitter.emit("back",{nodeId:o}),this.setStatus("ready")}restart(){if(!this.engine){this.retry();return}let e=++this.epoch;this.engine.restart(),this.messages=[],this.retryFn=null,this.store.clear(),this.emitter.emit("restart",void 0),this.enterCurrent(e,0)}async retry(){let e=this.retryFn;this.status!=="error"||!e||(this.retryFn=null,await e())}setProfile(e){this.profile={...e},this.publish()}setMetadata(e){this.metadata={...e}}setLabels(e){this.labels={...K,...e},this.publish()}destroy(){this.epoch++,this.emitter.clear()}install(e){var o,n,t,a,l;z(e,{actions:[...Object.keys($),...Object.keys((o=this.options.actions)!=null?o:{})],validators:[...Object.keys(j),...Object.keys((n=this.options.validators)!=null?n:{})]}),this.workflow=e,this.engine=ee(e),this.store=Oe((t=this.options.persist)!=null?t:"session",(l=this.options.storageKey)!=null?l:`oneplay-support-bot:${(a=e.id)!=null?a:"default"}`)}async loadRemote(e){let o=++this.epoch;this.retryFn=null,this.messages=[],this.setStatus("loading");try{let n=await Pe(this.options.api,e);if(o!==this.epoch)return;this.install(n)}catch(n){if(o!==this.epoch)return;console.error("[support-bot] Unable to load workflow:",n),this.retryFn=()=>this.loadRemote(e),this.pushMessage("bot",this.labels.workflowLoadError,"error"),this.setStatus("error"),this.emitter.emit("error",{error:n,nodeId:null});return}await this.begin(o)}async begin(e){let o=this.engine,n=this.workflow;if(e!==this.epoch||!o||!n)return;let t=this.store.load();if(t&&o.restore(t.engine)){this.messages=t.messages,t.failed&&o.snapshot().node.action?(this.retryFn=()=>this.runAction(this.epoch,0),this.setStatus("error")):this.setStatus("ready"),this.emitter.emit("ready",{workflow:n});return}let a=this.enterCurrent(e,0);this.emitter.emit("ready",{workflow:n}),await a}async enterCurrent(e,o){let{nodeId:n,node:t}=this.engine.snapshot();if(this.pushMessage("bot",this.format(t.message),"text",n),this.emitter.emit("node",{nodeId:n,node:t}),!t.action){this.setStatus("ready");return}await this.runAction(e,o)}async runAction(e,o){var p,u,f;let n=this.engine,t=this.workflow,{nodeId:a,node:l}=n.snapshot(),s=l.action;this.retryFn=null,this.setStatus("busy");let d;try{let b=(u=(p=this.options.actions)==null?void 0:p[s.type])!=null?u:$[s.type];if(!b)throw new Error(`No handler registered for action '${s.type}'.`);let x=await b(s,this.actionContext(a,l,e));if(e!==this.epoch)return;let k=typeof x=="string"?{text:x}:x!=null?x:{};if(d=(f=k.next)!=null?f:l.next,d!==void 0&&!t.nodes[d])throw new Error(`Action '${s.type}' pointed to unknown node '${d}'.`);if(d!==void 0&&o>=ot)throw new Error("Workflow keeps auto-advancing; check for a loop of `next` nodes.");k.data&&n.setData(k.data),k.text&&this.pushMessage("bot",k.text,"text",a),this.emitter.emit("action",{nodeId:a,action:s,result:k})}catch(b){if(e!==this.epoch)return;this.retryFn=()=>this.runAction(this.epoch,0),this.pushMessage("bot",this.labels.actionError,"error",a),this.setStatus("error"),this.emitter.emit("error",{error:b,nodeId:a,action:s});return}if(d===void 0){this.setStatus("ready");return}n.goTo(d),await this.enterCurrent(e,o+1)}actionContext(e,o,n){let t=this.workflow,a=this.engine.snapshot().collectedData;return{nodeId:e,node:o,workflow:t,collectedData:a,profile:this.profile,metadata:this.metadata,labels:this.labels,createTicket:async(l={})=>{let s={workflowContext:{workflowId:t.id,nodeId:e},collectedData:a,...Object.keys(this.profile).length>0?{profile:this.profile}:{},...Object.keys(this.metadata).length>0?{metadata:this.metadata}:{},...l},d=await Te(this.options.api,s);return this.emitter.emit("ticket",{ticketId:d==null?void 0:d.ticketId,payload:s,response:d}),d},say:l=>{n===this.epoch&&this.pushMessage("bot",l,"text",e)},format:(l,s)=>this.format(l,s)}}async validate(e,o,n){var l,s,d;let t={field:e.field,nodeId:n,collectedData:this.engine.snapshot().collectedData,profile:this.profile,labels:this.labels},a=e.validation===void 0?[]:[].concat(e.validation);for(let p of a){let u=(s=(l=this.options.validators)==null?void 0:l[p])!=null?s:j[p];if(!u)throw new Error(`No validator registered for '${p}'.`);let f=await u(o,t);if(f)return f}return e.pattern&&!new RegExp(e.pattern).test(o)?(d=e.patternMessage)!=null?d:this.labels.invalidPattern:null}format(e,o){var n;return Z(e,{...(n=this.engine)==null?void 0:n.snapshot().collectedData,profile:this.profile,metadata:this.metadata,...o})}pushMessage(e,o,n,t){let a={id:`m${Date.now().toString(36)}-${++this.sequence}`,sender:e,text:o,kind:n,nodeId:t};this.messages=[...this.messages,a],this.emitter.emit("message",a),this.publish()}setStatus(e){this.status=e,this.engine&&(e==="ready"||e==="error")&&this.store.save({engine:this.engine.serialize(),messages:this.messages,failed:e==="error"}),this.publish()}publish(){this.state=this.computeState(),this.emitter.emit("state",this.state)}computeState(){var n,t,a,l;let e=(n=this.engine)==null?void 0:n.snapshot(),o=this.status==="ready"||this.status==="error";return{status:this.status,nodeId:(t=e==null?void 0:e.nodeId)!=null?t:null,node:(a=e==null?void 0:e.node)!=null?a:null,messages:this.messages,collectedData:(l=e==null?void 0:e.collectedData)!=null?l:{},canGoBack:o&&!!(e!=null&&e.canGoBack),canRetry:this.status==="error"&&this.retryFn!==null}}};var We=`
  --d-primary: #6b9bff;
  --d-primary-contrast: #0b1220;
  --d-background: #151a26;
  --d-surface: #0f131c;
  --d-text: #e8edf7;
  --d-muted-text: #98a4bb;
  --d-border: #2a3347;
  --d-bot-bubble: #232c40;
  --d-error: #ff8080;
  --d-shadow: 0 18px 48px rgba(0, 0, 0, 0.55);
`,me=`
:host { display: block; }

.osb-root {
  --d-primary: #4a7cdf;
  --d-primary-contrast: #ffffff;
  --d-background: #ffffff;
  --d-surface: #f8faff;
  --d-text: #17223b;
  --d-muted-text: #60708b;
  --d-border: #dbe3f0;
  --d-bot-bubble: #eaf1ff;
  --d-error: #d03e3e;
  --d-shadow: 0 18px 48px rgba(23, 34, 59, 0.22);
}
.osb-root[data-scheme="dark"] {${We}}
@media (prefers-color-scheme: dark) {
  .osb-root[data-scheme="auto"] {${We}}
}

.osb-root {
  --_primary: var(--osb-primary, var(--d-primary));
  --_primary-contrast: var(--osb-primary-contrast, var(--d-primary-contrast));
  --_background: var(--osb-background, var(--d-background));
  --_surface: var(--osb-surface, var(--d-surface));
  --_text: var(--osb-text, var(--d-text));
  --_muted-text: var(--osb-muted-text, var(--d-muted-text));
  --_border: var(--osb-border, var(--d-border));
  --_bot-bubble: var(--osb-bot-bubble, var(--d-bot-bubble));
  --_bot-bubble-text: var(--osb-bot-bubble-text, var(--_text));
  --_user-bubble: var(--osb-user-bubble, var(--_primary));
  --_user-bubble-text: var(--osb-user-bubble-text, var(--_primary-contrast));
  --_header-background: var(--osb-header-background, var(--_primary));
  --_header-text: var(--osb-header-text, var(--_primary-contrast));
  --_error: var(--osb-error, var(--d-error));
  --_radius: var(--osb-radius, 16px);
  --_bubble-radius: var(--osb-bubble-radius, 14px);
  --_shadow: var(--osb-shadow, var(--d-shadow));
  --_z-index: var(--osb-z-index, 2147483000);
  --_offset: var(--osb-offset, 20px);
  --_launcher-size: var(--osb-launcher-size, 56px);

  font-family: var(--osb-font-family, Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: var(--osb-font-size, 15px);
  line-height: 1.45;
  color: var(--_text);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
.osb-root, .osb-root *, .osb-root *::before, .osb-root *::after { box-sizing: border-box; }
.osb-root [hidden] { display: none !important; }
.osb-root button, .osb-root input, .osb-root textarea { font: inherit; margin: 0; }
.osb-root button { cursor: pointer; }
.osb-root button:disabled { opacity: 0.5; cursor: not-allowed; }
.osb-root :focus-visible { outline: 2px solid var(--_primary); outline-offset: 2px; }

/* ---------- panel ---------- */
.osb-panel {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--_background);
  border: 1px solid var(--_border);
  border-radius: var(--_radius);
}
.osb-root[data-mode="inline"] .osb-panel {
  width: 100%;
  max-width: var(--osb-width, 100%);
  height: var(--osb-height, 560px);
}
.osb-root[data-mode="floating"] .osb-panel {
  position: fixed;
  z-index: var(--_z-index);
  right: var(--_offset);
  bottom: calc(var(--_offset) + var(--_launcher-size) + 12px);
  width: min(var(--osb-width, 380px), calc(100vw - 2 * var(--_offset)));
  height: min(var(--osb-height, 600px), calc(100vh - 2 * var(--_offset) - var(--_launcher-size) - 12px));
  box-shadow: var(--_shadow);
  transform-origin: bottom right;
  transition: opacity 0.18s ease, transform 0.18s ease, visibility 0.18s;
}
.osb-root[data-mode="floating"][data-launcher="false"] .osb-panel {
  bottom: var(--_offset);
  height: min(var(--osb-height, 600px), calc(100vh - 2 * var(--_offset)));
}
.osb-root[data-mode="floating"][data-position="bottom-left"] .osb-panel {
  right: auto;
  left: var(--_offset);
  transform-origin: bottom left;
}
.osb-root[data-mode="floating"]:not([data-open]) .osb-panel {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translateY(12px) scale(0.97);
}

/* ---------- launcher ---------- */
.osb-launcher {
  position: fixed;
  z-index: var(--_z-index);
  right: var(--_offset);
  bottom: var(--_offset);
  width: var(--_launcher-size);
  height: var(--_launcher-size);
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: var(--_primary);
  color: var(--_primary-contrast);
  box-shadow: var(--_shadow);
  transition: transform 0.15s ease;
}
.osb-launcher:hover { transform: scale(1.06); }
.osb-launcher svg { width: 45%; height: 45%; }
.osb-root[data-position="bottom-left"] .osb-launcher { right: auto; left: var(--_offset); }
.osb-launcher .osb-icon-close, .osb-root[data-open] .osb-launcher .osb-icon-chat { display: none; }
.osb-root[data-open] .osb-launcher .osb-icon-close { display: block; }

/* ---------- header ---------- */
.osb-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  background: var(--_header-background);
  color: var(--_header-text);
}
.osb-heading { flex: 1; min-width: 0; }
.osb-title { margin: 0; font-size: 1.05em; font-weight: 600; }
.osb-subtitle { margin: 2px 0 0; font-size: 0.85em; opacity: 0.85; }
.osb-close {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
}
.osb-close:hover { background: rgba(127, 127, 127, 0.25); }
.osb-close svg { width: 16px; height: 16px; }

/* ---------- messages ---------- */
.osb-messages {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: var(--_surface);
}
.osb-message {
  max-width: 85%;
  padding: 10px 14px;
  border-radius: var(--_bubble-radius);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.osb-message[data-enter], .osb-message[data-typing] { animation: osb-pop 0.18s ease-out; }
.osb-message[data-sender="bot"] {
  align-self: flex-start;
  border-bottom-left-radius: 4px;
  background: var(--_bot-bubble);
  color: var(--_bot-bubble-text);
}
.osb-message[data-sender="user"] {
  align-self: flex-end;
  border-bottom-right-radius: 4px;
  background: var(--_user-bubble);
  color: var(--_user-bubble-text);
}
.osb-message[data-kind="error"] {
  background: color-mix(in srgb, var(--_error) 12%, var(--_background));
  color: var(--_error);
}
.osb-typing { display: inline-flex; gap: 4px; align-items: center; min-height: 1.45em; }
.osb-typing span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.35;
  animation: osb-blink 1.2s infinite ease-in-out;
}
.osb-typing span:nth-child(2) { animation-delay: 0.2s; }
.osb-typing span:nth-child(3) { animation-delay: 0.4s; }
@keyframes osb-blink { 0%, 80%, 100% { opacity: 0.25; } 40% { opacity: 0.9; } }
@keyframes osb-pop { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }

/* ---------- footer ---------- */
.osb-footer {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 16px;
  border-top: 1px solid var(--_border);
  background: var(--_background);
}
.osb-options { display: flex; flex-wrap: wrap; gap: 8px; max-height: 180px; overflow-y: auto; }
.osb-option {
  padding: 8px 14px;
  border: 1px solid color-mix(in srgb, var(--_primary) 45%, var(--_border));
  border-radius: 999px;
  background: var(--_background);
  color: var(--_text);
  text-align: left;
  transition: background 0.15s, border-color 0.15s;
}
.osb-option:hover:not(:disabled) {
  border-color: var(--_primary);
  background: color-mix(in srgb, var(--_primary) 12%, var(--_background));
}
.osb-form { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px; margin: 0; }
.osb-input {
  flex: 1 1 0%;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid var(--_border);
  border-radius: 10px;
  background: var(--_background);
  color: var(--_text);
  resize: none;
  transition: border-color 0.15s;
}
.osb-input::placeholder { color: var(--_muted-text); opacity: 0.8; }
.osb-input:focus, .osb-input:focus-visible { outline: none; border-color: var(--_primary); }
.osb-input[aria-invalid="true"] { border-color: var(--_error); }
.osb-send {
  padding: 10px 18px;
  border: 0;
  border-radius: 10px;
  background: var(--_primary);
  color: var(--_primary-contrast);
  white-space: nowrap;
  transition: filter 0.15s;
}
.osb-send:hover:not(:disabled) { filter: brightness(0.92); }
.osb-error { width: 100%; margin: 0; font-size: 0.85em; color: var(--_error); }
.osb-controls { display: flex; justify-content: space-between; gap: 8px; }
.osb-control {
  padding: 4px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--_muted-text);
  font-size: 0.85em;
}
.osb-control:hover:not(:disabled) { background: var(--_surface); color: var(--_text); }

@media (max-width: 480px) {
  .osb-root[data-mode="floating"] .osb-panel,
  .osb-root[data-mode="floating"][data-launcher="false"] .osb-panel {
    inset: 0;
    width: 100%;
    height: 100%;
    border: 0;
    border-radius: 0;
  }
  .osb-root[data-mode="floating"][data-open]:not([data-header="false"]) .osb-launcher { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .osb-root *, .osb-root *::before { animation: none !important; transition: none !important; }
}
`;var nt='<svg class="osb-icon-chat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 8.7 8.7 0 0 1-3.8-.9L3 20.5l1.7-5A8.2 8.2 0 0 1 4 11.5 8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/></svg>',Me='<svg class="osb-icon-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',Le="data-oneplay-support-bot-styles";function g(r,e,o={}){let n=document.createElement(r);n.className=`osb-${e}`,n.setAttribute("part",e);for(let[t,a]of Object.entries(o))n.setAttribute(t,a);return n}function st(r){return r.startsWith("--")?r:`--osb-${r.replace(/[A-Z]/g,e=>`-${e.toLowerCase()}`)}`}function it(r){if(!r)return null;if(typeof r!="string")return r;let e=document.querySelector(r);if(!e)throw new Error(`Support bot container '${r}' was not found.`);return e}function I(r={}){var Se,_e,Ie,Re;if(typeof document=="undefined")throw new Error("createSupportBot() needs a browser. Call it on the client (e.g. inside useEffect / ngAfterViewInit).");let e=it(r.container),o=(Se=r.mode)!=null?Se:e?"inline":"floating",n=o==="floating",t=new L(r),a=e!=null?e:document.body.appendChild(document.createElement("div"));e||a.setAttribute("data-oneplay-support-bot","");let l=r.shadow!==!1&&typeof a.attachShadow=="function",s=l?(_e=a.shadowRoot)!=null?_e:a.attachShadow({mode:"open"}):a,d=[];if(l){s.replaceChildren();let i=document.createElement("style");i.textContent=me,s.appendChild(i)}else if(!document.head.querySelector(`style[${Le}]`)){let i=document.createElement("style");i.setAttribute(Le,""),i.textContent=me,document.head.appendChild(i)}if(r.customCss){let i=document.createElement("style");i.textContent=r.customCss,(l?s:document.head).appendChild(i),d.push(i)}let p=g("div","root",{"data-mode":o,"data-position":(Ie=r.position)!=null?Ie:"bottom-right","data-scheme":(Re=r.colorScheme)!=null?Re:"light"});d.push(p);let u=g("section","panel",n?{role:"dialog"}:{role:"region"}),f=g("header","header"),b=g("div","heading"),x=g("h2","title"),k=g("p","subtitle");b.append(x,k),f.append(b);let V=g("button","close",{type:"button"});V.innerHTML=Me,n&&f.append(V),r.showHeader===!1&&(f.hidden=!0,p.setAttribute("data-header","false"));let R=g("div","messages",{role:"log","aria-live":"polite"}),C=g("div","message",{"data-sender":"bot","data-typing":"",role:"status"});C.setAttribute("part","message message-bot typing");let re=document.createElement("span");re.className="osb-typing",re.append(document.createElement("span"),document.createElement("span"),document.createElement("span")),C.append(re);let ye=g("footer","footer"),T=g("div","options"),D=g("form","form",{novalidate:""}),F=g("p","error",{role:"alert"}),ve=`osb-error-${Math.random().toString(36).slice(2,8)}`;F.id=ve;let xe=g("div","controls"),q=g("button","control",{type:"button","data-action":"back"}),G=g("button","control",{type:"button","data-action":"restart"});xe.append(q,G),ye.append(T,D,xe),u.append(f,R,ye);let E=null;n&&r.launcher!==!1?(E=g("button","launcher",{type:"button","aria-haspopup":"dialog"}),E.innerHTML=nt+Me,p.append(u,E)):(n&&p.setAttribute("data-launcher","false"),p.append(u)),s.appendChild(p);let ne=[];function ke(i){for(let c of ne)p.style.removeProperty(c);ne=[];for(let[c,h]of Object.entries(i!=null?i:{})){if(h==null||h==="")continue;let m=st(c);p.style.setProperty(m,String(h)),ne.push(m)}}ke(r.theme);let P=[],se="",v=null,ie=!1,H=!1,S=n?!!r.open:!0,J=!1;function $e(i){var m;let c=g("div","message",{"data-sender":i.sender,"data-kind":i.kind});c.setAttribute("part",`message message-${i.sender}${i.kind==="error"?" message-error":""}`);let h=(m=r.renderMessage)==null?void 0:m.call(r,i);return h&&typeof h=="object"?c.append(h):c.textContent=typeof h=="string"?h:i.text,c}function Ke(i){let{messages:c}=i;P.length<=c.length&&P.every((y,w)=>y.id===c[w].id)||(R.replaceChildren(),P=[]);let m=i.status==="busy"||i.status==="loading",O=P.length!==c.length||m!==C.isConnected,B=P.length>0||c.length===1;for(let y=P.length;y<c.length;y++){let w=$e(c[y]);w.toggleAttribute("data-enter",B),R.appendChild(w)}P=c,m?R.appendChild(C):C.remove(),O&&(R.scrollTop=R.scrollHeight)}function ae(i){F.textContent=i!=null?i:"",F.hidden=!i,v&&(i?(v.setAttribute("aria-invalid","true"),v.setAttribute("aria-describedby",ve)):(v.removeAttribute("aria-invalid"),v.removeAttribute("aria-describedby")))}function je(i,c){var O,B;let h=(O=i.placeholder)!=null?O:c.inputPlaceholder,m;return i.type==="textarea"?(m=g("textarea","input",{rows:"3"}),m.addEventListener("keydown",y=>{let w=y;w.key!=="Enter"||w.shiftKey||w.isComposing||(w.preventDefault(),Ee())})):(m=g("input","input",{type:(B=i.type)!=null?B:"text"}),i.type==="email"&&m.setAttribute("autocomplete","email"),i.type==="tel"&&m.setAttribute("autocomplete","tel")),m.name=i.field,m.placeholder=h,m.setAttribute("aria-label",h),m.value=t.getInputDefault(),m.addEventListener("input",()=>ae(null)),m}function Ue(i,c){var O,B;let h=i.status==="error"?"error":i.status==="ready"?"ready":"pending",m=`${h}|${i.nodeId}`;if(m!==se){if(se=m,T.replaceChildren(),D.replaceChildren(),v=null,ae(null),h==="error"&&i.canRetry){let y=g("button","option",{type:"button","data-action":"retry"});y.textContent=c.retry,y.addEventListener("click",()=>{t.retry()}),T.append(y)}else if(h==="ready"&&((O=i.node)!=null&&O.options))for(let y of i.node.options){let w=g("button","option",{type:"button","data-option-id":y.id});w.textContent=y.label,w.addEventListener("click",()=>{t.selectOption(y.id)}),T.append(w)}else if(h==="ready"&&((B=i.node)!=null&&B.input)){v=je(i.node.input,c);let y=g("button","send",{type:"submit"});y.textContent=c.send,D.append(v,y,F)}T.hidden=T.childElementCount===0,D.hidden=v===null,H&&S&&we()}q.disabled=!i.canGoBack,G.disabled=i.status==="loading"}function we(){let i=v!=null?v:T.querySelector("button");i==null||i.focus({preventScroll:!0})}function le(){if(J)return;let i=t.getState(),c=t.getLabels();x.textContent=c.title,k.textContent=c.subtitle,k.hidden=!c.subtitle,u.setAttribute("aria-label",c.title),V.setAttribute("aria-label",c.close),C.setAttribute("aria-label",c.typing),q.textContent=c.back,G.textContent=c.restart,E&&(E.setAttribute("aria-label",S?c.close:c.open),E.setAttribute("aria-expanded",String(S))),p.toggleAttribute("data-open",S),p.setAttribute("data-status",i.status),Ke(i),Ue(i,c)}async function Ee(){let i=v;if(!i||ie)return;ie=!0;let c;try{c=await t.submitInput(i.value)}finally{ie=!1}i===v&&(c.ok?i.value="":c.error&&(ae(c.error),i.focus({preventScroll:!0})))}function W(i){if(!(!n||J||i===S))if(S=i,le(),t.emit(i?"open":"close",void 0),i)H=!0,R.scrollTop=R.scrollHeight,we();else{let c=l?s.activeElement:document.activeElement;c&&u.contains(c)&&(E==null||E.focus({preventScroll:!0}))}}p.addEventListener("pointerdown",()=>H=!0),p.addEventListener("keydown",i=>{H=!0,i.key==="Escape"&&n&&S&&W(!1)}),D.addEventListener("submit",i=>{i.preventDefault(),H=!0,Ee()}),q.addEventListener("click",()=>t.back()),G.addEventListener("click",()=>t.restart()),V.addEventListener("click",()=>W(!1)),E==null||E.addEventListener("click",()=>W(!S));let ze=t.subscribe(le);return le(),{controller:t,element:a,ready:t.ready,open:()=>W(!0),close:()=>W(!1),toggle:()=>W(!S),isOpen:()=>S,restart:()=>t.restart(),back:()=>t.back(),getState:()=>t.getState(),setProfile:i=>t.setProfile(i),setMetadata:i=>t.setMetadata(i),setLabels(i){se="",t.setLabels(i)},setTheme:ke,setColorScheme:i=>p.setAttribute("data-scheme",i),on:(i,c)=>t.on(i,c),destroy(){if(!J){J=!0,ze(),t.destroy();for(let i of d)i.remove();l&&s.replaceChildren(),e||a.remove()}}}}var te="oneplaySupportBot";function ge(r=globalThis.jQuery){return r!=null&&r.fn?(r.fn.supportBot||(r.fn.supportBot=function(e,...o){if(typeof e=="string"){let t=e,a;return this.each(function(){let l=r(this),s=l.data(te);if(!s)return;if(t==="instance")return a=s,!1;let d=s[t];if(typeof d!="function")throw new Error(`Unknown supportBot method '${t}'.`);let p=d.apply(s,o);t==="destroy"&&l.removeData(te),a===void 0&&(a=p)}),a===void 0?this:a}let n=e!=null?e:{};return this.each(function(){var l;let t=r(this);(l=t.data(te))==null||l.destroy();let a={};for(let s of A)a[s]=d=>{var p,u;(u=(p=n.on)==null?void 0:p[s])==null||u.call(p,d),t.trigger(`supportbot:${s}`,[d])};t.data(te,I({...n,container:this,on:a}))})},r.supportBot=e=>I(e)),!0):!1}ge();var at="0.1.1";var he="oneplay-support-bot",lt=["environment","api-key","workflow-url","mode","position","color-scheme","heading","subheading","persist","storage-key","open"],De=["profile","theme","labels","metadata"],dt=["workflow","actions","validators","api","customCss","renderMessage","on"],Ne=[...De,...dt];function be(r=he){if(typeof customElements=="undefined"||customElements.get(r))return;class e extends HTMLElement{constructor(){super(...arguments);this.props={};this.instance=null;this.scheduled=!1}get bot(){return this.instance}get options(){return this.props}set options(t){this.props={...t},this.schedule()}connectedCallback(){for(let t of["options",...Ne])if(Object.prototype.hasOwnProperty.call(this,t)){let a=this[t];delete this[t],this[t]=a}this.schedule()}disconnectedCallback(){var t;(t=this.instance)==null||t.destroy(),this.instance=null}attributeChangedCallback(t,a,l){a!==l&&(this.instance&&t==="open"?l===null?this.instance.close():this.instance.open():this.instance&&t==="color-scheme"?this.instance.setColorScheme(l!=null?l:"light"):this.schedule())}open(){var t;(t=this.instance)==null||t.open()}close(){var t;(t=this.instance)==null||t.close()}toggle(){var t;(t=this.instance)==null||t.toggle()}restart(){var t;(t=this.instance)==null||t.restart()}setProperty(t,a){this.props[t]=a;let l=this.instance;if(l&&!this.scheduled&&De.includes(t)){t==="profile"?l.setProfile(this.props.profile):t==="theme"?l.setTheme(this.props.theme):t==="labels"?l.setLabels(this.headingLabels()):l.setMetadata(this.props.metadata);return}this.schedule()}headingLabels(){let t=this.getAttribute("heading"),a=this.getAttribute("subheading");return{...t!==null?{title:t}:{},...a!==null?{subtitle:a}:{},...this.props.labels}}schedule(){this.scheduled||!this.isConnected||(this.scheduled=!0,queueMicrotask(()=>{this.scheduled=!1,this.isConnected&&this.build()}))}build(){var p,u;(p=this.instance)==null||p.destroy(),this.instance=null;let t=f=>{var b;return(b=this.getAttribute(f))!=null?b:void 0},a={};for(let f of A)a[f]=b=>{var x,k;(k=(x=this.props.on)==null?void 0:x[f])==null||k.call(x,b),this.dispatchEvent(new CustomEvent(`osb-${f}`,{detail:b,bubbles:!0,composed:!0}))};let l=t("environment"),s=t("api-key"),d=t("persist");try{this.instance=I({mode:t("mode"),position:t("position"),colorScheme:t("color-scheme"),storageKey:t("storage-key"),persist:d===void 0?void 0:d==="false"?!1:d,open:this.hasAttribute("open"),...this.props,workflow:(u=this.props.workflow)!=null?u:t("workflow-url"),api:l===void 0&&s===void 0?this.props.api:{...l!==void 0?{environment:l}:{},...s!==void 0?{key:s}:{},...this.props.api},labels:this.headingLabels(),on:a,container:this})}catch(f){console.error("[support-bot]",f),this.dispatchEvent(new CustomEvent("osb-error",{detail:{error:f,nodeId:null},bubbles:!0,composed:!0}))}}}e.observedAttributes=lt;for(let o of Ne)Object.defineProperty(e.prototype,o,{configurable:!0,enumerable:!0,get(){return this.options[o]},set(n){this.setProperty(o,n)}});customElements.define(r,e)}be();var N=null;function He(r={}){return N==null||N.destroy(),N=I(r),N}function pt(){return N}var oe=typeof document!="undefined"?document.currentScript:null;if(oe!=null&&oe.hasAttribute("data-auto-init")){let{environment:r,apiKey:e,workflowUrl:o,position:n,colorScheme:t,heading:a,primaryColor:l}=oe.dataset,s=()=>{try{He({api:{environment:r,key:e},workflow:o,position:n,colorScheme:t,labels:a?{title:a}:void 0,theme:l?{primary:l}:void 0})}catch(d){console.error("[support-bot]",d)}};document.readyState==="loading"?document.addEventListener("DOMContentLoaded",s,{once:!0}):s()}return Ye(ct);})();
