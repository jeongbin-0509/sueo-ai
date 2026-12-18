import {lessons as handLessons, fingerNames, handConnections, evaluatePose} from "./pose.mjs?v=20261218-words2";
import {drawReference, drawWordReference} from "./reference.mjs?v=20261218-words2";
import {wordLessons, WordTracker} from "./words.mjs?v=20261218-words2";

const lessons = [...wordLessons, ...handLessons];
const wordTracker = new WordTracker();

const $ = id => document.getElementById(id);
const video = $("camera"), canvas = $("landmarks"), context = canvas.getContext("2d");
const cameraView = $("cameraView");
const completed = new Set();
try {
  const saved = JSON.parse(localStorage.getItem("sonmal-completed") || "[]");
  if(Array.isArray(saved)) saved.filter(id=>lessons.some(lesson=>lesson.id===id)).forEach(id=>completed.add(id));
} catch (_) {}

let lessonIndex = 0;
let handLandmarker = null, modelPromise = null, stream = null;
let poseLandmarker = null, poseModelPromise = null, bodyLoadError = false, latestBody = null, lastPoseTime = 0;
let cameraState = "idle", cameraVersion = 0, animation = 0;
let lastFrameTime = -1, lastInference = 0, lastMatchTime = 0, hold = 0, passed = false;

function setText(element,text) {
  if(element.textContent !== text) element.textContent = text;
}
function setProgress(element,value) {
  element.style.width = value + "%";
  element.setAttribute("aria-valuenow",String(Math.round(value)));
}
function updateProgress() {
  setText($("completedCount"),String(completed.size));
  setText($("progressTotal")," / "+lessons.length);
  const bar=$("totalProgress");
  bar.style.width=(completed.size/lessons.length*100)+"%";
  bar.setAttribute("aria-valuenow",String(completed.size));
  bar.setAttribute("aria-valuemax",String(lessons.length));
}
function updateChoices() {
  const current=lessons[lessonIndex];
  for(const tab of [$("wordsTab"),$("numbersTab"),$("lettersTab")]) {
    tab.setAttribute("aria-selected",String(tab.dataset.group === current.group));
  }
  $("lessonChoices").replaceChildren();
  for(const lesson of lessons.filter(item=>item.group===current.group)) {
    const button=document.createElement("button");
    button.className="lesson-chip"+(lesson.group==="words"?" word-chip":"");
    button.type="button";
    button.textContent=lesson.symbol;
    button.dataset.id=lesson.id;
    button.setAttribute("aria-label",lesson.symbol+" "+lesson.name+(completed.has(lesson.id)?" 연습 완료":""));
    button.setAttribute("aria-pressed",String(lesson.id===current.id));
    if(completed.has(lesson.id)){
      const check=document.createElement("span");check.className="check";check.textContent="✓";check.setAttribute("aria-hidden","true");button.append(check);
    }
    button.addEventListener("click",()=>selectLesson(lessons.indexOf(lesson)));
    $("lessonChoices").append(button);
  }
}
function resetFeedback(message) {
  hold=0;passed=false;lastMatchTime=0;
  wordTracker.reset();
  const lesson=lessons[lessonIndex];
  const word=lesson.group==="words";
  setText($("matchLabel"),word?"동작 진행률":"손 모양 일치도");
  $("matchBar").setAttribute("aria-label",word?"동작 진행률":"손 모양 일치도");
  setText($("holdTitle"),word?"동작 단계":"동작 유지");
  $("matchScore").innerHTML="—<span>%</span>";
  setProgress($("matchBar"),0);
  $("holdBar").style.width="0%";
  setText($("holdLabel"),word?"0 / "+wordTracker.count(lesson.id):"0.0 / 1초");
  $("feedbackIcon").textContent="◎";$("feedbackIcon").classList.remove("success");
  setText($("feedbackMessage"),message);
}
function selectLesson(index) {
  lessonIndex=Math.max(0,Math.min(lessons.length-1,index));
  const lesson=lessons[lessonIndex];
  const group=lessons.filter(item=>item.group===lesson.group);
  const word=lesson.group==="words";
  setText($("referenceSymbol"),lesson.symbol);
  setText($("referenceName"),lesson.name);
  setText($("liveTarget"),"연습 · "+lesson.symbol+" "+lesson.name);
  setText($("lessonCounter"),(group.indexOf(lesson)+1)+" / "+group.length);
  $("lessonDescription").hidden=word;
  $("wordSteps").hidden=!word;
  $("wordSource").hidden=!word;
  $("fingerList").hidden=word;
  $("referenceCanvas").parentElement.classList.toggle("word-art",word);
  $("referenceCanvas").setAttribute("aria-label",lesson.symbol+" "+lesson.name+". "+lesson.instruction);
  $("lessonComplete").hidden=!completed.has(lesson.id);
  $("prevLesson").disabled=lessonIndex===0;
  $("nextLesson").disabled=lessonIndex===lessons.length-1;
  $("fingerList").replaceChildren();
  if(word){
    $("wordSteps").replaceChildren();
    for(const step of lesson.steps){const item=document.createElement("li");item.textContent=step;$("wordSteps").append(item);}
    $("wordSource").href=lesson.source;
    setText($("artCaption"),"수어 동작 안내");
    setText($("tipText"),"얼굴과 어깨, 양손이 카메라에 함께 보이도록 조금 떨어져 연습하세요.");
    drawWordReference($("referenceCanvas"),lesson);
    if(cameraState==="active"&&lesson.requiresBody&&!poseLandmarker){bodyLoadError=false;loadPoseModel().catch(()=>{bodyLoadError=true;});}
  }else{
    setText($("lessonDescription"),lesson.instruction);
    const direction=lesson.orientation==="up"?"위쪽":lesson.orientation==="down"?"아래쪽":lesson.orientation==="side"?"옆쪽":lesson.thumb==="up"?"엄지 위쪽":"엄지 옆쪽";
    setText($("artCaption"),"한 손 · "+direction);
    setText($("tipText"),"손 전체가 카메라에 보이게 하고 밝은 곳에서 연습하세요. 왼손과 오른손 모두 가능해요.");
    const tags=[{name:"엄지",state:lesson.thumb==="pinch"?"맞대기":lesson.thumb==="tucked"?"접기":"펴기"}];
    lesson.fingers.forEach((state,index)=>tags.push({name:fingerNames[index],state:state===null?"맞대기":state?"펴기":"접기"}));
    for(const tag of tags){
      const item=document.createElement("span");
      item.className="finger-tag "+(tag.state==="펴기"?"open":tag.state==="맞대기"?"contact":"");
      item.textContent=tag.name+" "+tag.state;
      $("fingerList").append(item);
    }
    drawReference($("referenceCanvas"),lesson);
  }
  latestBody=null;lastPoseTime=0;
  updateChoices();
  resetFeedback(cameraState==="active"?"선택한 동작을 따라 해 보세요.":"카메라를 켜면 실시간 피드백이 표시돼요.");
}
for(const tab of [$("wordsTab"),$("numbersTab"),$("lettersTab")]) tab.addEventListener("click",()=>selectLesson(lessons.findIndex(lesson=>lesson.group===tab.dataset.group)));
$("prevLesson").addEventListener("click",()=>selectLesson(lessonIndex-1));
$("nextLesson").addEventListener("click",()=>selectLesson(lessonIndex+1));

