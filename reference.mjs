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
