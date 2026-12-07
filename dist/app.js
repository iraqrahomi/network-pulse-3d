'use strict';

// World-space geometry, perspective projection, depth-sorted faces and pointer orbit.
// All traffic is a visual simulation; this page performs no network monitoring.
const $ = id => document.getElementById(id);
const COLORS = {udp:'#51e0cd',tcp:'#af97ff',quic:'#f4c677',neutral:'#52728d'};
const NODES = [
 {id:'core',name:'المبدّل الرئيسي',short:'المبدّل',en:'CORE SWITCH',kind:'switch',pos:[0,0,1],role:'ربط الأجهزة والخوادم',protocol:'حسب الخدمة',port:'—',category:'بنية الشبكة',description:'نقطة الربط داخل المقر. يمرّر إطارات الشبكة بين أجهزة الموظفين والخوادم، ولا يختار UDP أو TCP بدلًا عن التطبيق.',insight:'اختيار بروتوكول النقل يتم في الأطراف والتطبيقات. المبدّل هنا يوضح الربط المحلي، ولا يمثل قياسًا لسعة الشبكة.'},
 {id:'firewall',name:'الجدار الناري',short:'الجدار الناري',en:'FIREWALL',kind:'firewall',pos:[0,0,-4],role:'ضبط مرور الاتصالات',protocol:'UDP / TCP / QUIC',port:'Policy-based',category:'أمن الشبكة',description:'يفصل الربط الداخلي عن اتصال المواقع. يسمح بالمسارات المطلوبة وفق المصدر والوجهة والخدمة، مع متابعة حالة الاتصالات عند دعمها.',insight:'السماح بمنفذ 443 يحتاج تحديد البروتوكول: TCP/443 يختلف عن UDP/443. لا تُفتح جميع المنافذ لمجرد أن خدمة لم تعمل.'},
 {id:'wan',name:'الربط بين المواقع',short:'ربط المواقع',en:'INTER-SITE NETWORK',kind:'cloud',pos:[0,.2,-9],role:'ربط المواقع ببعضها',protocol:'حسب الخدمة',port:'—',category:'الربط الخارجي',description:'تمثيل منطقي لمسار الربط بين المقر والفروع. لا يفترض نوع اتصال أو مزودًا أو بنية WAN فعلية غير مذكورة في التكليف.',insight:'التأخير وفقد البيانات يختلفان باختلاف المسار. تتطلب التوصيات اختبار المواقع الفعلية بدل افتراض أداء متساوٍ لجميعها.'},
 {id:'branchA',name:'موقع توضيحي أ',short:'موقع أ',en:'ILLUSTRATIVE SITE A',kind:'building',pos:[-8,0,-10],role:'أجهزة في موقع آخر',protocol:'حسب الخدمة',port:'Client ports',category:'موقع توضيحي',description:'يمثل مجموعة مستخدمين خارج المقر للوصول إلى المكالمات والتدريب والخدمات. عدد المواقع ومواقع الأجهزة في هذا الرسم افتراضيان للتوضيح.',insight:'أكثر من 500 موظف لا يعني 500 اتصال متزامن. عدد المستخدمين الفعليين لكل خدمة يحتاج قياسات منفصلة.'},
 {id:'branchB',name:'موقع توضيحي ب',short:'موقع ب',en:'ILLUSTRATIVE SITE B',kind:'building',pos:[8,0,-10],role:'أجهزة في موقع آخر',protocol:'حسب الخدمة',port:'Client ports',category:'موقع توضيحي',description:'يوضح كيف تصل اجتماعات الفيديو والبريد من موقع آخر إلى خدمات الشبكة عبر الربط بين المواقع والجدار الناري.',insight:'نجاح الخدمة داخل المقر لا يثبت عملها من موقع آخر. يجب اختبار مسارات الوصول وسياسات الجدار الناري لكل موقع.'},
 {id:'clients',name:'أجهزة الموظفين',short:'الموظفون',en:'EMPLOYEE DEVICES',kind:'computer',pos:[-8,0,-1],role:'طلب الخدمات',protocol:'حسب التطبيق',port:'Ephemeral ports',category:'طرف العميل',description:'تبدأ أجهزة المستخدمين طلبات DNS وتصفح الويب وغيرها. يخصص النظام عادة منفذًا مؤقتًا للعميل حتى تصل الردود إلى المقبس المناسب.',insight:'عنوان IP يحدد المضيف، ويشارك بروتوكول النقل والمنفذ في تحديد نقطة الاستقبال. المنفذ لا يثبت هوية المستخدم.'},
 {id:'phone',name:'الاتصال الصوتي',short:'الهاتف',en:'VOICE ENDPOINT',kind:'phone',pos:[8,0,-1],role:'مكالمات تفاعلية',protocol:'Secure media / UDP',port:'Negotiated media',category:'طرف صوتي',service:'voice',description:'تستفيد المكالمات من وصول عينات الصوت في الوقت المفيد. ترسلها منصة صوت آمنة ومتكيّفة، مع مراعاة الازدحام وفقد الحزم.',insight:'UDP لا يعيد الحزم المفقودة تلقائيًا. التطبيق الصوتي مسؤول عن التكيّف ومعالجة الفقد؛ تأخير عينة قد يجعلها غير مفيدة.'},
 {id:'dns',name:'خادم أسماء النطاقات',short:'خادم DNS',en:'DNS RESOLVER',kind:'server',pos:[-7,0,4.2],role:'تحويل الأسماء إلى عناوين',protocol:'UDP + TCP',port:'53',category:'خدمة الأسماء',service:'dns',description:'يعالج استعلامات الأسماء عبر UDP، مع دعم TCP أيضًا. جرّب الرد الكبير لرؤية مسار إعادة المحاولة بعد اقتطاع رد UDP.',insight:'DNS ليس خدمة UDP فقط. يجب دعم TCP وعدم حجبه، خصوصًا عندما يحتاج الرد إلى النقل عبر TCP.'},
 {id:'video',name:'خدمة اجتماعات الفيديو',short:'الاجتماعات',en:'SECURE CONFERENCING',kind:'server',pos:[7,0,4.2],role:'اجتماعات تفاعلية',protocol:'SRTP / UDP',port:'Platform-defined',category:'خدمة مرئية',service:'video',description:'تمثيل لخدمة اجتماعات تستخدم نقل وسائط آمنًا وتغذية راجعة. في WebRTC تُحمى الوسائط بـSRTP مع DTLS-SRTP لتأسيس المفاتيح.',insight:'النبض الأخضر يوضح مسار الوسائط. إنشاء الاجتماع والإشارات ومسارات الترحيل تفاصيل إضافية تُحددها المنصة المختارة.'},
 {id:'web',name:'خادم الويب',short:'الويب',en:'HTTPS WEB SERVICE',kind:'server',pos:[-7,0,9.2],role:'صفحات وتطبيقات الويب',protocol:'HTTPS / TCP',port:'443',category:'خدمة الويب',service:'web',description:'يعرض الويب عبر HTTPS مع نقل موثوق. فعّل تجربة HTTP/3 لرؤية QUIC فوق UDP، دون فقد موثوقية تدفقات HTTP.',insight:'QUIC بروتوكول فوق UDP يضيف تدفقات موثوقة وحماية وآليات نقل. استخدام HTTP/3 لا يعني إرسال صفحات الويب ببيانات UDP خام.'},
 {id:'training',name:'منصة التدريب',short:'التدريب',en:'ONLINE TRAINING',kind:'server',pos:[0,0,9.2],role:'موارد ونتائج التدريب',protocol:'HTTPS / reliable transport',port:'443',category:'خدمة تعليمية',service:'training',description:'يمثل المسار تحميل الدروس والموارد وإرسال النتائج عبر HTTPS. أما النقاش المباشر فيستخدم نهج الوسائط التفاعلية الآمنة.',insight:'ملف التدريب يحتاج وصولًا كاملًا، ونتيجة الاختبار تحتاج إقرارًا من التطبيق بقبول السجل. اتصال النقل وحده لا يثبت الحفظ.'},
 {id:'mail',name:'خادم البريد',short:'البريد',en:'SECURE EMAIL',kind:'server',pos:[7,0,9.2],role:'إرسال البريد والوصول إليه',protocol:'TCP + TLS',port:'465 / 993',category:'خدمة البريد',service:'mail',description:'المنافذ المعروضة مثالان محددان: TCP/465 لإرسال البريد مع TLS ضمني، وTCP/993 للوصول عبر IMAP مع TLS. لا تمثلان كل منافذ منظومة البريد.',insight:'يبقى البريد على بروتوكولات معيارية موثوقة. نجاح النقل لا يعني أن المستلم قرأ الرسالة، فهذه مسألة على مستوى التطبيق.'}
];
const byId = Object.fromEntries(NODES.map(n=>[n.id,n]));
const LINKS = [['clients','core'],['phone','core'],['core','dns'],['core','video'],['core','web'],['core','training'],['core','mail'],['core','firewall'],['firewall','wan'],['wan','branchA'],['wan','branchB']];
const SERVICES = {
 dns:{title:'رحلة استعلام DNS',route:['clients','core','dns'],proto:'udp',name:'DNS'},
 voice:{title:'مسار المكالمة الصوتية',route:['phone','core','firewall','wan','branchA'],proto:'udp',name:'المكالمات'},
 video:{title:'مسار اجتماع الفيديو',route:['branchB','wan','firewall','core','video'],proto:'udp',name:'الاجتماعات'},
 training:{title:'مسار موارد التدريب',route:['branchA','wan','firewall','core','training'],proto:'tcp',name:'التدريب'},
 web:{title:'مسار خدمة الويب',route:['clients','core','web'],proto:'tcp',name:'الويب'},
 mail:{title:'مسار البريد الآمن',route:['branchB','wan','firewall','core','mail'],proto:'tcp',name:'البريد'}
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = {service:'all',selected:'core',running:!reducedMotion,speed:1,largeDNS:false,http3:false,yaw:innerWidth<=800?.06:-.50,pitch:innerWidth<=800?1.02:.84,zoom:innerWidth<=800?1.06:1,time:0,packets:[],flowClock:0,sequence:0,dragging:false};
const canvas=$('networkCanvas'),ctx=canvas.getContext('2d');
let W=800,H=580,DPR=1,last=performance.now(),renderReady=false;
const labelEls={};

function icon(kind){
 const common='fill="none" stroke="#6de2ca" stroke-width="1.5" stroke-linejoin="round"';
 const shapes={
  server:'<path d="m22 18 40-8 18 14v54l-40 12-18-15Z" fill="#142f3b"/><path d="m22 18 18 15 40-9M40 33v57M22 35l18 15 40-10M22 52l18 15 40-11M22 68l18 14 40-11"/><path d="m47 42 24-6m-24 24 24-7m-24 24 24-7" stroke="#456777"/><circle cx="30" cy="35" r="2" fill="#6de2ca"/><circle cx="30" cy="53" r="2" fill="#6de2ca"/><circle cx="30" cy="70" r="2" fill="#6de2ca"/>',
  switch:'<path d="m10 42 51-18 31 22-51 20Z" fill="#163848"/><path d="M10 42v17l31 22 51-18V46M41 66v15" fill="#122a38"/><path d="m17 53 5 3v7l-5-3Zm10 7 5 3v7l-5-3Zm22 10 8-3m5-2 8-3m5-2 8-3"/>',
  firewall:'<path d="m20 25 39-12 24 17v51L45 93 20 75Z" fill="#29333c"/><path d="M20 25 45 44l38-14M45 44v49M20 43l25 20 38-14M20 60l25 20 38-14M32 35v19m0 0v18M64 36v20m0 0v20"/><path d="m54 54 12-4 9 5v13l-10 11-11-4Z" fill="#25584b"/>',
  computer:'<path d="m15 20 46-9 27 21v39l-46 10-27-19Z" fill="#122f3c"/><path d="m15 20 27 20 46-8M42 40v41M22 29v27l15 12V42m12 5 31-7v24l-31 7Z"/><path d="m57 78 0 11m-16 6 33-7"/>',
  building:'<path d="m22 20 38-10 21 18v59l-38 9-21-17Z" fill="#163446"/><path d="m22 20 21 18 38-10M43 38v58m-14-62v9m0 6v9m0 6v9m23-32v8m12-12v8m-12 4v8m12-12v8m-12 4v8m12-12v8"/>',
  phone:'<path d="m32 14 28-6 16 14v59l-28 10-16-15Z" fill="#163848"/><path d="m32 14 16 13 28-5M48 27v64m7-54 14-4v32l-14 5Z"/><path d="m55 79 11-4"/>',
  cloud:'<path d="M23 67c-20 0-18-29 2-30C22 13 61 6 70 32c25-6 33 30 10 34L43 79Z" fill="#163645"/><path d="m26 43 17 10 25-9M43 53v26"/>'
 };
 return `<svg viewBox="0 0 104 104" aria-hidden="true"><g ${common}>${shapes[kind]||shapes.server}</g></svg>`;
}

function activeRoute(){return state.service==='all'?null:SERVICES[state.service].route;}
function effectiveProto(service){if(service==='web'&&state.http3)return 'quic';return SERVICES[service].proto;}
function linkInRoute(a,b,route){return route&&route.some((id,i)=>i<route.length-1&&((id===a&&route[i+1]===b)||(id===b&&route[i+1]===a)));}
function protocolForLink(a,b){
 if(state.service!=='all')return effectiveProto(state.service);
 const services=Object.keys(SERVICES).filter(k=>linkInRoute(a,b,SERVICES[k].route));
 return services.length===1?effectiveProto(services[0]):'neutral';
}
function announce(text){$('announcement').textContent=text;}
function selectService(key){
 state.service=key;state.packets=[];state.flowClock=.8;
 document.querySelectorAll('[data-service]').forEach(b=>{const on=b.dataset.service===key;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
 $('sceneTitle').textContent=key==='all'?'نظرة على الشبكة':SERVICES[key].title;
 if(key!=='all')state.selected=key==='voice'?'phone':key;
 updateInspector();announce(key==='all'?'عرض جميع أجهزة الشبكة':SERVICES[key].title);
}
function selectNode(id){
 const n=byId[id];
 if(n.service&&state.service!==n.service)selectService(n.service);
 else if(!n.service&&state.service!=='all')selectService('all');
 state.selected=id;updateInspector();announce('تم تحديد '+n.name);
}
function updateInspector(){
 const n=byId[state.selected];$('deviceVisual').innerHTML=icon(n.kind);$('nodeCategory').textContent=n.category;$('nodeTitle').textContent=n.name;$('nodeEnglish').textContent=n.en;
 $('nodeDescription').textContent=n.description;$('nodeRole').textContent=n.role;
 $('nodeProtocol').textContent=n.id==='web'&&state.http3?'HTTP/3 / QUIC / UDP':n.id==='dns'&&state.largeDNS?'UDP then TCP':n.protocol;
 $('nodePort').textContent=n.port;$('insightText').textContent=n.insight;
 const route=activeRoute();$('routeCaption').textContent=route?'مسار تعليمي للخدمة':'الروابط المباشرة';
 const ids=route||[n.id,...LINKS.filter(l=>l.includes(n.id)).map(l=>l.find(id=>id!==n.id))];
 $('route').replaceChildren();ids.forEach((id,i)=>{if(i){const s=document.createElement('span');s.className='route-separator';s.setAttribute('aria-hidden','true');$('route').append(s);}const b=document.createElement('button');b.textContent=byId[id].short;b.addEventListener('click',()=>{state.selected=id;updateInspector();announce('تم تحديد '+byId[id].name);});$('route').append(b);});
 const scenario=$('scenario');scenario.replaceChildren();scenario.hidden=!['dns','web'].includes(n.id);
 if(!scenario.hidden){const label=document.createElement('label'),input=document.createElement('input'),labelText=document.createElement('span');input.type='checkbox';input.id='scenarioToggle';
  const dns=n.id==='dns';input.checked=dns?state.largeDNS:state.http3;labelText.textContent=dns?'محاكاة رد DNS مقتطع':'تجربة HTTP/3 عبر QUIC';label.append(input,labelText);scenario.append(label);
  const p=document.createElement('p');p.textContent=dns?(state.largeDNS?'يبدأ الطلب عبر UDP، ثم تُعرض إعادة المحاولة عبر TCP.':'الاستعلام المعتاد عبر UDP، مع إبقاء TCP مدعومًا.'):(state.http3?'الذهبي يمثل QUIC فوق UDP؛ تبقى تدفقات HTTP موثوقة.':'البنفسجي يمثل HTTPS عبر TCP.');scenario.append(p);
  input.addEventListener('change',()=>{if(dns)state.largeDNS=input.checked;else state.http3=input.checked;state.packets=[];updateInspector();$('scenarioToggle').focus();});
 }
 for(const node of NODES){labelEls[node.id]?.classList.toggle('selected',node.id===n.id);labelEls[node.id]?.setAttribute('aria-pressed',String(node.id===n.id));}
}

for(const n of NODES){
 const button=document.createElement('button');button.className='node-label';button.dataset.node=n.id;button.setAttribute('aria-label',n.name+'، عرض التفاصيل');button.setAttribute('aria-pressed','false');
 const name=document.createElement('span');name.textContent=n.short;button.append(name);button.addEventListener('click',()=>selectNode(n.id));$('nodeLabels').append(button);labelEls[n.id]=button;
 const listButton=document.createElement('button');listButton.textContent=n.name;listButton.addEventListener('click',()=>{selectNode(n.id);$('nodeTitle').scrollIntoView({behavior:reducedMotion?'instant':'smooth',block:'center'});});$('deviceList').append(listButton);
}

function project(p){
 const x=p[0],y=p[1]-.3,z=p[2]+.3,c=Math.cos(state.yaw),s=Math.sin(state.yaw),cp=Math.cos(state.pitch),sp=Math.sin(state.pitch);
 const rx=c*x-s*z,rz=s*x+c*z,vy=cp*y-sp*rz,depth=36-(sp*y+cp*rz);
 const focal=Math.min(W*1.10,H*1.66)*state.zoom;
 return {x:W/2+rx*focal/depth,y:H*.47-vy*focal/depth,d:depth,scale:focal/depth};
}
function path(points,color,width=1,alpha=1,close=false){ctx.beginPath();points.forEach((p,i)=>{const q=project(p);if(!i)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y);});if(close)ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=alpha;ctx.stroke();ctx.globalAlpha=1;}
function ring(p,r,color,alpha=.7,width=1){const points=[];for(let i=0;i<=48;i++){const a=i/48*Math.PI*2;points.push([p[0]+r*Math.cos(a),.025,p[2]+r*Math.sin(a)]);}path(points,color,width,alpha);}
function tint(hex,m){const v=parseInt(hex.slice(1),16);return `rgb(${Math.round((v>>16)*m)},${Math.round(((v>>8)&255)*m)},${Math.round((v&255)*m)})`;}
let faces=[];
function box(x,y,z,w,h,d,color,alpha=1,edge='#4b8297'){
 const v=[[-1,0,-1],[1,0,-1],[1,h,-1],[-1,h,-1],[-1,0,1],[1,0,1],[1,h,1],[-1,h,1]].map(a=>project([x+a[0]*w/2,y+a[1],z+a[2]*d/2]));
 const defs=[[[0,1,2,3],.66],[[4,5,6,7],.85],[[0,4,7,3],.78],[[1,5,6,2],.95],[[3,2,6,7],1.3],[[0,1,5,4],.5]];
 for(const [ix,m]of defs){const pts=ix.map(i=>v[i]);faces.push({pts,depth:pts.reduce((sum,p)=>sum+p.d,0)/4,color:tint(color,m),alpha,edge});}
}
function model(n,active){
 const [x,y,z]=n.pos;const a=active?1:.22;const color=n.kind==='firewall'?'#3c4356':'#1c4258';
 box(x,y-.04,z,2.05,.16,1.8,'#122c3e',a,'#2e5867');
 if(n.kind==='server'){
  box(x,y+.12,z,1.18,1.85,.96,color,a);box(x,y+1.99,z,1.30,.12,1.07,'#245267',a);
  for(let i=0;i<3;i++){box(x,y+.35+i*.49,z+.5,.94,.30,.045,'#0b1d2a',a,'#386379');box(x-.31,y+.42+i*.49,z+.535,.10,.075,.025,'#51d6b9',a,'#51d6b9');}
 }else if(n.kind==='switch'){
  box(x,y+.12,z,2.25,.55,1.28,'#1b4c60',a);for(let i=0;i<6;i++)box(x-.87+i*.34,y+.25,z+.65,.19,.16,.035,i<4?'#3fa893':'#294554',a);
  box(x,y+.71,z,1.8,.055,.82,'#245e6f',a);
 }else if(n.kind==='firewall'){
  box(x,y+.12,z,1.48,1.6,.8,'#4a4251',a,'#8b6a71');
  for(let i=0;i<3;i++){box(x,y+.36+i*.42,z+.415,1.42,.028,.02,'#9f7a75',a);box(x+(i%2?-.25:.25),y+.12+i*.42,z+.43,.025,.40,.02,'#9f7a75',a);}
  box(x,y+1.79,z,1.58,.08,.9,'#795c66',a,'#ad8d8b');
 }else if(n.kind==='computer'){
  box(x,y+.22,z,1.65,1.05,.18,'#254c60',a);box(x,y+.35,z+.11,1.4,.77,.045,'#216b75',a,'#48bbaa');box(x,y+.05,z,.25,.25,.4,'#294b5e',a);box(x,y+.05,z+.35,1.55,.09,.85,'#1c3d51',a);
 }else if(n.kind==='building'){
  box(x,y+.12,z,1.75,1.85,1.26,'#23455d',a);box(x,y+2.01,z,1.9,.12,1.4,'#326279',a);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)box(x-.53+j*.53,y+.39+i*.48,z+.64,.22,.21,.035,'#4a9fa9',a,'#4a9fa9');
 }else if(n.kind==='phone'){
  box(x,y+.12,z,1.1,.27,1.4,'#1b4357',a);box(x,y+.38,z-.2,.85,.58,.38,'#347083',a);box(x,y+.43,z+.43,.57,.05,.40,'#57b0a5',a);box(x-.5,y+.46,z,.24,.21,1.1,'#3b6475',a);
 }else if(n.kind==='cloud'){
  box(x,y+.45,z,2.5,.75,1.45,'#1c4b60',a);box(x-.65,y+1.15,z,.9,.45,1.1,'#255e71',a);box(x+.28,y+1.15,z,1.1,.8,1.3,'#27657b',a);box(x+.93,y+.9,z,.6,.5,1.0,'#276074',a);
 }
}
function renderFaces(){faces.sort((a,b)=>b.depth-a.depth);for(const f of faces){ctx.beginPath();f.pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.globalAlpha=f.alpha;ctx.fillStyle=f.color;ctx.fill();ctx.strokeStyle=f.edge;ctx.lineWidth=.55;ctx.stroke();}ctx.globalAlpha=1;faces=[];}
function linkPoints(a,b){const A=byId[a].pos,B=byId[b].pos;const lift=.25;return [[A[0],A[1]+.22,A[2]],[A[0],lift,A[2]],[A[0],lift,(A[2]+B[2])/2],[B[0],lift,(A[2]+B[2])/2],[B[0],lift,B[2]],[B[0],B[1]+.22,B[2]]];}
function positionOnLink(a,b,t){const points=linkPoints(a,b);const segments=points.slice(1).map((p,i)=>Math.hypot(...p.map((v,j)=>v-points[i][j])));const length=segments.reduce((s,l)=>s+l,0);let distance=Math.max(0,Math.min(1,t))*length;for(let i=0;i<segments.length;i++){if(distance<=segments[i]||i===segments.length-1){const r=segments[i]?distance/segments[i]:0;return points[i].map((v,j)=>v+(points[i+1][j]-v)*r);}distance-=segments[i];}return points.at(-1);}
function spawnFlow(){
 const keys=Object.keys(SERVICES);const service=state.service==='all'?keys[state.sequence++%keys.length]:state.service;
 const route=SERVICES[service].route;const proto=effectiveProto(service);
 // Complete the initial UDP response before queuing its TCP retry.
 const retryOnFinish=service==='dns'&&state.largeDNS;
 state.packets.push({route:[...route],proto,t:0,reply:false,retryOnFinish});
 if(state.packets.length>32)state.packets.shift();
}
function updatePackets(dt){
 if(!state.running)return;
 state.time+=dt*state.speed;state.flowClock+=dt*state.speed;
 if(state.flowClock>.58){state.flowClock=0;spawnFlow();}
 const retries=[];
 for(const p of state.packets){p.t+=dt*state.speed*.72;if(p.t>=p.route.length-1){if(!p.reply){p.route.reverse();p.t=0;p.reply=true;}else if(p.retryOnFinish){retries.push({route:[...SERVICES.dns.route],proto:'tcp',t:0,reply:false,retryOnFinish:false});p.retryOnFinish=false;}}}
 state.packets=state.packets.filter(p=>p.t<p.route.length-1).concat(retries);
}
function renderPackets(){
 for(const p of state.packets){const i=Math.floor(p.t),t=p.t-i;if(i<0||!p.route[i+1])continue;const q=project(positionOnLink(p.route[i],p.route[i+1],t)),c=COLORS[p.proto];
  ctx.shadowColor=c;ctx.shadowBlur=13;ctx.fillStyle=c;ctx.beginPath();ctx.arc(q.x,q.y,2.6,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
  for(let j=1;j<5;j++){const st=t-j*.035;if(st<0)continue;const s=project(positionOnLink(p.route[i],p.route[i+1],st));ctx.globalAlpha=(1-j/5)*.45;ctx.beginPath();ctx.arc(s.x,s.y,2-j*.25,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
 }
 $('pulseCount').textContent=String(state.packets.length);
}
function renderLabels(){
 const route=activeRoute();const occupied=[];
 const sorted=[...NODES].sort((a,b)=>project(a.pos).y-project(b.pos).y);
 for(const n of sorted){const button=labelEls[n.id],p=project(n.pos),active=!route||route.includes(n.id);const width=button.offsetWidth||90,height=button.offsetHeight||30;
  let x=Math.max(width/2+5,Math.min(W-width/2-5,p.x));let y=p.y+11;const preferredY=y;
  for(let attempt=0;attempt<8;attempt++){const rect={left:x-width/2,right:x+width/2,top:y,bottom:y+height};const collision=occupied.find(o=>rect.left<o.right+4&&rect.right>o.left-4&&rect.top<o.bottom+3&&rect.bottom>o.top-3);if(!collision)break;y=collision.bottom+5;}
  y=Math.max(5,Math.min(H-48,y));if(Math.abs(y-preferredY)>12){ctx.beginPath();ctx.moveTo(p.x,p.y+4);ctx.lineTo(x,y);ctx.strokeStyle='#4a687d80';ctx.lineWidth=.7;ctx.stroke();}occupied.push({left:x-width/2,right:x+width/2,top:y,bottom:y+height});
  button.style.left=x+'px';button.style.top=y+'px';button.style.zIndex=String(Math.round(100-p.d));button.classList.toggle('inactive',!active);button.style.visibility=p.x<-40||p.x>W+40||p.y<-80||p.y>H+50?'hidden':'visible';
 }
}
function render(){
 ctx.clearRect(0,0,W,H);
 // A ground plane and grid retain depth cues as the observer rotates.
 const corners=[[-12,-.1,-13],[12,-.1,-13],[12,-.1,12],[-12,-.1,12]];ctx.beginPath();corners.forEach((p,i)=>{const q=project(p);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y);});ctx.closePath();ctx.fillStyle='#10253928';ctx.fill();path(corners,'#2b4a5e',1,.48,true);
 for(let i=-12;i<=12;i+=2){path([[i,-.06,-13],[i,-.06,12]],'#284251',.6,.23);path([[-12,-.06,i],[12,-.06,i]],'#284251',.6,.23);}
 // Discreet world-space region labels.
 for(const [txt,pos]of [['مواقع العمل',[0,0,-12.7]],['خدمات الشركة',[0,0,11.6]]]){const p=project(pos);ctx.fillStyle='#496b82';ctx.font='10px Tahoma, sans-serif';ctx.textAlign='center';ctx.fillText(txt,p.x,p.y);}
 const route=activeRoute();
 for(const [a,b]of LINKS){const active=!route||linkInRoute(a,b,route);const proto=protocolForLink(a,b),color=COLORS[proto];
  path(linkPoints(a,b),color,active?5:1,active?.045:.08);path(linkPoints(a,b),color,active?1.8:1,active?.55:.10);
 }
 for(const n of NODES){const active=!route||route.includes(n.id);ring(n.pos,1.35,'#42667a',active?.48:.10);if(n.id===state.selected){ring(n.pos,1.52+Math.sin(state.time*2)*.06,COLORS.udp,.85,1.3);ring(n.pos,1.73,COLORS.udp,.17);}model(n,active);}
 renderFaces();renderPackets();renderLabels();
 if(!renderReady){renderReady=true;$('loading').hidden=true;}
}
function resize(){const r=$('sceneWrap').getBoundingClientRect();W=r.width;H=r.height;DPR=Math.min(devicePixelRatio||1,1.7);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);}
new ResizeObserver(resize).observe($('sceneWrap'));
let uiTick=0;
function frame(now){const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;if(!document.hidden){updatePackets(dt);render();uiTick++;}requestAnimationFrame(frame);}

function syncPlayback(){const play=state.running;$('playIcon').textContent=play?'Ⅱ':'▷';$('playLabel').textContent=play?'إيقاف النبض':'تشغيل النبض';$('playPause').setAttribute('aria-label',play?'إيقاف النبضات مؤقتًا':'تشغيل النبضات');$('sceneStatus').textContent=play?'النبضات تعمل':'النبضات متوقفة';$('sceneStatus').classList.toggle('paused',!play);}
document.querySelectorAll('[data-service]').forEach(b=>b.addEventListener('click',()=>selectService(b.dataset.service)));
$('playPause').addEventListener('click',()=>{state.running=!state.running;syncPlayback();});
$('speed').addEventListener('input',e=>{state.speed=Number(e.target.value);$('speedOutput').textContent=state.speed.toFixed(1).replace('.0','')+'×';});
function zoom(f){state.zoom=Math.max(.65,Math.min(2.05,state.zoom*f));}
$('zoomIn').addEventListener('click',()=>zoom(1.15));$('zoomOut').addEventListener('click',()=>zoom(1/1.15));
function resetView(){state.yaw=innerWidth<=800?.06:-.50;state.pitch=innerWidth<=800?1.02:.84;state.zoom=innerWidth<=800?1.06:1;}
$('resetView').addEventListener('click',resetView);
$('fullScreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if($('scenePanel').requestFullscreen)await $('scenePanel').requestFullscreen();else{$('scenePanel').classList.toggle('expanded-scene');$('fullScreen').setAttribute('aria-label',$('scenePanel').classList.contains('expanded-scene')?'إنهاء توسيع المشهد':'توسيع المشهد');}}catch(e){announce('تعذر ملء الشاشة في هذا المتصفح؛ يمكنك استخدام التقريب.');}});
document.addEventListener('fullscreenchange',()=>{$('fullScreen').setAttribute('aria-label',document.fullscreenElement?'إنهاء ملء الشاشة':'ملء الشاشة');});
$('aboutBtn').addEventListener('click',()=>$('aboutDialog').showModal());
$('aboutDialog').addEventListener('click',e=>{if(e.target===$('aboutDialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
function pickNode(clientX,clientY){const r=canvas.getBoundingClientRect(),x=clientX-r.left,y=clientY-r.top;let closest=null,best=Infinity;for(const n of NODES){const q=project([n.pos[0],n.pos[1]+.9,n.pos[2]]),dx=x-q.x,dy=y-q.y,rx=Math.max(17,q.scale*1.12),ry=Math.max(22,q.scale*1.3);if(Math.abs(dx)<rx&&Math.abs(dy)<ry){const score=(dx/rx)**2+(dy/ry)**2;if(score<best){best=score;closest=n;}}}return closest;}
const pointers=new Map();let lastPointer=null,pinchDistance=0,gestureStart=null,gestureMoved=false;
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});gestureStart={x:e.clientX,y:e.clientY};gestureMoved=false;lastPointer={x:e.clientX,y:e.clientY};if(pointers.size===2){gestureMoved=true;const p=[...pointers.values()];pinchDistance=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);}state.dragging=true;canvas.classList.add('dragging');});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId)){canvas.style.cursor=pickNode(e.clientX,e.clientY)?'pointer':'grab';return;}if(gestureStart&&Math.hypot(e.clientX-gestureStart.x,e.clientY-gestureStart.y)>5)gestureMoved=true;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const p=[...pointers.values()],distance=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);if(pinchDistance>0)zoom(distance/pinchDistance);pinchDistance=distance;}else if(lastPointer){state.yaw+=(e.clientX-lastPointer.x)*.006;state.pitch=Math.max(.35,Math.min(1.22,state.pitch+(e.clientY-lastPointer.y)*.005));}lastPointer={x:e.clientX,y:e.clientY};});
function releasePointer(e){if(e.type==='pointerup'&&!gestureMoved&&pointers.size===1){const n=pickNode(e.clientX,e.clientY);if(n)selectNode(n.id);}pointers.delete(e.pointerId);lastPointer=pointers.size?[...pointers.values()][0]:null;pinchDistance=0;if(!pointers.size){state.dragging=false;canvas.classList.remove('dragging');}}
canvas.addEventListener('pointerup',releasePointer);canvas.addEventListener('pointercancel',releasePointer);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.06:1/1.06);},{passive:false});
canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','=','r','R'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')state.yaw-=.12;if(e.key==='ArrowRight')state.yaw+=.12;if(e.key==='ArrowUp')state.pitch=Math.min(1.22,state.pitch+.08);if(e.key==='ArrowDown')state.pitch=Math.max(.35,state.pitch-.08);if(e.key==='+'||e.key==='=')zoom(1.1);if(e.key==='-')zoom(1/1.1);if(e.key.toLowerCase()==='r')resetView();}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('scenePanel').classList.remove('expanded-scene');});
resize();updateInspector();syncPlayback();for(let i=0;i<6;i++){spawnFlow();state.packets.at(-1).t=i*.18;}
requestAnimationFrame(frame);