function changeCameraState(state,title,message) {
  cameraState=state;
  const status=$("cameraStatus");
  status.className="status-chip "+state;
  status.innerHTML="<span></span> "+({idle:"대기 중",loading:"준비 중",active:"인식 중",error:"확인 필요"})[state];
  $("stopCamera").hidden=state!=="active" && state!=="loading";
  $("stopCamera").textContent=state==="loading"?"취소":"카메라 끄기";
  $("cameraLayer").hidden=state==="active";
  $("startCamera").hidden=state==="loading" || state==="active";
  $("loadingIndicator").hidden=state!=="loading";
  $("liveLabel").hidden=state!=="active";
  $("liveTarget").hidden=state!=="active";
  cameraView.classList.toggle("on",state==="active");
  if(title)setText($("cameraLayerTitle"),title);
  if(message)setText($("cameraLayerText"),message);
}

async function loadModel() {
  if(handLandmarker)return handLandmarker;
  if(modelPromise)return modelPromise;
  modelPromise=(async()=>{
    const {FilesetResolver,HandLandmarker}=await import("./vendor/vision_bundle.mjs");
    const wasmPath=new URL("./vendor/wasm",import.meta.url).href;
    const modelPath=new URL("./vendor/hand_landmarker.task",import.meta.url).href;
    const vision=await FilesetResolver.forVisionTasks(wasmPath);
    const options={baseOptions:{modelAssetPath:modelPath,delegate:"CPU"},runningMode:"VIDEO",numHands:2,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.5};
    handLandmarker=await HandLandmarker.createFromOptions(vision,options);
    return handLandmarker;
  })();
  try{return await modelPromise;}catch(error){modelPromise=null;throw error;}
}

async function loadPoseModel(){
  if(poseLandmarker)return poseLandmarker;
  if(poseModelPromise)return poseModelPromise;
  poseModelPromise=(async()=>{
    const {FilesetResolver,PoseLandmarker}=await import("./vendor/vision_bundle.mjs");
    const vision=await FilesetResolver.forVisionTasks(new URL("./vendor/wasm",import.meta.url).href);
    poseLandmarker=await PoseLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:new URL("./vendor/pose_landmarker_lite.task",import.meta.url).href,delegate:"CPU"},runningMode:"VIDEO",numPoses:1});
    return poseLandmarker;
  })();
  try{return await poseModelPromise;}catch(error){poseModelPromise=null;throw error;}
}

