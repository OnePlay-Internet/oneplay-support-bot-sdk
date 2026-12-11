"use strict";var OneplaySupportBot=(()=>{var le=Object.defineProperty;var je=Object.getOwnPropertyDescriptor;var Ue=Object.getOwnPropertyNames;var ze=Object.prototype.hasOwnProperty;var Ve=(r,e)=>{for(var o in e)le(r,o,{get:e[o],enumerable:!0})},Fe=(r,e,o,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let t of Ue(e))!ze.call(r,t)&&t!==o&&le(r,t,{get:()=>e[t],enumerable:!(n=je(e,t))||n.enumerable});return r};var qe=r=>Fe(le({},"__esModule",{value:!0}),r);var at={};Ve(at,{ACTION_TYPES:()=>Y,ELEMENT_TAG:()=>fe,EVENT_NAMES:()=>T,SupportBotApiError:()=>M,SupportBotController:()=>L,VERSION:()=>rt,WorkflowValidationError:()=>U,builtinActions:()=>$,builtinValidators:()=>j,createSupportBot:()=>I,createWorkflowEngine:()=>Z,defaultLabels:()=>K,defaultWorkflow:()=>ce,defineSupportBotElement:()=>me,defineWorkflow:()=>Pe,findWorkflowIssues:()=>de,formatTemplate:()=>X,getInstance:()=>it,init:()=>Le,registerJQueryPlugin:()=>ue,validateWorkflow:()=>z});var T=["ready","open","close","message","node","select","input","action","ticket","error","back","restart","state"];var Y={SHOW_ANSWER:"show_answer",CREATE_TICKET:"create_ticket"},$={[Y.SHOW_ANSWER]:(r,e)=>({text:e.format(typeof r.answer=="string"?r.answer:e.labels.defaultAnswer)}),[Y.CREATE_TICKET]:async(r,e)=>{let{type:o,...n}=r,t=await e.createTicket(n);return{text:e.format(e.labels.ticketCreated,{ticketId:t.ticketId}),data:{ticketId:t.ticketId}}}};var M=class extends Error{constructor(e,o){super(e),this.name="SupportBotApiError",this.status=o}};function _e(r){var o;let e=(o=r==null?void 0:r.fetch)!=null?o:globalThis.fetch;if(!e)throw new Error("No fetch implementation available. Pass `api.fetch`.");return e.bind(globalThis)}function Ge(r,e){return`${r.replace(/\/+$/,"")}/${e.replace(/^\/+/,"")}`}async function Ie(r,e){var t,i,l;if(r!=null&&r.createTicket)return r.createTicket(e);let o=typeof(r==null?void 0:r.headers)=="function"?await r.headers():r==null?void 0:r.headers,n=await _e(r)(Ge((t=r==null?void 0:r.baseUrl)!=null?t:"",(i=r==null?void 0:r.ticketPath)!=null?i:"/api/support/tickets"),{method:"POST",headers:{"Content-Type":"application/json",...o},credentials:(l=r==null?void 0:r.credentials)!=null?l:"include",body:JSON.stringify(e)});if(!n.ok)throw new M(`Unable to create ticket (HTTP ${n.status}).`,n.status);return await n.json()}async function Re(r,e){let o=await _e(r)(e,{headers:{Accept:"application/json"}});if(!o.ok)throw new M(`Unable to load workflow (HTTP ${o.status}).`,o.status);return await o.json()}var Q=class{constructor(){this.handlers=new Map}on(e,o){let n=this.handlers.get(e);return n||this.handlers.set(e,n=new Set),n.add(o),()=>{n.delete(o)}}emit(e,o){let n=this.handlers.get(e);if(n)for(let t of[...n])try{t(o)}catch(i){console.error(`[support-bot] '${e}' handler threw:`,i)}}clear(){this.handlers.clear()}};var K={title:"Support",subtitle:"",send:"Send",back:"Back",restart:"Restart",retry:"Try again",open:"Open support chat",close:"Close support chat",inputPlaceholder:"Type here...",skipped:"Skipped",typing:"Working on it\u2026",ticketCreated:"Your ticket has been created. Ticket ID: {{ticketId}}",defaultAnswer:"Our support team will help you shortly.",actionError:"Something went wrong. Please try again.",workflowLoadError:"Support is unavailable right now. Please try again.",required:"This field is required.",invalidEmail:"Please enter a valid email address.",invalidPhone:"Please enter a valid phone number.",invalidOrderId:"Order ID must be at least 3 characters.",invalidPattern:"Please enter a valid value."};function Je(r){try{return r==="local"?globalThis.localStorage:globalThis.sessionStorage}catch{return null}}function Te(r,e){let o=r?Je(r):null;return o?{load(){var n;try{let t=JSON.parse((n=o.getItem(e))!=null?n:"null");return(t==null?void 0:t.v)!==1||!Array.isArray(t.messages)||!t.engine?null:t}catch{return null}},save(n){try{o.setItem(e,JSON.stringify({v:1,...n}))}catch{}},clear(){try{o.removeItem(e)}catch{}}}:{load:()=>null,save:()=>{},clear:()=>{}}}function Ye(r,e){let o=r;for(let n of e.split(".")){if(typeof o!="object"||o===null)return;o=o[n]}return o}function X(r,e){return r.replace(/\{\{\s*([\w$.-]+)\s*\}\}/g,(o,n)=>{let t=Ye(e,n);return t==null?"":String(t)})}var j={email:(r,{labels:e})=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r)?null:e.invalidEmail,phone:(r,{labels:e})=>/^\+?[\d\s\-()]{7,15}$/.test(r)?null:e.invalidPhone,orderId:(r,{labels:e})=>r.trim().length>=3?null:e.invalidOrderId};var Ae={id:"oneplay-support",startNode:"topLevel",nodes:{topLevel:{message:"Hi! What issue do you need help with today?",options:[{id:"store_issue",label:"Store issue",next:"storeIssueMenu"},{id:"order_issue",label:"Order issue",next:"orderIssueMenu"},{id:"payment_issue",label:"Payment issue",next:"paymentIssueMenu"},{id:"delivery_issue",label:"Delivery issue",next:"deliveryIssueMenu"},{id:"account_issue",label:"Account issue",next:"accountIssueMenu"}]},storeIssueMenu:{message:"Select the type of store issue:",options:[{id:"missing_items",label:"Items missing from the order",next:"storeMissing_orderId"},{id:"wrong_items",label:"Wrong items were delivered",next:"storeWrong_orderId"}]},storeMissing_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"storeMissing_email"}},storeMissing_email:{message:"Please enter your email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"storeMissing_details"}},storeMissing_details:{message:"Which items are missing? Please describe briefly:",input:{field:"issueDetails",type:"textarea",placeholder:"e.g., 2x Burger, 1x Fries were missing",next:"storeMissingItems"}},storeMissingItems:{message:"Got it. We are creating a ticket for the missing items now.",action:{type:"create_ticket",template:"missing_items",department:"Store Support",priority:"High"}},storeWrong_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"storeWrong_email"}},storeWrong_email:{message:"Please enter your email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"storeWrong_details"}},storeWrong_details:{message:"What wrong items did you receive? Please describe briefly:",input:{field:"issueDetails",type:"textarea",placeholder:"e.g., Received Veg Burger instead of Chicken Burger",next:"storeWrongItems"}},storeWrongItems:{message:"Got it. We are creating a ticket for the wrong items now.",action:{type:"create_ticket",template:"wrong_items",department:"Store Support",priority:"High"}},orderIssueMenu:{message:"Select the order issue:",options:[{id:"order_not_received",label:"Order was not received",next:"orderNotReceived_orderId"},{id:"order_cancelled",label:"Order was cancelled unexpectedly",next:"orderCancelled_orderId"}]},orderNotReceived_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"orderNotReceived_email"}},orderNotReceived_email:{message:"Please enter your email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"orderNotReceived_phone"}},orderNotReceived_phone:{message:"Please enter your phone number (optional, press Send to skip):",input:{field:"phone",type:"tel",placeholder:"e.g., +91 98765 43210",validation:"phone",optional:!0,next:"orderNotReceived"}},orderNotReceived:{message:"Thank you. A ticket is being created for your order.",action:{type:"create_ticket",template:"order_not_received",department:"Order Support",priority:"High"}},orderCancelled_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"orderCancelled_email"}},orderCancelled_email:{message:"Please enter your email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"orderCancelled"}},orderCancelled:{message:"We are raising a ticket for the unexpected cancellation.",action:{type:"create_ticket",template:"order_cancelled",department:"Order Support",priority:"High"}},paymentIssueMenu:{message:"Select the payment issue:",options:[{id:"refund_delay",label:"Refund delay",next:"paymentRefund_orderId"},{id:"double_charged",label:"Charged twice / extra amount",next:"paymentDouble_orderId"}]},paymentRefund_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"paymentRefund_email"}},paymentRefund_email:{message:"Please enter your email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"paymentRefundDelay"}},paymentRefundDelay:{message:"Refunds are usually completed within 3 to 5 business days.",action:{type:"show_answer",answer:"If it has been more than 5 business days, please raise a payment ticket from this menu."}},paymentDouble_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"paymentDouble_email"}},paymentDouble_email:{message:"Please enter your email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"paymentDouble_details"}},paymentDouble_details:{message:"Please describe the payment issue (amount, date, etc.):",input:{field:"issueDetails",type:"textarea",placeholder:"e.g., Charged \u20B9500 twice on 10th April",next:"paymentDoubleCharged"}},paymentDoubleCharged:{message:"We are raising a payment support ticket for you.",action:{type:"create_ticket",template:"double_charged",department:"Payment Support",priority:"High"}},deliveryIssueMenu:{message:"Select the delivery issue:",options:[{id:"late_delivery",label:"Delivery is late",next:"deliveryLate_orderId"},{id:"wrong_address",label:"Delivered to wrong address",next:"deliveryWrongAddr_orderId"}]},deliveryLate_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"deliveryLate"}},deliveryLate:{message:"The delay has been noted.",action:{type:"show_answer",answer:"Please wait another 10 minutes. If it is still late, you can raise a support ticket from here."}},deliveryWrongAddr_orderId:{message:"Please enter your Order ID:",input:{field:"orderId",type:"text",placeholder:"e.g., ORD-12345",validation:"orderId",next:"deliveryWrongAddr_email"}},deliveryWrongAddr_email:{message:"Please enter your email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"deliveryWrongAddr_details"}},deliveryWrongAddr_details:{message:"Please describe the address issue:",input:{field:"issueDetails",type:"textarea",placeholder:"e.g., Delivered to flat 302 instead of flat 202",next:"deliveryWrongAddress"}},deliveryWrongAddress:{message:"We are raising a ticket for the wrong delivery address.",action:{type:"create_ticket",template:"wrong_address_delivery",department:"Delivery Support",priority:"High"}},accountIssueMenu:{message:"Select the account issue:",options:[{id:"login_issue",label:"Unable to log in",next:"accountLogin_email"},{id:"update_info",label:"Update account info",next:"accountUpdate_email"}]},accountLogin_email:{message:"Please enter your registered email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"accountLogin_details"}},accountLogin_details:{message:"What error or issue are you seeing when trying to log in?",input:{field:"issueDetails",type:"textarea",placeholder:"e.g., Getting 'invalid password' error after reset",next:"accountLoginIssue"}},accountLoginIssue:{message:"A ticket will be created for the login issue.",action:{type:"create_ticket",template:"account_login_issue",department:"Account Support",priority:"Medium"}},accountUpdate_email:{message:"Please enter your registered email address:",input:{field:"email",type:"email",placeholder:"your@email.com",validation:"email",next:"accountUpdate_details"}},accountUpdate_details:{message:"What would you like to update? (name, phone, address, etc.)",input:{field:"issueDetails",type:"textarea",placeholder:"e.g., Need to update my phone number to +91 99999 00000",next:"accountUpdateIssue"}},accountUpdateIssue:{message:"We are raising a ticket to update your account information.",action:{type:"create_ticket",template:"account_update_info",department:"Account Support",priority:"Low"}}}};function Z(r){let e=r.startNode,o=[],n={},t=()=>r.nodes[e],i=()=>o.push({nodeId:e,data:{...n}});function l(){return{nodeId:e,node:t(),canGoBack:o.length>0,collectedData:{...n}}}return{snapshot:l,chooseOption(s){var c;let d=(c=t().options)==null?void 0:c.find(p=>p.id===s);if(!d)throw new Error(`Invalid option '${s}' for node '${e}'.`);return i(),d.set&&Object.assign(n,d.set),e=d.next,d},submitInput(s){let d=t().input;if(!d)throw new Error(`Node '${e}' does not accept input.`);i(),n[d.field]=s,e=d.next},goTo(s){if(!r.nodes[s])throw new Error(`Unknown node '${s}'.`);e=s},goBack(){let s=o.pop();return s?(e=s.nodeId,n=s.data,!0):!1},restart(){e=r.startNode,o=[],n={}},setData(s){Object.assign(n,s)},serialize(){return{nodeId:e,history:o.map(s=>({nodeId:s.nodeId,data:{...s.data}})),collectedData:{...n}}},restore(s){var c;if(!s||typeof s.nodeId!="string"||!r.nodes[s.nodeId])return!1;let d=Array.isArray(s.history)?s.history:[];return d.some(p=>!p||!r.nodes[p.nodeId])?!1:(e=s.nodeId,o=d.map(p=>{var f;return{nodeId:p.nodeId,data:{...(f=p.data)!=null?f:{}}}}),n={...(c=s.collectedData)!=null?c:{}},!0)}}}var U=class extends Error{constructor(e){super(`Invalid support bot workflow:
- ${e.join(`
- `)}`),this.name="WorkflowValidationError",this.issues=e}};function _(r){return typeof r=="object"&&r!==null&&!Array.isArray(r)}function de(r,e={}){let o=[];if(!_(r))return["Workflow must be an object."];let{startNode:n,nodes:t}=r;if(!_(t))return["Workflow must contain a `nodes` object."];typeof n!="string"||!n?o.push("Workflow must contain a `startNode`."):_(t[n])||o.push(`startNode '${n}' does not exist in nodes.`);let i=(l,s)=>{typeof s!="string"||!s?o.push(`${l} is missing \`next\`.`):_(t[s])||o.push(`${l} points to unknown node '${s}'.`)};for(let[l,s]of Object.entries(t)){let d=`Node '${l}'`;if(!_(s)){o.push(`${d} must be an object.`);continue}if(typeof s.message!="string"&&o.push(`${d} is missing a \`message\`.`),s.options!==void 0&&s.input!==void 0&&o.push(`${d} cannot have both \`options\` and \`input\`.`),s.options!==void 0)if(!Array.isArray(s.options)||s.options.length===0)o.push(`${d} \`options\` must be a non-empty array.`);else{let c=new Set;s.options.forEach((p,f)=>{if(!_(p)||typeof p.id!="string"||!p.id){o.push(`${d} option #${f+1} is missing an \`id\`.`);return}let y=`${d} option '${p.id}'`;c.has(p.id)&&o.push(`${y} is defined more than once.`),c.add(p.id),(typeof p.label!="string"||!p.label)&&o.push(`${y} is missing a \`label\`.`),p.set!==void 0&&!_(p.set)&&o.push(`${y} \`set\` must be an object.`),i(y,p.next)})}if(s.input!==void 0){let c=s.input;if(!_(c))o.push(`${d} \`input\` must be an object.`);else{(typeof c.field!="string"||!c.field)&&o.push(`${d} input is missing a \`field\`.`),i(`${d} input`,c.next);let p=c.validation===void 0?[]:[].concat(c.validation);for(let f of p)typeof f!="string"?o.push(`${d} input \`validation\` must be a string or array of strings.`):e.validators&&!e.validators.includes(f)&&o.push(`${d} uses unknown validator '${f}'. Register it in the \`validators\` option.`);if(c.pattern!==void 0)try{new RegExp(String(c.pattern))}catch{o.push(`${d} input \`pattern\` is not a valid regular expression.`)}}}if(s.action!==void 0){let c=s.action;!_(c)||typeof c.type!="string"||!c.type?o.push(`${d} action is missing a \`type\`.`):e.actions&&!e.actions.includes(c.type)&&o.push(`${d} uses unknown action '${c.type}'. Register it in the \`actions\` option.`)}s.next!==void 0&&(s.action===void 0&&o.push(`${d} has \`next\` but no \`action\`; use options or input to move on.`),i(d,s.next))}return o}function z(r,e){let o=de(r,e);if(o.length>0)throw new U(o)}function Pe(r){return z(r),r}var ce=Ae,Xe=25,Ze={load:()=>null,save:()=>{},clear:()=>{}},L=class{constructor(e={}){this.emitter=new Q;this.workflow=null;this.engine=null;this.store=Ze;this.messages=[];this.status="loading";this.retryFn=null;this.epoch=0;this.sequence=0;this.validating=!1;var n,t;this.options=e,this.labels={...K,...e.labels},this.profile={...e.profile},this.metadata={...e.metadata};for(let i of T){let l=(n=e.on)==null?void 0:n[i];l&&this.emitter.on(i,l)}this.state=this.computeState();let o=(t=e.workflow)!=null?t:ce;if(typeof o=="string")this.ready=this.loadRemote(o);else{this.install(o);let i=this.epoch;this.ready=Promise.resolve().then(()=>this.begin(i))}}getState(){return this.state}getLabels(){return this.labels}getWorkflow(){return this.workflow}on(e,o){return this.emitter.on(e,o)}emit(e,o){this.emitter.emit(e,o)}subscribe(e){return this.emitter.on("state",e)}async selectOption(e){var s;let o=this.engine;if(!o||this.status!=="ready")return;let{nodeId:n,node:t}=o.snapshot(),i=(s=t.options)==null?void 0:s.find(d=>d.id===e);if(!i)throw new Error(`Invalid option '${e}' for node '${n}'.`);let l=this.epoch;this.pushMessage("user",i.label,"text",n),o.chooseOption(e),this.emitter.emit("select",{nodeId:n,option:i}),await this.enterCurrent(l,0)}async submitInput(e){let o=this.engine;if(!o||this.status!=="ready"||this.validating)return{ok:!1,error:null};let{nodeId:n,node:t}=o.snapshot(),i=t.input;if(!i)throw new Error(`Node '${n}' does not accept input.`);let l=String(e!=null?e:"").trim();if(!l&&!i.optional)return{ok:!1,error:this.labels.required};let s=this.epoch;if(l){this.validating=!0;let d;try{d=await this.validate(i,l,n)}catch(c){this.emitter.emit("error",{error:c,nodeId:n}),d=this.labels.actionError}finally{this.validating=!1}if(s!==this.epoch)return{ok:!1,error:null};if(d)return{ok:!1,error:d}}return this.pushMessage("user",l||this.labels.skipped,"text",n),o.submitInput(l),this.emitter.emit("input",{nodeId:n,field:i.field,value:l}),await this.enterCurrent(s,0),{ok:!0}}getInputDefault(){var t,i;let e=(t=this.engine)==null?void 0:t.snapshot(),o=e==null?void 0:e.node.input;if(!e||!o||o.prefill===!1)return"";let n=(i=e.collectedData[o.field])!=null?i:this.profile[o.field];return n==null?"":String(n)}back(){let e=this.engine;if(!e||this.status!=="ready"&&this.status!=="error"||!e.goBack())return;this.retryFn=null;let{nodeId:o,node:n}=e.snapshot();this.pushMessage("bot",this.format(n.message),"text",o),this.emitter.emit("back",{nodeId:o}),this.setStatus("ready")}restart(){if(!this.engine){this.retry();return}let e=++this.epoch;this.engine.restart(),this.messages=[],this.retryFn=null,this.store.clear(),this.emitter.emit("restart",void 0),this.enterCurrent(e,0)}async retry(){let e=this.retryFn;this.status!=="error"||!e||(this.retryFn=null,await e())}setProfile(e){this.profile={...e},this.publish()}setMetadata(e){this.metadata={...e}}setLabels(e){this.labels={...K,...e},this.publish()}destroy(){this.epoch++,this.emitter.clear()}install(e){var o,n,t,i,l;z(e,{actions:[...Object.keys($),...Object.keys((o=this.options.actions)!=null?o:{})],validators:[...Object.keys(j),...Object.keys((n=this.options.validators)!=null?n:{})]}),this.workflow=e,this.engine=Z(e),this.store=Te((t=this.options.persist)!=null?t:"session",(l=this.options.storageKey)!=null?l:`oneplay-support-bot:${(i=e.id)!=null?i:"default"}`)}async loadRemote(e){let o=++this.epoch;this.retryFn=null,this.messages=[],this.setStatus("loading");try{let n=await Re(this.options.api,e);if(o!==this.epoch)return;this.install(n)}catch(n){if(o!==this.epoch)return;console.error("[support-bot] Unable to load workflow:",n),this.retryFn=()=>this.loadRemote(e),this.pushMessage("bot",this.labels.workflowLoadError,"error"),this.setStatus("error"),this.emitter.emit("error",{error:n,nodeId:null});return}await this.begin(o)}async begin(e){let o=this.engine,n=this.workflow;if(e!==this.epoch||!o||!n)return;let t=this.store.load();if(t&&o.restore(t.engine)){this.messages=t.messages,t.failed&&o.snapshot().node.action?(this.retryFn=()=>this.runAction(this.epoch,0),this.setStatus("error")):this.setStatus("ready"),this.emitter.emit("ready",{workflow:n});return}let i=this.enterCurrent(e,0);this.emitter.emit("ready",{workflow:n}),await i}async enterCurrent(e,o){let{nodeId:n,node:t}=this.engine.snapshot();if(this.pushMessage("bot",this.format(t.message),"text",n),this.emitter.emit("node",{nodeId:n,node:t}),!t.action){this.setStatus("ready");return}await this.runAction(e,o)}async runAction(e,o){var c,p,f;let n=this.engine,t=this.workflow,{nodeId:i,node:l}=n.snapshot(),s=l.action;this.retryFn=null,this.setStatus("busy");let d;try{let y=(p=(c=this.options.actions)==null?void 0:c[s.type])!=null?p:$[s.type];if(!y)throw new Error(`No handler registered for action '${s.type}'.`);let w=await y(s,this.actionContext(i,l,e));if(e!==this.epoch)return;let E=typeof w=="string"?{text:w}:w!=null?w:{};if(d=(f=E.next)!=null?f:l.next,d!==void 0&&!t.nodes[d])throw new Error(`Action '${s.type}' pointed to unknown node '${d}'.`);if(d!==void 0&&o>=Xe)throw new Error("Workflow keeps auto-advancing; check for a loop of `next` nodes.");E.data&&n.setData(E.data),E.text&&this.pushMessage("bot",E.text,"text",i),this.emitter.emit("action",{nodeId:i,action:s,result:E})}catch(y){if(e!==this.epoch)return;this.retryFn=()=>this.runAction(this.epoch,0),this.pushMessage("bot",this.labels.actionError,"error",i),this.setStatus("error"),this.emitter.emit("error",{error:y,nodeId:i,action:s});return}if(d===void 0){this.setStatus("ready");return}n.goTo(d),await this.enterCurrent(e,o+1)}actionContext(e,o,n){let t=this.workflow,i=this.engine.snapshot().collectedData;return{nodeId:e,node:o,workflow:t,collectedData:i,profile:this.profile,metadata:this.metadata,labels:this.labels,createTicket:async(l={})=>{let s={workflowContext:{workflowId:t.id,nodeId:e},collectedData:i,...Object.keys(this.profile).length>0?{profile:this.profile}:{},...Object.keys(this.metadata).length>0?{metadata:this.metadata}:{},...l},d=await Ie(this.options.api,s);return this.emitter.emit("ticket",{ticketId:d==null?void 0:d.ticketId,payload:s,response:d}),d},say:l=>{n===this.epoch&&this.pushMessage("bot",l,"text",e)},format:(l,s)=>this.format(l,s)}}async validate(e,o,n){var l,s,d;let t={field:e.field,nodeId:n,collectedData:this.engine.snapshot().collectedData,profile:this.profile,labels:this.labels},i=e.validation===void 0?[]:[].concat(e.validation);for(let c of i){let p=(s=(l=this.options.validators)==null?void 0:l[c])!=null?s:j[c];if(!p)throw new Error(`No validator registered for '${c}'.`);let f=await p(o,t);if(f)return f}return e.pattern&&!new RegExp(e.pattern).test(o)?(d=e.patternMessage)!=null?d:this.labels.invalidPattern:null}format(e,o){var n;return X(e,{...(n=this.engine)==null?void 0:n.snapshot().collectedData,profile:this.profile,metadata:this.metadata,...o})}pushMessage(e,o,n,t){let i={id:`m${Date.now().toString(36)}-${++this.sequence}`,sender:e,text:o,kind:n,nodeId:t};this.messages=[...this.messages,i],this.emitter.emit("message",i),this.publish()}setStatus(e){this.status=e,this.engine&&(e==="ready"||e==="error")&&this.store.save({engine:this.engine.serialize(),messages:this.messages,failed:e==="error"}),this.publish()}publish(){this.state=this.computeState(),this.emitter.emit("state",this.state)}computeState(){var n,t,i,l;let e=(n=this.engine)==null?void 0:n.snapshot(),o=this.status==="ready"||this.status==="error";return{status:this.status,nodeId:(t=e==null?void 0:e.nodeId)!=null?t:null,node:(i=e==null?void 0:e.node)!=null?i:null,messages:this.messages,collectedData:(l=e==null?void 0:e.collectedData)!=null?l:{},canGoBack:o&&!!(e!=null&&e.canGoBack),canRetry:this.status==="error"&&this.retryFn!==null}}};var Oe=`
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
`,pe=`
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
.osb-root[data-scheme="dark"] {${Oe}}
@media (prefers-color-scheme: dark) {
  .osb-root[data-scheme="auto"] {${Oe}}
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
`;var et='<svg class="osb-icon-chat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 8.7 8.7 0 0 1-3.8-.9L3 20.5l1.7-5A8.2 8.2 0 0 1 4 11.5 8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/></svg>',Ce='<svg class="osb-icon-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',Be="data-oneplay-support-bot-styles";function h(r,e,o={}){let n=document.createElement(r);n.className=`osb-${e}`,n.setAttribute("part",e);for(let[t,i]of Object.entries(o))n.setAttribute(t,i);return n}function tt(r){return r.startsWith("--")?r:`--osb-${r.replace(/[A-Z]/g,e=>`-${e.toLowerCase()}`)}`}function ot(r){if(!r)return null;if(typeof r!="string")return r;let e=document.querySelector(r);if(!e)throw new Error(`Support bot container '${r}' was not found.`);return e}function I(r={}){var ke,we,Ee,Se;if(typeof document=="undefined")throw new Error("createSupportBot() needs a browser. Call it on the client (e.g. inside useEffect / ngAfterViewInit).");let e=ot(r.container),o=(ke=r.mode)!=null?ke:e?"inline":"floating",n=o==="floating",t=new L(r),i=e!=null?e:document.body.appendChild(document.createElement("div"));e||i.setAttribute("data-oneplay-support-bot","");let l=r.shadow!==!1&&typeof i.attachShadow=="function",s=l?(we=i.shadowRoot)!=null?we:i.attachShadow({mode:"open"}):i,d=[];if(l){s.replaceChildren();let a=document.createElement("style");a.textContent=pe,s.appendChild(a)}else if(!document.head.querySelector(`style[${Be}]`)){let a=document.createElement("style");a.setAttribute(Be,""),a.textContent=pe,document.head.appendChild(a)}if(r.customCss){let a=document.createElement("style");a.textContent=r.customCss,(l?s:document.head).appendChild(a),d.push(a)}let c=h("div","root",{"data-mode":o,"data-position":(Ee=r.position)!=null?Ee:"bottom-right","data-scheme":(Se=r.colorScheme)!=null?Se:"light"});d.push(c);let p=h("section","panel",n?{role:"dialog"}:{role:"region"}),f=h("header","header"),y=h("div","heading"),w=h("h2","title"),E=h("p","subtitle");y.append(w,E),f.append(y);let V=h("button","close",{type:"button"});V.innerHTML=Ce,n&&f.append(V),r.showHeader===!1&&(f.hidden=!0,c.setAttribute("data-header","false"));let R=h("div","messages",{role:"log","aria-live":"polite"}),B=h("div","message",{"data-sender":"bot","data-typing":"",role:"status"});B.setAttribute("part","message message-bot typing");let oe=document.createElement("span");oe.className="osb-typing",oe.append(document.createElement("span"),document.createElement("span"),document.createElement("span")),B.append(oe);let he=h("footer","footer"),A=h("div","options"),D=h("form","form",{novalidate:""}),F=h("p","error",{role:"alert"}),ge=`osb-error-${Math.random().toString(36).slice(2,8)}`;F.id=ge;let be=h("div","controls"),q=h("button","control",{type:"button","data-action":"back"}),G=h("button","control",{type:"button","data-action":"restart"});be.append(q,G),he.append(A,D,be),p.append(f,R,he);let k=null;n&&r.launcher!==!1?(k=h("button","launcher",{type:"button","aria-haspopup":"dialog"}),k.innerHTML=et+Ce,c.append(p,k)):(n&&c.setAttribute("data-launcher","false"),c.append(p)),s.appendChild(c);let re=[];function ye(a){for(let u of re)c.style.removeProperty(u);re=[];for(let[u,g]of Object.entries(a!=null?a:{})){if(g==null||g==="")continue;let m=tt(u);c.style.setProperty(m,String(g)),re.push(m)}}ye(r.theme);let P=[],ne="",v=null,se=!1,H=!1,S=n?!!r.open:!0,J=!1;function Ne(a){var m;let u=h("div","message",{"data-sender":a.sender,"data-kind":a.kind});u.setAttribute("part",`message message-${a.sender}${a.kind==="error"?" message-error":""}`);let g=(m=r.renderMessage)==null?void 0:m.call(r,a);return g&&typeof g=="object"?u.append(g):u.textContent=typeof g=="string"?g:a.text,u}function De(a){let{messages:u}=a;P.length<=u.length&&P.every((b,x)=>b.id===u[x].id)||(R.replaceChildren(),P=[]);let m=a.status==="busy"||a.status==="loading",O=P.length!==u.length||m!==B.isConnected,C=P.length>0||u.length===1;for(let b=P.length;b<u.length;b++){let x=Ne(u[b]);x.toggleAttribute("data-enter",C),R.appendChild(x)}P=u,m?R.appendChild(B):B.remove(),O&&(R.scrollTop=R.scrollHeight)}function ie(a){F.textContent=a!=null?a:"",F.hidden=!a,v&&(a?(v.setAttribute("aria-invalid","true"),v.setAttribute("aria-describedby",ge)):(v.removeAttribute("aria-invalid"),v.removeAttribute("aria-describedby")))}function He(a,u){var O,C;let g=(O=a.placeholder)!=null?O:u.inputPlaceholder,m;return a.type==="textarea"?(m=h("textarea","input",{rows:"3"}),m.addEventListener("keydown",b=>{let x=b;x.key!=="Enter"||x.shiftKey||x.isComposing||(x.preventDefault(),xe())})):(m=h("input","input",{type:(C=a.type)!=null?C:"text"}),a.type==="email"&&m.setAttribute("autocomplete","email"),a.type==="tel"&&m.setAttribute("autocomplete","tel")),m.name=a.field,m.placeholder=g,m.setAttribute("aria-label",g),m.value=t.getInputDefault(),m.addEventListener("input",()=>ie(null)),m}function $e(a,u){var O,C;let g=a.status==="error"?"error":a.status==="ready"?"ready":"pending",m=`${g}|${a.nodeId}`;if(m!==ne){if(ne=m,A.replaceChildren(),D.replaceChildren(),v=null,ie(null),g==="error"&&a.canRetry){let b=h("button","option",{type:"button","data-action":"retry"});b.textContent=u.retry,b.addEventListener("click",()=>{t.retry()}),A.append(b)}else if(g==="ready"&&((O=a.node)!=null&&O.options))for(let b of a.node.options){let x=h("button","option",{type:"button","data-option-id":b.id});x.textContent=b.label,x.addEventListener("click",()=>{t.selectOption(b.id)}),A.append(x)}else if(g==="ready"&&((C=a.node)!=null&&C.input)){v=He(a.node.input,u);let b=h("button","send",{type:"submit"});b.textContent=u.send,D.append(v,b,F)}A.hidden=A.childElementCount===0,D.hidden=v===null,H&&S&&ve()}q.disabled=!a.canGoBack,G.disabled=a.status==="loading"}function ve(){let a=v!=null?v:A.querySelector("button");a==null||a.focus({preventScroll:!0})}function ae(){if(J)return;let a=t.getState(),u=t.getLabels();w.textContent=u.title,E.textContent=u.subtitle,E.hidden=!u.subtitle,p.setAttribute("aria-label",u.title),V.setAttribute("aria-label",u.close),B.setAttribute("aria-label",u.typing),q.textContent=u.back,G.textContent=u.restart,k&&(k.setAttribute("aria-label",S?u.close:u.open),k.setAttribute("aria-expanded",String(S))),c.toggleAttribute("data-open",S),c.setAttribute("data-status",a.status),De(a),$e(a,u)}async function xe(){let a=v;if(!a||se)return;se=!0;let u;try{u=await t.submitInput(a.value)}finally{se=!1}a===v&&(u.ok?a.value="":u.error&&(ie(u.error),a.focus({preventScroll:!0})))}function W(a){if(!(!n||J||a===S))if(S=a,ae(),t.emit(a?"open":"close",void 0),a)H=!0,R.scrollTop=R.scrollHeight,ve();else{let u=l?s.activeElement:document.activeElement;u&&p.contains(u)&&(k==null||k.focus({preventScroll:!0}))}}c.addEventListener("pointerdown",()=>H=!0),c.addEventListener("keydown",a=>{H=!0,a.key==="Escape"&&n&&S&&W(!1)}),D.addEventListener("submit",a=>{a.preventDefault(),H=!0,xe()}),q.addEventListener("click",()=>t.back()),G.addEventListener("click",()=>t.restart()),V.addEventListener("click",()=>W(!1)),k==null||k.addEventListener("click",()=>W(!S));let Ke=t.subscribe(ae);return ae(),{controller:t,element:i,ready:t.ready,open:()=>W(!0),close:()=>W(!1),toggle:()=>W(!S),isOpen:()=>S,restart:()=>t.restart(),back:()=>t.back(),getState:()=>t.getState(),setProfile:a=>t.setProfile(a),setMetadata:a=>t.setMetadata(a),setLabels(a){ne="",t.setLabels(a)},setTheme:ye,setColorScheme:a=>c.setAttribute("data-scheme",a),on:(a,u)=>t.on(a,u),destroy(){if(!J){J=!0,Ke(),t.destroy();for(let a of d)a.remove();l&&s.replaceChildren(),e||i.remove()}}}}var ee="oneplaySupportBot";function ue(r=globalThis.jQuery){return r!=null&&r.fn?(r.fn.supportBot||(r.fn.supportBot=function(e,...o){if(typeof e=="string"){let t=e,i;return this.each(function(){let l=r(this),s=l.data(ee);if(!s)return;if(t==="instance")return i=s,!1;let d=s[t];if(typeof d!="function")throw new Error(`Unknown supportBot method '${t}'.`);let c=d.apply(s,o);t==="destroy"&&l.removeData(ee),i===void 0&&(i=c)}),i===void 0?this:i}let n=e!=null?e:{};return this.each(function(){var l;let t=r(this);(l=t.data(ee))==null||l.destroy();let i={};for(let s of T)i[s]=d=>{var c,p;(p=(c=n.on)==null?void 0:c[s])==null||p.call(c,d),t.trigger(`supportbot:${s}`,[d])};t.data(ee,I({...n,container:this,on:i}))})},r.supportBot=e=>I(e)),!0):!1}ue();var rt="0.1.0";var fe="oneplay-support-bot",nt=["api-base-url","workflow-url","mode","position","color-scheme","heading","subheading","persist","storage-key","open"],Me=["profile","theme","labels","metadata"],st=["workflow","actions","validators","api","customCss","renderMessage","on"],We=[...Me,...st];function me(r=fe){if(typeof customElements=="undefined"||customElements.get(r))return;class e extends HTMLElement{constructor(){super(...arguments);this.props={};this.instance=null;this.scheduled=!1}get bot(){return this.instance}get options(){return this.props}set options(t){this.props={...t},this.schedule()}connectedCallback(){for(let t of["options",...We])if(Object.prototype.hasOwnProperty.call(this,t)){let i=this[t];delete this[t],this[t]=i}this.schedule()}disconnectedCallback(){var t;(t=this.instance)==null||t.destroy(),this.instance=null}attributeChangedCallback(t,i,l){i!==l&&(this.instance&&t==="open"?l===null?this.instance.close():this.instance.open():this.instance&&t==="color-scheme"?this.instance.setColorScheme(l!=null?l:"light"):this.schedule())}open(){var t;(t=this.instance)==null||t.open()}close(){var t;(t=this.instance)==null||t.close()}toggle(){var t;(t=this.instance)==null||t.toggle()}restart(){var t;(t=this.instance)==null||t.restart()}setProperty(t,i){this.props[t]=i;let l=this.instance;if(l&&!this.scheduled&&Me.includes(t)){t==="profile"?l.setProfile(this.props.profile):t==="theme"?l.setTheme(this.props.theme):t==="labels"?l.setLabels(this.headingLabels()):l.setMetadata(this.props.metadata);return}this.schedule()}headingLabels(){let t=this.getAttribute("heading"),i=this.getAttribute("subheading");return{...t!==null?{title:t}:{},...i!==null?{subtitle:i}:{},...this.props.labels}}schedule(){this.scheduled||!this.isConnected||(this.scheduled=!0,queueMicrotask(()=>{this.scheduled=!1,this.isConnected&&this.build()}))}build(){var d,c;(d=this.instance)==null||d.destroy(),this.instance=null;let t=p=>{var f;return(f=this.getAttribute(p))!=null?f:void 0},i={};for(let p of T)i[p]=f=>{var y,w;(w=(y=this.props.on)==null?void 0:y[p])==null||w.call(y,f),this.dispatchEvent(new CustomEvent(`osb-${p}`,{detail:f,bubbles:!0,composed:!0}))};let l=t("api-base-url"),s=t("persist");try{this.instance=I({mode:t("mode"),position:t("position"),colorScheme:t("color-scheme"),storageKey:t("storage-key"),persist:s===void 0?void 0:s==="false"?!1:s,open:this.hasAttribute("open"),...this.props,workflow:(c=this.props.workflow)!=null?c:t("workflow-url"),api:l===void 0?this.props.api:{baseUrl:l,...this.props.api},labels:this.headingLabels(),on:i,container:this})}catch(p){console.error("[support-bot]",p),this.dispatchEvent(new CustomEvent("osb-error",{detail:{error:p,nodeId:null},bubbles:!0,composed:!0}))}}}e.observedAttributes=nt;for(let o of We)Object.defineProperty(e.prototype,o,{configurable:!0,enumerable:!0,get(){return this.options[o]},set(n){this.setProperty(o,n)}});customElements.define(r,e)}me();var N=null;function Le(r={}){return N==null||N.destroy(),N=I(r),N}function it(){return N}var te=typeof document!="undefined"?document.currentScript:null;if(te!=null&&te.hasAttribute("data-auto-init")){let{apiBaseUrl:r,workflowUrl:e,position:o,colorScheme:n,heading:t,primaryColor:i}=te.dataset,l=()=>{try{Le({api:r?{baseUrl:r}:void 0,workflow:e,position:o,colorScheme:n,labels:t?{title:t}:void 0,theme:i?{primary:i}:void 0})}catch(s){console.error("[support-bot]",s)}};document.readyState==="loading"?document.addEventListener("DOMContentLoaded",l,{once:!0}):l()}return qe(at);})();
