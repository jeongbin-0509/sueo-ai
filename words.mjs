import {extractFeatures} from "./pose.mjs?v=20261218-words2";
const dictionary = word => "https://wis.seoul.go.kr/wfs/dhs/udr/signDictionary.do?searchKeyword="+encodeURIComponent(word);
const word = (id,symbol,name,source,steps,requiresBody=false) => ({
  id,symbol,name,group:"words",source:dictionary(source),steps,requiresBody,
  instruction:steps.join(" ")
});
export const wordLessons=[
  word("w1","안녕","안녕하세요","안녕",["가슴 앞에 두 주먹을 나란히 놓고 손바닥이 아래를 향하게 하세요.","두 주먹을 동시에 아래로 내려요. (짧은 인사 동작)"],true),
  word("w2","감사","감사합니다","감사",["한 손을 손바닥이 아래로 향하도록 펴고, 다른 손은 세워 그 위에 놓으세요.","세운 손의 새끼손가락 쪽을 아래 손등에 가볍게 두 번 대세요."]),
  word("w3","사랑","사랑해요","사랑",["한 손을 세워 주먹을 쥐고, 편 다른 손의 손바닥을 그 위에 얹으세요.","위에 있는 손을 바깥쪽으로 돌려 주세요."]),
  word("w4","미안","미안해요","미안",["엄지와 검지 끝을 붙여 원을 만들고 이마 가까이 가져가세요.","엄지와 검지를 벌리면서 손을 아래로 내려요."],true),
  word("w5","만나다","만나다","만나다",["양손의 검지만 위로 펴서 조금 떨어진 채 세우세요.","두 검지를 서로 마주 보도록 중앙으로 모아요."]),
  word("w6","먹다","먹다","먹다",["한 손을 펴서 손바닥이 위로 향하게 하고 입 아래에 놓으세요.","편 손을 입으로 두 번 올렸다 내려요."],true),
  word("w7","집","집","가옥",["두 손을 펴서 양쪽에서 비스듬히 세우세요.","손끝을 서로 맞대어 지붕 모양을 만들어요."])
];
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const avg=values=>values.reduce((sum,v)=>sum+v,0)/values.length;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const center=points=>({x:avg(points.map(p=>p.x)),y:avg(points.map(p=>p.y))});
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const angleDelta=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));

function handDescription(points,world,ratio,label){
  const p=points.map(point=>({x:point.x*ratio,y:point.y}));
  const features=extractFeatures(points,world,ratio);
  const palm=center([p[0],p[5],p[9],p[13],p[17]]);
  const scale=Math.max(distance(p[0],p[9]),.015);
  const tips=center([p[8],p[12],p[16],p[20]]);
  const joints=features.joints;
  return {p,features,palm,scale,tips,label,
    open:avg(joints)>.53 && joints.filter(v=>v>.48).length>=3,
    fist:avg(joints)<.29 && joints.every(v=>v<.55),
    index:joints[0]>.60 && avg(joints.slice(1))<.36 && p[8].y<p[5].y-.12*scale,
    axis:angle(p[0],p[9])
  };
}
function bodyDescription(points,ratio){
  if(!points||points.length<13||(points[11].visibility??1)<.4||(points[12].visibility??1)<.4)return null;
  const p=points.map(point=>({x:point.x*ratio,y:point.y}));
  const shoulder=center([p[11],p[12]]);
  const scale=Math.max(distance(p[11],p[12]),.08);
  const eyes=center([p[2],p[5]]);
  return {shoulder,scale,mouth:center([p[9],p[10]]),forehead:{x:p[0].x,y:eyes.y-.14*scale}};
}
const pairScale=(a,b)=>(a.scale+b.scale)/2;
const touchGap=(top,bottom)=>Math.min(...[top.p[17],top.p[20],top.p[19]].flatMap(p=>[bottom.p[5],bottom.p[9],bottom.p[13],bottom.palm].map(q=>distance(p,q))))/pairScale(top,bottom);
function matchingHand(hands,anchor){
  return hands.find(hand=>hand.label&&anchor.label&&hand.label===anchor.label)||
    [...hands].sort((a,b)=>distance(a.palm,anchor.palm)-distance(b.palm,anchor.palm))[0];
}

