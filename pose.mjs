const makeLesson = (id, symbol, name, group, fingers, orientation, thumb, instruction, extra = {}) => ({
  id, symbol, name, group, fingers, orientation, thumb, instruction, ...extra
});

export const lessons = [
  makeLesson("n1", "1", "하나", "numbers", [1,0,0,0], "up", "tucked", "검지만 위로 곧게 펴고 나머지 손가락과 엄지는 접으세요."),
  makeLesson("n2", "2", "둘", "numbers", [1,1,0,0], "up", "tucked", "검지와 중지를 위로 벌려 펴고 나머지 손가락은 접으세요."),
  makeLesson("n3", "3", "셋", "numbers", [1,1,1,0], "up", "tucked", "검지, 중지, 약지를 위로 펴고 엄지와 새끼손가락은 접으세요."),
  makeLesson("n4", "4", "넷", "numbers", [1,1,1,1], "up", "tucked", "엄지를 손바닥 쪽으로 접고 네 손가락을 위로 펼쳐 벌리세요.", { spread: "open" }),
  makeLesson("n5", "5", "다섯", "numbers", [0,0,0,0], null, "side", "네 손가락을 주먹처럼 접고 엄지만 옆으로 펴세요."),
  makeLesson("n6", "6", "여섯", "numbers", [1,0,0,0], "side", "up", "검지는 옆으로, 엄지는 위로 펴서 모서리 모양을 만드세요."),
  makeLesson("n7", "7", "일곱", "numbers", [1,1,0,0], "side", "up", "검지와 중지를 옆으로 펴고 엄지는 위를 향하게 하세요."),
  makeLesson("n8", "8", "여덟", "numbers", [1,1,1,0], "side", "up", "검지, 중지, 약지는 옆으로 펴고 엄지는 위를 향하게 하세요."),
  makeLesson("n9", "9", "아홉", "numbers", [1,1,1,1], "side", "up", "네 손가락을 옆으로 가지런히 펴고 엄지는 위로 세우세요."),
  makeLesson("j1", "ㄱ", "기역", "letters", [1,0,0,0], "down", "side", "손등이 보이게 돌려 검지를 아래로, 엄지를 옆으로 향하게 펴세요."),
  makeLesson("j2", "ㄴ", "니은", "letters", [1,0,0,0], "side", "up", "검지를 옆으로, 엄지를 위로 펴고 다른 손가락을 접으세요."),
  makeLesson("j3", "ㄷ", "디귿", "letters", [1,1,0,0], "side", "tucked", "검지와 중지를 옆으로 가지런히 펴고 다른 손가락은 접으세요."),
  makeLesson("j4", "ㄹ", "리을", "letters", [1,1,1,0], "side", "tucked", "검지, 중지, 약지를 옆으로 펴고 엄지와 새끼손가락은 접으세요."),
  makeLesson("j5", "ㅂ", "비읍", "letters", [1,1,1,1], "up", "tucked", "엄지를 손바닥 쪽으로 접고 네 손가락을 붙여 위로 펴세요.", { spread: "closed" }),
  makeLesson("j6", "ㅅ", "시옷", "letters", [1,1,0,0], "down", "tucked", "손등이 보이게 검지와 중지를 아래로 벌려 펴고 나머지는 접으세요."),
  makeLesson("j7", "ㅇ", "이응", "letters", [null,1,1,1], "up", "pinch", "엄지와 검지 끝을 맞대어 동그라미를 만들고 나머지 손가락은 펴세요."),
  makeLesson("j8", "ㅎ", "히읗", "letters", [0,0,0,0], null, "up", "네 손가락을 주먹처럼 쥐고 엄지만 위로 세우세요.")
];

export const fingerNames = ["검지", "중지", "약지", "새끼손가락"];
export const handConnections = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
const clamp = value => Math.max(0, Math.min(1, value));
const range = (value, minimum, maximum) => clamp((value - minimum) / (maximum - minimum));
const vector = (a,b) => ({ x: b.x-a.x, y: b.y-a.y, z: (b.z || 0)-(a.z || 0) });
const length = v => Math.hypot(v.x,v.y,v.z);
const distance = (a,b) => length(vector(a,b));

function angle(a,b,c) {
  const ba = vector(b,a), bc = vector(b,c);
  const denominator = length(ba)*length(bc);
  if (!denominator) return 0;
  const cosine = (ba.x*bc.x + ba.y*bc.y + ba.z*bc.z) / denominator;
  return Math.acos(Math.max(-1,Math.min(1,cosine))) * 180 / Math.PI;
}

function directionScore(v, direction, palmLength) {
  const projected = Math.hypot(v.x,v.y);
  if (projected < palmLength * .18) return 0;
  const component = direction === "up" ? -v.y : direction === "down" ? v.y : Math.abs(v.x);
  return range(component/projected,.44,.85);
}