function stopCameraTracks(){
  if(stream)stream.getTracks().forEach(track=>track.stop());
  stream=null;
  video.srcObject=null;
  cameraView.classList.remove("preparing");
  latestBody=null;lastPoseTime=0;
  cancelAnimationFrame(animation);
  context.clearRect(0,0,canvas.width,canvas.height);
}
function stopCamera(){
  ++cameraVersion;stopCameraTracks();
  changeCameraState("idle","카메라를 켜고 시작해요","카메라 앞으로 손을 내밀면 AI가 손가락 관절을 인식해요.");
  resetFeedback("카메라를 켜면 실시간 피드백이 표시돼요.");
}
function explainCameraError(error){
  if(error.name==="NotAllowedError"||error.name==="PermissionDeniedError")return "브라우저의 카메라 권한을 허용한 뒤 다시 눌러 주세요.";
  if(error.name==="NotFoundError"||error.name==="DevicesNotFoundError")return "사용 가능한 카메라를 찾을 수 없어요. 연결을 확인해 주세요.";
  if(error.name==="NotReadableError"||error.name==="TrackStartError")return "다른 앱에서 카메라를 사용 중일 수 있어요. 카메라를 비우고 다시 시도해 주세요.";
  if(error.name==="SecurityError")return "HTTPS 페이지에서 카메라 접근 권한을 확인해 주세요.";
  return "카메라 또는 AI 모델 준비에 실패했어요. 페이지를 새로고침하고 다시 시도해 주세요.";
}
async function startCamera(){
  if(cameraState==="active"||cameraState==="loading")return;
  if(!navigator.mediaDevices?.getUserMedia){
    changeCameraState("error","카메라를 사용할 수 없어요","HTTPS 주소를 Chrome 또는 Safari에서 열어 주세요.");return;
  }
  const version=++cameraVersion;
  changeCameraState("loading","카메라 권한을 확인해 주세요","브라우저에서 카메라 사용을 허용해 주세요.");
  try{
    const newStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:960},height:{ideal:720}},audio:false});
    if(version!==cameraVersion){newStream.getTracks().forEach(track=>track.stop());return;}
    stream=newStream;
    video.srcObject=stream;
    cameraView.classList.add("preparing");
    await video.play();
    if(version!==cameraVersion)return;
    changeCameraState("loading","AI 모델을 준비 중이에요","처음에는 모델을 내려받는 데 잠시 걸릴 수 있어요.");
    bodyLoadError=false;
    await loadModel();
    if(lessons[lessonIndex].requiresBody)await loadPoseModel();
    if(version!==cameraVersion)return;
    canvas.width=video.videoWidth;canvas.height=video.videoHeight;
    lastFrameTime=-1;lastInference=0;
    cameraView.classList.remove("preparing");
    changeCameraState("active");
    if(lessons[lessonIndex].requiresBody&&!poseLandmarker)loadPoseModel().catch(()=>{bodyLoadError=true;});
    resetFeedback(lessons[lessonIndex].group==="words"?"얼굴과 양손이 보이도록 자세를 잡아 주세요.":"손을 카메라 화면 안에 보여 주세요.");
    animation=requestAnimationFrame(detectFrame);
  }catch(error){
    if(version!==cameraVersion)return;
    stopCameraTracks();
    changeCameraState("error","카메라를 시작하지 못했어요",explainCameraError(error));
    resetFeedback("카메라 연결 후 다시 시도해 주세요.");
    console.error("Camera initialization:",error);
  }
}
$("startCamera").addEventListener("click",startCamera);
$("stopCamera").addEventListener("click",stopCamera);
window.addEventListener("pagehide",()=>{++cameraVersion;stopCameraTracks();});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&cameraState==="active")stopCamera();});

