export function drawReference(canvas, lesson) {
  const context = canvas.getContext("2d");
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = 320, height = 235;
  canvas.width = width * ratio; canvas.height = height * ratio;
  context.setTransform(ratio,0,0,ratio,0,0);
  context.clearRect(0,0,width,height);
  const rotation = lesson.orientation === "down" ? Math.PI : lesson.orientation === "side" || (lesson.thumb === "up" && !lesson.orientation) ? Math.PI/2 : 0;
  const pinching = lesson.thumb === "pinch";
  const back = lesson.orientation === "down";
  const open = lesson.fingers;
  const scale = rotation ? .86 : .9;
  context.save();
  context.translate(width/2,height/2+4);
  context.rotate(rotation);
  context.scale(scale,scale);
  context.translate(-8,15);
  const outline = "#344d4a";
  const skin = "#f4c8a7";
  const shade = "#d99e7d";
  const light = "#ffddc1";
  const startX = [-36,-8,20,46];
  const length = [82,101,91,70];
  const spread = lesson.spread === "closed" ? [0,0,0,0] : lesson.orientation === "side" ? [-2,0,2,4] : [-17,-4,11,24];
  const tall = [-44,-53,-49,-34];

  function segment(points, width, color = skin) {
    context.lineCap="round";context.lineJoin="round";
    context.beginPath();context.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++) context.lineTo(points[i][0],points[i][1]);
    context.strokeStyle=outline;context.lineWidth=width+3.4;context.stroke();
    context.strokeStyle=color;context.lineWidth=width;context.stroke();
  }
  function crease(x,y,amount = 7) {
    context.strokeStyle=shade;context.lineWidth=1.6;context.lineCap="round";
    context.beginPath();context.moveTo(x-amount,y);context.quadraticCurveTo(x,y+2,x+amount,y);context.stroke();
  }

  for(let i=3;i>=0;i--) {
    const x=startX[i],y=tall[i];
    if(open[i] === 1) {
      const tip=[x+spread[i],y-length[i]+25];
      segment([[x,y+10],[x+spread[i]*.5,y-length[i]*.45+16],tip],i===3?17:21,light);
      crease(x+spread[i]*.5,y-length[i]*.45+16,i===3?5:7);
    } else if(pinching && i===0) {
      segment([[x,-37],[-43,-77],[-73,-80],[-86,-57]],21,light);
    }
  }
  if(lesson.thumb === "side" || lesson.thumb === "up") {
    const thumbTip = lesson.thumb === "side" ? [-92,-12] : [-91,-23];
    segment([[-39,14],[-64,-6],thumbTip],23,light);
    crease(-63,-8,7);
  }
  context.beginPath();
  context.moveTo(-31,74);context.lineTo(-36,47);context.bezierCurveTo(-43,36,-59,20,-60,-5);
  context.bezierCurveTo(-60,-26,-54,-39,-43,-45);context.bezierCurveTo(-21,-58,18,-59,41,-46);
  context.bezierCurveTo(56,-37,58,-15,56,12);context.bezierCurveTo(54,33,37,48,32,52);context.lineTo(30,74);
  context.closePath();
  const paint=context.createLinearGradient(-55,-60,55,65);paint.addColorStop(0,light);paint.addColorStop(1,skin);
  context.fillStyle=paint;context.fill();context.strokeStyle=outline;context.lineWidth=2.6;context.stroke();
  for(let i=3;i>=0;i--) {
    if(open[i] !== 0) continue;
    const x=startX[i];
    segment([[x,tall[i]+3],[x+3,-22],[x+1,-8]],i===3?18:21,skin);
    crease(x+2,-19,i===3?5:7);
  }
  if(lesson.thumb === "tucked") {
    segment([[-47,22],[-37,1],[-15,-12]],23,skin);
    crease(-29,1,6);
  }
  if(pinching) {
    segment([[-48,13],[-76,4],[-91,-25],[-86,-57]],22,skin);
    context.strokeStyle=shade;context.lineWidth=1.6;
    context.beginPath();context.moveTo(-91,-23);context.lineTo(-82,-24);context.stroke();
  }
  if(!back) {
    context.strokeStyle="#b77b63";context.globalAlpha=.64;context.lineWidth=1.8;context.lineCap="round";
    context.beginPath();context.moveTo(-32,24);context.quadraticCurveTo(-17,47,0,45);context.stroke();
    context.beginPath();context.moveTo(-9,10);context.quadraticCurveTo(11,1,34,11);context.stroke();
    context.beginPath();context.moveTo(-24,58);context.lineTo(19,59);context.stroke();
    context.globalAlpha=1;
  }
  context.restore();
}