export class WordTracker{
  constructor(){this.reset();}
  reset(){this.step=0;this.since=0;this.lastSeen=0;this.started=0;this.data={};this.done=false;}
  accept(condition,now,action=()=>{},duration=110){
    if(!condition){this.since=0;return false;}
    if(!this.since)this.since=now;
    if(now-this.since<duration)return false;
    action();this.step++;this.since=0;this.started=now;return true;
  }
  evaluate(lesson,result,bodyPoints,ratio,now){
    if(this.done)return {matched:true,score:100,step:this.count(lesson.id),count:this.count(lesson.id),message:"잘했어요! 동작을 완료했어요."};
    const hands=(result.landmarks||[]).map((points,i)=>handDescription(points,result.worldLandmarks?.[i],ratio,(result.handedness?.[i]||result.handednesses?.[i])?.[0]?.categoryName));
    const body=bodyDescription(bodyPoints,ratio);
    const two=["w1","w2","w3","w5","w7"].includes(lesson.id);
    const waiting=hands.length<(two?2:1)||(lesson.requiresBody&&!body);
    if(waiting){
      this.since=0;
      if(this.lastSeen&&now-this.lastSeen>2200)this.reset();
      return {matched:false,score:this.score(lesson.id),step:this.step,count:this.count(lesson.id),message:lesson.requiresBody&&!body?"얼굴과 어깨, 손이 모두 보이게 카메라에서 조금 떨어져 주세요.":two?"두 손을 모두 카메라에 보여 주세요.":"손을 화면 안에 보여 주세요."};
    }
    this.lastSeen=now;
    if(this.step&&now-this.started>6500)this.reset();
    let message="";
    const data=this.data;
    const first=hands[0],second=hands[1];
    const scale=second?pairScale(first,second):first.scale;
    if(lesson.id==="w1"){
      const middle=center([first.palm,second.palm]);
      const fists=first.fist&&second.fist&&Math.abs(first.palm.y-second.palm.y)<.65*scale;
      if(this.step===0){
        const chest=middle.y>body.shoulder.y-.22*body.scale&&middle.y<body.shoulder.y+.95*body.scale;
        message="두 주먹을 가슴 앞에 나란히 놓으세요.";
        this.accept(fists&&chest,now,()=>{data.start=middle;data.scale=body.scale;});
      }else{
        message="두 주먹을 아래로 함께 내려 보세요.";
        if(this.accept(fists&&middle.y-data.start.y>.18*data.scale,now,()=>{},70))this.done=true;
      }
    }else if(lesson.id==="w2"){
      const sorted=[first,second].sort((a,b)=>a.palm.y-b.palm.y);
      const top=this.step?matchingHand(hands,data.top):sorted[0];
      const bottom=hands.find(hand=>hand!==top);
      const gap=touchGap(top,bottom);
      const open=top.open&&bottom.open;
      const near=distance(top.palm,bottom.palm)<3*scale;
      if(this.step===0){
        message="편 손 하나를 아래에, 다른 손을 위에 놓으세요.";
        this.accept(open&&near&&gap>.42&&top.palm.y<bottom.palm.y+.2*scale,now,()=>{data.top=top;},100);
      }else if(this.step===1||this.step===3){
        message=this.step===1?"위 손의 새끼손가락 쪽을 아래 손등에 대세요.":"한 번 더 손등을 가볍게 두드리세요.";
        if(this.accept(open&&near&&gap<.55,now,()=>{},45)&&this.step===4)this.done=true;
      }else{
        message="위에 있는 손을 살짝 떼어 주세요.";
        this.accept(open&&gap>.78,now,()=>{},45);
      }
    }else if(lesson.id==="w3"){
      const openHand=hands.find(hand=>hand.open),fistHand=hands.find(hand=>hand.fist);
      const near=openHand&&fistHand&&distance(openHand.palm,fistHand.palm)<1.95*scale;
      if(this.step===0){
        message="주먹을 세우고 편 손을 위에 올려 주세요.";
        this.accept(near&&openHand.palm.y<fistHand.palm.y+.40*scale,now,()=>{data.axis=openHand.axis;data.offset={x:openHand.palm.x-fistHand.palm.x,y:openHand.palm.y-fistHand.palm.y};});
      }else{
        message="위에 얹은 손만 바깥쪽으로 돌려 보세요.";
        const rotated=near&&(angleDelta(openHand.axis,data.axis)>.50||distance({x:openHand.palm.x-fistHand.palm.x,y:openHand.palm.y-fistHand.palm.y},data.offset)>.38*scale);
        if(this.accept(rotated,now,()=>{},90))this.done=true;
      }
    }else if(lesson.id==="w4"){
      const hand=this.step?matchingHand(hands,data.hand):hands.find(h=>h.features.pinch<.38)||first;
      const pinchCenter=center([hand.p[4],hand.p[8]]);
      if(this.step===0){
        message="엄지·검지를 맞대고 이마 가까이에 가져가세요.";
        this.accept(hand.features.pinch<.36&&distance(pinchCenter,body.forehead)<.42*body.scale,now,()=>{data.hand=hand;data.start=hand.palm;data.scale=body.scale;});
      }else{
        message="엄지와 검지를 펴면서 손을 아래로 내려요.";
        if(this.accept(hand.features.pinch>.43&&hand.features.joints[0]>.44&&hand.palm.y-data.start.y>.17*data.scale,now,()=>{},65))this.done=true;
      }
    }else if(lesson.id==="w5"){
      const both=first.index&&second.index;
      const gap=distance(first.p[8],second.p[8])/scale;
      if(this.step===0){
        message="양손의 검지를 위로 펴서 떨어뜨려 놓으세요.";
        this.accept(both&&gap>1.1,now,()=>{});
      }else{
        message="두 검지를 서로 맞대어 보세요.";
        if(this.accept(both&&gap<.67,now,()=>{},75))this.done=true;
      }
    }else if(lesson.id==="w6"){
      const hand=this.step?matchingHand(hands,data.hand):hands.find(h=>h.open)||first;
      const mouthDistance=distance(hand.tips,body.mouth)/body.scale;
      const lower=hand.palm.y-body.mouth.y>.15*body.scale&&mouthDistance>.38;
      if(this.step===0){
        message="손바닥을 위로 해서 입 아래에 놓으세요.";
        this.accept(hand.open&&lower,now,()=>{data.hand=hand;});
      }else if(this.step===1||this.step===3){
        message=this.step===1?"편 손을 입 가까이 올리세요.":"다시 한 번 입으로 올려 보세요.";
        if(this.accept(hand.open&&mouthDistance<.34,now,()=>{},50)&&this.step===4)this.done=true;
      }else{
        message="손을 다시 입 아래로 내려요.";
        this.accept(hand.open&&lower,now,()=>{},60);
      }
    }else if(lesson.id==="w7"){
      const left=first.palm.x<second.palm.x?first:second;
      const right=left===first?second:first;
      const roof=first.open&&second.open&&distance(left.tips,right.tips)<.88*scale&&right.p[0].x-left.p[0].x>1.06*scale&&left.tips.x>left.p[0].x+.13*scale&&right.tips.x<right.p[0].x-.13*scale&&left.tips.y<left.p[0].y&&right.tips.y<right.p[0].y;
      message="양손을 비스듬히 세워 손끝을 지붕처럼 맞대세요.";
      if(this.accept(roof,now,()=>{},480))this.done=true;
    }
    return {matched:this.done,score:this.done?100:this.score(lesson.id),step:this.done?this.count(lesson.id):this.step,count:this.count(lesson.id),message:this.done?"잘했어요! 동작을 완료했어요.":message};
  }
  count(id){return id==="w2"||id==="w6"?4:id==="w7"?1:2;}
  score(id){return Math.round(this.step/this.count(id)*100);}
}