function drawLandmarks(hands,body){
  context.clearRect(0,0,canvas.width,canvas.height);
  const w=canvas.width,h=canvas.height;
  if(body){
    context.save();context.strokeStyle="#d7ffe566";context.lineWidth=Math.max(2,w/300);
    for(const [a,b] of [[11,12],[11,13],[13,15],[12,14],[14,16]]){
      if((body[a].visibility??1)<.45||(body[b].visibility??1)<.45)continue;
      context.beginPath();context.moveTo(body[a].x*w,body[a].y*h);context.lineTo(body[b].x*w,body[b].y*h);context.stroke();
    }
    context.restore();
  }
  for(const points of hands){
  context.save();
  context.lineWidth=Math.max(2,w/270);
  context.lineCap="round";context.strokeStyle="#82f5d7";context.shadowColor="#34ceab";context.shadowBlur=8;
  for(const [a,b] of handConnections){
    context.beginPath();context.moveTo(points[a].x*w,points[a].y*h);context.lineTo(points[b].x*w,points[b].y*h);context.stroke();
  }
  context.shadowBlur=3;
  points.forEach((point,index)=>{
    context.beginPath();context.arc(point.x*w,point.y*h,index%4===0?Math.max(3.5,w/160):Math.max(2.5,w/220),0,Math.PI*2);
    context.fillStyle=index%4===0?"#e7fff0":"#39b99e";context.fill();
    context.strokeStyle="#235b51";context.lineWidth=1;context.stroke();
  });
  context.restore();
  }
}
function setMatch(score){
  $("matchScore").innerHTML=score+"<span>%</span>";
  setProgress($("matchBar"),score);
}
function markComplete(){
  passed=true;
  completed.add(lessons[lessonIndex].id);
  try{localStorage.setItem("sonmal-completed",JSON.stringify([...completed]));}catch(_){}
  updateProgress();updateChoices();
  $("lessonComplete").hidden=false;
  setText($("feedbackMessage"),"잘했어요! 동작을 성공했어요. 다음 동작에 도전해 보세요.");
  $("feedbackIcon").textContent="✓";$("feedbackIcon").classList.add("success");
  $("holdBar").style.width="100%";setText($("holdLabel"),"완료");
}
function processResult(result,now){
  const lesson=lessons[lessonIndex];
  const points=result.landmarks?.[0];
  drawLandmarks(result.landmarks||[],lesson.requiresBody?latestBody:null);
  if(lesson.group==="words"){
    if(passed)return;
    if(lesson.requiresBody&&!poseLandmarker){
      setText($("feedbackMessage"),bodyLoadError?"상체 인식 모델을 준비하지 못했어요. 카메라를 다시 켜 주세요.":"상체 인식 AI를 준비하고 있어요.");return;
    }
    const evaluation=wordTracker.evaluate(lesson,result,latestBody,video.videoWidth/video.videoHeight,now);
    setMatch(evaluation.score);setText($("feedbackMessage"),evaluation.message);
    $("holdBar").style.width=evaluation.score+"%";
    setText($("holdLabel"),evaluation.step+" / "+evaluation.count);
    if(evaluation.matched)markComplete();
    return;
  }
  if(!points){
    if(!passed){
      hold=0;lastMatchTime=0;setMatch(0);
      setText($("feedbackMessage"),"손 전체를 카메라 화면 안에 보여 주세요.");
      $("holdBar").style.width="0%";setText($("holdLabel"),"0.0 / 1초");
    }
    return;
  }
  const evaluations=result.landmarks.map((hand,index)=>evaluatePose(lesson,hand,result.worldLandmarks?.[index],video.videoWidth/video.videoHeight)).filter(Boolean);
  const evaluation=evaluations.sort((a,b)=>Number(b.matched)-Number(a.matched)||b.score-a.score)[0];
  if(!evaluation)return;
  if(passed)return;
  setMatch(evaluation.score);
  setText($("feedbackMessage"),evaluation.message);
  if(evaluation.matched){
    if(lastMatchTime)hold+=Math.min((now-lastMatchTime)/1000,.15);
    lastMatchTime=now;
  }else{hold=0;lastMatchTime=0;}
  $("holdBar").style.width=Math.min(100,hold*100)+"%";
  setText($("holdLabel"),Math.min(1,hold).toFixed(1)+" / 1초");
  if(hold>=1)markComplete();
}
function detectFrame(now){
  if(cameraState!=="active")return;
  if(video.readyState>=2&&video.currentTime!==lastFrameTime&&now-lastInference>=45){
    if(canvas.width!==video.videoWidth||canvas.height!==video.videoHeight){canvas.width=video.videoWidth;canvas.height=video.videoHeight;}
    lastFrameTime=video.currentTime;lastInference=now;
    try{
      if(lessons[lessonIndex].requiresBody&&poseLandmarker&&now-lastPoseTime>=100){
        latestBody=poseLandmarker.detectForVideo(video,now).landmarks?.[0]||null;lastPoseTime=now;
      }
      processResult(handLandmarker.detectForVideo(video,now),now);
    }
    catch(error){
      ++cameraVersion;stopCameraTracks();changeCameraState("error","AI 인식 중 오류가 발생했어요","다시 카메라를 켜서 시도해 주세요.");
      resetFeedback("AI 인식이 일시 중지되었어요.");console.error("Hand detection:",error);return;
    }
  }
  animation=requestAnimationFrame(detectFrame);
}

updateProgress();selectLesson(0);