const motionScenes = {
  w1:[{hands:[[50,91,"fist",0],[110,91,"fist",0]],arrows:[[50,99,50,124],[110,99,110,124]]},{hands:[[50,118,"fist",0],[110,118,"fist",0]]}],
  w2:[{hands:[[79,108,"open",Math.PI/2],[80,65,"open",0]],arrows:[[99,65,99,100]]},{hands:[[79,108,"open",Math.PI/2],[80,91,"open",0]],repeat:true}],
  w3:[{hands:[[78,108,"fist",0],[78,83,"open",Math.PI/2]],arrows:[[87,66,112,83]]},{hands:[[78,108,"fist",0],[95,85,"open",2.15]]}],
  w4:[{hands:[[85,28,"pinch",0]],arrows:[[105,35,105,73]]},{hands:[[92,77,"indexThumb",0]]}],
  w5:[{hands:[[43,99,"index",0],[117,99,"index",0]],arrows:[[43,82,67,82],[117,82,93,82]]},{hands:[[66,99,"index",0],[94,99,"index",0]]}],
  w6:[{hands:[[82,109,"open",Math.PI/2]],arrows:[[108,104,108,53]]},{hands:[[82,54,"open",Math.PI/2]],repeat:true}],
  w7:[{hands:[[50,99,"open",.60],[110,99,"open",-.60]],arrows:[[52,64,69,57],[108,64,91,57]]},{hands:[[63,89,"open",.75],[97,89,"open",-.75]]}]
};

export function drawWordReference(canvas,lesson){
  const ctx=canvas.getContext("2d");
  const ratio=Math.min(window.devicePixelRatio||1,2);
  canvas.width=400*ratio;canvas.height=200*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,400,200);
  const scene=motionScenes[lesson.id];
  if(!scene)return;
  function hand(x,y,kind,rotation){
    ctx.save();ctx.translate(x,y);ctx.rotate(rotation);
    ctx.strokeStyle="#315d4e";ctx.lineWidth=2;ctx.lineCap="round";ctx.lineJoin="round";
    ctx.fillStyle="#eab88f";
    ctx.beginPath();ctx.roundRect(-10,-8,20,21,7);ctx.fill();ctx.stroke();
    if(kind==="open"){
      for(let i=0;i<4;i++){const x=-7+i*4.7;ctx.beginPath();ctx.moveTo(x,-7);ctx.lineTo(x,-20+(i===0||i===3?4:0));ctx.lineWidth=5;ctx.strokeStyle="#315d4e";ctx.stroke();ctx.lineWidth=3;ctx.strokeStyle="#eab88f";ctx.stroke();}
    }else if(kind==="index"||kind==="indexThumb"){
      ctx.beginPath();ctx.moveTo(-6,-7);ctx.lineTo(-6,-24);ctx.strokeStyle="#315d4e";ctx.lineWidth=7;ctx.stroke();ctx.strokeStyle="#eab88f";ctx.lineWidth=4;ctx.stroke();
      if(kind==="indexThumb"){ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(-17,-5);ctx.stroke();}
    }else if(kind==="pinch"){
      ctx.beginPath();ctx.arc(-5,-14,7,0,Math.PI*2);ctx.strokeStyle="#315d4e";ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle="#eab88f";ctx.lineWidth=2;ctx.stroke();
    }else{
      ctx.strokeStyle="#ae765b";ctx.lineWidth=1.3;for(let i=-6;i<8;i+=5){ctx.beginPath();ctx.moveTo(i,-5);ctx.lineTo(i,1);ctx.stroke();}
    }
    ctx.restore();
  }
  function arrow(x1,y1,x2,y2){
    const a=Math.atan2(y2-y1,x2-x1);
    ctx.strokeStyle="#39866b";ctx.fillStyle="#39866b";ctx.lineWidth=2.5;ctx.setLineDash([4,3]);
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-8*Math.cos(a-.55),y2-8*Math.sin(a-.55));ctx.lineTo(x2-8*Math.cos(a+.55),y2-8*Math.sin(a+.55));ctx.closePath();ctx.fill();
  }
  scene.forEach((frame,index)=>{
    ctx.save();ctx.translate(index*200+20,8);
    ctx.fillStyle="#f8fbf5a0";ctx.beginPath();ctx.roundRect(0,0,160,178,12);ctx.fill();
    ctx.strokeStyle="#90a89a";ctx.lineWidth=1.8;ctx.fillStyle="#e4eade";
    ctx.beginPath();ctx.ellipse(80,35,19,24,0,0,2*Math.PI);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(70,58);ctx.quadraticCurveTo(45,59,37,73);ctx.lineTo(27,139);ctx.lineTo(133,139);ctx.lineTo(123,73);ctx.quadraticCurveTo(115,59,90,58);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle="#aebcaf";ctx.beginPath();ctx.moveTo(75,43);ctx.quadraticCurveTo(80,47,85,43);ctx.stroke();
    frame.hands.forEach(([x,y,kind,rotation],i)=>{
      ctx.lineCap="round";ctx.lineWidth=11;ctx.strokeStyle="#91ab9a";ctx.beginPath();ctx.moveTo(i===0?44:116,78);ctx.quadraticCurveTo(i===0?36:124,119,x,y+10);ctx.stroke();
      hand(x,y,kind,rotation);
    });
    frame.arrows?.forEach(points=>arrow(...points));
    if(frame.repeat){ctx.font="bold 15px system-ui";ctx.fillStyle="#277259";ctx.fillText("×2",121,59);}
    ctx.fillStyle="#557a65";ctx.font="bold 14px system-ui";ctx.textAlign="center";ctx.fillText(index===0?"시작 자세":"동작",80,162);
    ctx.restore();
  });
}