export function extractFeatures(landmarks, worldLandmarks, aspectRatio = 1) {
  if (!landmarks || landmarks.length !== 21) return null;
  const image = landmarks.map(p => ({x:p.x*aspectRatio,y:p.y,z:(p.z || 0)*aspectRatio}));
  const points = worldLandmarks?.length === 21 ? worldLandmarks : image;
  const palmLength = Math.max(distance(points[0],points[9]), .0001);
  const palmWidth = Math.max(distance(points[5],points[17]), .0001);
  const imagePalm = Math.max(Math.hypot(image[9].x-image[0].x,image[9].y-image[0].y),.0001);
  const fingertips = [8,12,16,20];
  const joints = fingertips.map(tip => {
    const mcp=tip-3, pip=tip-2, dip=tip-1;
    const total = distance(points[mcp],points[pip])+distance(points[pip],points[dip])+distance(points[dip],points[tip]);
    const straightness = distance(points[mcp], points[tip]) / Math.max(total,.0001);
    return .65 * range(angle(points[mcp],points[pip],points[tip]),100,166) + .35 * range(straightness,.57,.93);
  });
  const thumbToIndex = distance(points[4],points[5])/palmLength;
  const thumbToMiddle = distance(points[4],points[9])/palmLength;
  const thumbReach = Math.min(thumbToIndex, thumbToMiddle);
  const thumbVector = vector(image[2],image[4]);
  const thumbLong = distance(points[2],points[4])/palmLength;
  const thumbOpen = range(thumbReach,.35,.72)*.6 + range(thumbLong,.36,.65)*.4;
  const thumbTucked = 1-range(thumbReach,.37,.80);
  const pinch = distance(points[4],points[8])/palmLength;
  const directions = fingertips.map(tip => vector(image[tip-3],image[tip]));
  const palmDirection = vector(image[0],image[9]);
  const spread = ([8,12,16].reduce((sum,tip) => sum+distance(points[tip],points[tip+4]), 0)/3)/palmWidth;
  return {joints,thumbOpen,thumbTucked,pinch,directions,palmDirection,thumbVector,imagePalm,spread,thumbReach,thumbLong};
}

export function evaluatePose(lesson, landmarks, worldLandmarks, aspectRatio = 1) {
  const features = extractFeatures(landmarks,worldLandmarks,aspectRatio);
  if (!features) return null;
  const criteria = [];
  const add = (score, message) => criteria.push({score:clamp(score), message});
  lesson.fingers.forEach((open,index) => {
    if (open === null) return;
    const score = open ? range(features.joints[index],.36,.83) : 1-range(features.joints[index],.18,.66);
    add(score, open ? fingerNames[index]+"를 조금 더 펴 보세요." : fingerNames[index]+"를 손바닥 쪽으로 접어 보세요.");
  });
  if (lesson.thumb === "tucked") {
    add(features.thumbTucked,"엄지를 손바닥 쪽으로 접어 보세요.");
  } else if (lesson.thumb === "pinch") {
    add(1-range(features.pinch,.15,.47),"엄지와 검지 끝을 맞대어 동그라미를 만들어 보세요.");
  } else {
    add(features.thumbOpen,"엄지를 조금 더 펴 보세요.");
    add(directionScore(features.thumbVector,lesson.thumb,features.imagePalm),lesson.thumb === "up" ? "엄지를 위쪽으로 향하게 해 보세요." : "엄지를 옆으로 향하게 해 보세요.");
  }
  if (lesson.orientation) {
    const extended = lesson.fingers.findIndex(value=>value === 1);
    const direction = extended === -1 ? features.palmDirection : features.directions[extended];
    const message = {up:"편 손가락을 위쪽으로 향하게 해 보세요.",down:"편 손가락을 아래쪽으로 향하게 해 보세요.",side:"편 손가락을 옆으로 향하게 해 보세요."}[lesson.orientation];
    add(directionScore(direction,lesson.orientation,features.imagePalm),message);
  }
  if (lesson.spread === "open") add(range(features.spread,.28,.42),"네 손가락을 조금 더 벌려 보세요.");
  if (lesson.spread === "closed") add(1-range(features.spread,.32,.51),"네 손가락을 가지런히 붙여 보세요.");
  const average = criteria.reduce((sum,criterion)=>sum+criterion.score,0)/criteria.length;
  const weakest = criteria.reduce((a,b)=>a.score < b.score ? a : b);
  const matched = average >= .74 && weakest.score >= .50;
  return {score:Math.round(average*100), matched, message:matched ? "좋아요! 손 모양을 그대로 유지해 보세요." : weakest.message, criteria, features};
}
