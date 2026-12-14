/* Smart Toolbox - full browser version */
"use strict";

const $ = (id) => document.getElementById(id);
const backdrop = $("modalBackdrop");
const modalTitle = $("modalTitle");
const modalContent = $("modalContent");
let activeCleanup = null;
let toastTimer = null;

$("year").textContent = new Date().getFullYear();

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
}
function closeTool() {
  if (typeof activeCleanup === "function") activeCleanup();
  activeCleanup = null;
  backdrop.hidden = true;
  modalContent.innerHTML = "";
}
$("closeModal").addEventListener("click", closeTool);
backdrop.addEventListener("click", e => { if (e.target === backdrop) closeTool(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !backdrop.hidden) closeTool(); });

function openModal(title, html) {
  if (typeof activeCleanup === "function") activeCleanup();
  activeCleanup = null;
  modalTitle.textContent = title;
  modalContent.innerHTML = html;
  backdrop.hidden = false;
}
function toolButton(text, action, cls="btn") {
  return `<button type="button" class="${cls}" data-action="${action}">${text}</button>`;
}

document.querySelectorAll(".tool-card").forEach(btn => {
  btn.addEventListener("click", () => openTool(btn.dataset.tool));
});

$("toolSearch").addEventListener("input", e => {
  const q = e.target.value.toLowerCase().trim();
  let count = 0;
  document.querySelectorAll(".tool-card").forEach(card => {
    const show = card.innerText.toLowerCase().includes(q);
    card.hidden = !show;
    if (show) count++;
  });
  $("toolCount").textContent = `${count} tool${count===1?"":"s"}`;
});

$("themeBtn").addEventListener("click", () => {
  document.body.classList.toggle("light");
  localStorage.setItem("st-theme", document.body.classList.contains("light") ? "light" : "dark");
});
if (localStorage.getItem("st-theme") === "light") document.body.classList.add("light");

function openTool(name) {
  const tools = {
    calculator: calculatorTool, notes: notesTool, converter: converterTool,
    password: passwordTool, percentage: percentageTool, stopwatch: stopwatchTool,
    date: dateTool, image: imageTool, qr: qrTool, flashlight: flashlightTool
  };
  if (tools[name]) tools[name]();
}

function calculatorTool() {
  openModal("Calculator", `
    <div class="field"><label for="calcDisplay">Display</label><input id="calcDisplay" class="big-result" value="0" readonly></div>
    <div class="keypad">
      ${["C","⌫","%","÷","7","8","9","×","4","5","6","−","1","2","3","+","±","0",".","="].map(k=>`<button type="button" data-key="${k}" class="${["÷","×","−","+","="].includes(k)?"operator ":""}${k==="="?"equal":""}">${k}</button>`).join("")}
    </div><p class="muted">Tip: Use the keypad. Division by zero is not allowed.</p>`);
  let expression = "";
  const display = $("calcDisplay");
  function render(){display.value = expression || "0";}
  function calculate(expr) {
    const safe = expr.replace(/×/g,"*").replace(/÷/g,"/").replace(/−/g,"-");
    if (!/^[0-9+\-*/%.() ]+$/.test(safe)) throw Error("Invalid expression");
    const tokens = safe.match(/(?:\d+\.?\d*|\.\d+|[()+\-*/%])/g) || [];
    if (tokens.join("") !== safe.replace(/\s/g,"")) throw Error("Invalid expression");
    let pos=0;
    function primary(){
      const t=tokens[pos++];
      if(t==="("){const v=add();if(tokens[pos++]!==")")throw Error("Missing )");return v;}
      if(t==="-")return -primary();
      if(t==="+")return primary();
      if(t==="%" )throw Error("Invalid %");
      if(t===undefined)throw Error("Incomplete");
      const n=Number(t);if(!Number.isFinite(n))throw Error("Invalid number");return n;
    }
    function mul(){let v=primary();while(["*","/","%"].includes(tokens[pos])){const op=tokens[pos++],b=primary();if((op==="/"||op==="%")&&b===0)throw Error("Cannot divide by zero");v=op==="*"?v*b:op==="/"?v/b:v%b;}return v;}
    function add(){let v=mul();while(["+","-"].includes(tokens[pos])){const op=tokens[pos++],b=mul();v=op==="+"?v+b:v-b;}return v;}
    const value=add();if(pos!==tokens.length||!Number.isFinite(value))throw Error("Invalid calculation");return Number(value.toPrecision(12));
  }
  modalContent.querySelectorAll("[data-key]").forEach(b=>b.addEventListener("click",()=>{
    const k=b.dataset.key;
    if(k==="C") expression="";
    else if(k==="⌫") expression=expression.slice(0,-1);
    else if(k==="±"){if(expression) expression=expression.startsWith("-")?expression.slice(1):"-"+expression;}
    else if(k==="="){try{expression=String(calculate(expression));}catch(e){toast(e.message);expression="";}}
    else expression += ({ "×":"×","÷":"÷","−":"−" }[k]||k);
    render();
  }));
}

function notesTool() {
  openModal("Notes", `
    <div class="field"><label for="noteTitle">Title</label><input id="noteTitle" maxlength="70" placeholder="e.g. Shopping list"></div>
    <div class="field"><label for="noteBody">Your note</label><textarea id="noteBody" maxlength="5000" placeholder="Write something..."></textarea></div>
    <button class="btn" id="saveNote">Save note</button>
    <div class="note-list" id="noteList"></div>
    <p class="muted">Notes are saved only in this browser on this device. Clearing browser data may remove them.</p>`);
  const read=()=>{try{return JSON.parse(localStorage.getItem("st-notes")||"[]");}catch{return[];}};
  const render=()=>{
    const list=$("noteList"); const notes=read();
    list.innerHTML=notes.length?notes.map((n,i)=>`<article class="note-item"><strong>${escapeHTML(n.title||"Untitled")}</strong><p>${escapeHTML(n.body)}</p><small class="muted">${new Date(n.time).toLocaleString()}</small><div style="margin-top:9px"><button class="btn secondary" data-edit="${i}">Edit</button><button class="btn danger" data-delete="${i}">Delete</button></div></article>`).join(""):`<p class="muted">No notes saved yet.</p>`;
    list.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>{const a=read();a.splice(+b.dataset.delete,1);localStorage.setItem("st-notes",JSON.stringify(a));render();toast("Note deleted");});
    list.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>{const n=read()[+b.dataset.edit];$("noteTitle").value=n.title;$("noteBody").value=n.body;$("saveNote").dataset.edit=b.dataset.edit;$("saveNote").textContent="Update note";});
  };
  $("saveNote").onclick=()=>{
    const title=$("noteTitle").value.trim(),body=$("noteBody").value.trim();
    if(!body){toast("Write a note first");return;}
    const a=read(),edit=$("saveNote").dataset.edit;
    const item={title:title||"Untitled",body,time:Date.now()};
    if(edit!==undefined){a[+edit]=item;delete $("saveNote").dataset.edit;}else a.unshift(item);
    localStorage.setItem("st-notes",JSON.stringify(a));$("noteTitle").value="";$("noteBody").value="";$("saveNote").textContent="Save note";render();toast("Note saved");
  };
  render();
}

function converterTool() {
  openModal("Unit converter", `
    <div class="field"><label for="convType">Conversion type</label><select id="convType"><option value="length">Length</option><option value="weight">Weight</option><option value="temperature">Temperature</option></select></div>
    <div class="row"><div class="field"><label for="convValue">Value</label><input id="convValue" type="number" value="1" step="any"></div><div class="field"><label for="convFrom">From</label><select id="convFrom"></select></div><div class="field"><label for="convTo">To</label><select id="convTo"></select></div></div>
    <button class="btn" id="convertBtn">Convert</button><div class="result" id="convResult">Result will appear here.</div>`);
  const units={
    length:{Meter:1,Kilometer:1000,Centimeter:.01,Millimeter:.001,Mile:1609.344,Foot:.3048,Inch:.0254},
    weight:{Kilogram:1,Gram:.001,Milligram:.000001,Pound:.45359237,Ounce:.028349523125},
    temperature:{Celsius:"C",Fahrenheit:"F",Kelvin:"K"}
  };
  function fill(){
    const type=$("convType").value, names=Object.keys(units[type]);
    $("convFrom").innerHTML=names.map(x=>`<option>${x}</option>`).join("");
    $("convTo").innerHTML=names.map(x=>`<option>${x}</option>`).join("");
    $("convTo").selectedIndex=Math.min(1,names.length-1);
  }
  $("convType").onchange=fill;fill();
  $("convertBtn").onclick=()=>{
    const type=$("convType").value,from=$("convFrom").value,to=$("convTo").value,v=Number($("convValue").value);
    if(!Number.isFinite(v)){$("convResult").textContent="Enter a valid number.";return;}
    let out;
    if(type==="temperature"){
      let c=from==="Celsius"?v:from==="Fahrenheit"?(v-32)*5/9:v-273.15;
      out=to==="Celsius"?c:to==="Fahrenheit"?c*9/5+32:c+273.15;
    }else out=v*units[type][from]/units[type][to];
    $("convResult").innerHTML=`<span class="muted">${escapeHTML(from)} → ${escapeHTML(to)}</span><div class="big-result">${Number(out.toPrecision(10))} <small>${escapeHTML(to)}</small></div>`;
  };
}

function passwordTool() {
  openModal("Password generator", `
    <div class="field"><label for="passLength">Password length: <b id="passLenLabel">16</b></label><input id="passLength" type="range" min="8" max="64" value="16"></div>
    <label class="checkline"><input id="passUpper" type="checkbox" checked> Uppercase letters (A-Z)</label>
    <label class="checkline"><input id="passLower" type="checkbox" checked> Lowercase letters (a-z)</label>
    <label class="checkline"><input id="passNumber" type="checkbox" checked> Numbers (0-9)</label>
    <label class="checkline"><input id="passSymbol" type="checkbox" checked> Symbols (!@#...)</label>
    <button class="btn" id="generatePass">Generate password</button>
    <div class="result"><div id="passResult" class="big-result" style="font-size:18px">Tap Generate</div><button class="btn secondary" id="copyPass" style="margin-top:12px">Copy</button></div>`);
  $("passLength").oninput=()=>$("passLenLabel").textContent=$("passLength").value;
  $("generatePass").onclick=()=>{
    let chars="",sets=[];
    if($("passUpper").checked)sets.push("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
    if($("passLower").checked)sets.push("abcdefghijklmnopqrstuvwxyz");
    if($("passNumber").checked)sets.push("0123456789");
    if($("passSymbol").checked)sets.push("!@#$%^&*()-_=+[]{}?");
    if(!sets.length){toast("Select at least one character type");return;}
    chars=sets.join("");const length=+$("passLength").value;
    const bytes=new Uint32Array(length);crypto.getRandomValues(bytes);
    let out=sets.map(s=>s[bytes[sets.indexOf(s)]%s.length]);
    for(let i=out.length;i<length;i++)out.push(chars[bytes[i]%chars.length]);
    for(let i=out.length-1;i>0;i--){const j=bytes[i]% (i+1);[out[i],out[j]]=[out[j],out[i]];}
    $("passResult").textContent=out.join("");
  };
  $("copyPass").onclick=()=>copyText($("passResult").textContent);
}

function percentageTool() {
  openModal("Percentage calculator", `
    <div class="field"><label>What is X% of Y?</label><div class="row"><input id="pctX" type="number" placeholder="X"><input id="pctY" type="number" placeholder="Y"></div><button class="btn" id="pctOf">Calculate</button><div class="result" id="pctOfResult">Result</div></div>
    <hr style="border-color:var(--line);margin:20px 0">
    <div class="field"><label>Discount price</label><div class="row"><input id="price" type="number" placeholder="Original price"><input id="discount" type="number" placeholder="Discount %"></div><button class="btn" id="discountBtn">Calculate discount</button><div class="result" id="discountResult">Result</div></div>`);
  $("pctOf").onclick=()=>{
    const x=+$("pctX").value,y=+$("pctY").value;
    $("pctOfResult").textContent=$("pctX").value===""||$("pctY").value===""?"Enter both values":`${x}% of ${y} = ${(x*y/100).toFixed(4).replace(/\.?0+$/,"")}`;
  };
  $("discountBtn").onclick=()=>{
    const p=+$("price").value,d=+$("discount").value;
    if($("price").value===""||$("discount").value===""||d<0||d>100){$("discountResult").textContent="Enter a valid price and discount (0–100%).";return;}
    $("discountResult").textContent=`You save ${(p*d/100).toFixed(2)}. Final price: ${(p-p*d/100).toFixed(2)}`;
  };
}

function stopwatchTool() {
  openModal("Stopwatch & timer", `
    <div class="result" style="text-align:center"><div class="eyebrow">STOPWATCH</div><div class="big-result" id="swDisplay">00:00.0</div><div class="row" style="margin-top:15px"><button class="btn" id="swStart">Start</button><button class="btn secondary" id="swReset">Reset</button></div></div>
    <div class="field" style="margin-top:22px"><label>Countdown timer (minutes)</label><div class="row"><input id="timerMinutes" type="number" min="1" max="999" value="5"><button class="btn" id="timerStart">Start timer</button></div><div class="result big-result" id="timerDisplay">05:00</div><button class="btn secondary" id="timerStop" style="margin-top:10px">Stop timer</button></div>`);
  let swStart=null,swElapsed=0,swInterval=null,timerEnd=null,timerInterval=null;
  const fmt=ms=>{const t=Math.floor(ms/100);return `${String(Math.floor(t/600)).padStart(2,"0")}:${String(Math.floor(t/10)%60).padStart(2,"0")}.${t%10}`;};
  $("swStart").onclick=()=>{
    if(swInterval){clearInterval(swInterval);swInterval=null;$("swStart").textContent="Resume";swElapsed+=Date.now()-swStart;}
    else{swStart=Date.now();$("swStart").textContent="Pause";swInterval=setInterval(()=>$("swDisplay").textContent=fmt(swElapsed+Date.now()-swStart),100);}
  };
  $("swReset").onclick=()=>{clearInterval(swInterval);swInterval=null;swElapsed=0;$("swDisplay").textContent="00:00.0";$("swStart").textContent="Start";};
  $("timerStart").onclick=()=>{
    clearInterval(timerInterval);const m=+$("timerMinutes").value;if(!m||m<1){toast("Enter minutes greater than zero");return;}
    timerEnd=Date.now()+m*60000;
    const tick=()=>{const left=Math.max(0,timerEnd-Date.now());$("timerDisplay").textContent=`${String(Math.floor(left/60000)).padStart(2,"0")}:${String(Math.floor(left/1000)%60).padStart(2,"0")}`;if(!left){clearInterval(timerInterval);timerInterval=null;toast("Timer finished!");}};
    tick();timerInterval=setInterval(tick,250);
  };
  $("timerStop").onclick=()=>{clearInterval(timerInterval);timerInterval=null;};
  activeCleanup=()=>{clearInterval(swInterval);clearInterval(timerInterval);};
}

function dateTool() {
  openModal("Date calculator", `
    <div class="field"><label for="dateStart">Start date</label><input id="dateStart" type="date"></div>
    <div class="field"><label for="dateEnd">End date</label><input id="dateEnd" type="date"></div>
    <button class="btn" id="dateCalc">Calculate days</button><div class="result" id="dateResult">Choose two dates.</div>
    <hr style="border-color:var(--line);margin:20px 0">
    <div class="field"><label for="addDate">Start date</label><input id="addDate" type="date"></div>
    <div class="field"><label for="addDays">Add or subtract days</label><input id="addDays" type="number" value="30"></div>
    <button class="btn" id="addDateBtn">Find new date</button><div class="result" id="addDateResult">Result</div>`);
  const today=new Date().toISOString().slice(0,10);$("dateStart").value=today;$("dateEnd").value=today;$("addDate").value=today;
  $("dateCalc").onclick=()=>{
    if(!$("dateStart").value||!$("dateEnd").value){toast("Choose both dates");return;}
    const a=new Date($("dateStart").value+"T00:00:00Z"),b=new Date($("dateEnd").value+"T00:00:00Z");
    $("dateResult").textContent=`${Math.round(Math.abs(b-a)/86400000)} days between the dates.`;
  };
  $("addDateBtn").onclick=()=>{
    if(!$("addDate").value){toast("Choose a start date");return;}
    const d=new Date($("addDate").value+"T00:00:00");d.setDate(d.getDate()+Number($("addDays").value));
    $("addDateResult").textContent=d.toLocaleDateString(undefined,{year:"numeric",month:"long",day:"numeric"});
  };
}

function imageTool() {
  openModal("Image resize & compress", `
    <div class="field"><label for="imageFile">Choose an image</label><input id="imageFile" type="file" accept="image/*"></div>
    <div id="imagePreview"></div>
    <div class="row"><div class="field"><label for="imgWidth">Width (px)</label><input id="imgWidth" type="number" min="1" max="6000" placeholder="Original"></div><div class="field"><label for="imgHeight">Height (px)</label><input id="imgHeight" type="number" min="1" max="6000" placeholder="Original"></div></div>
    <div class="field"><label for="imgQuality">JPEG quality: <span id="qualityLabel">80%</span></label><input id="imgQuality" type="range" min="10" max="100" value="80"></div>
    <button class="btn" id="processImage" disabled>Resize & compress</button><a id="downloadImage" class="btn secondary" hidden style="display:inline-block;text-decoration:none;margin-top:12px">Download image</a>
    <p class="muted">Image processing happens locally in your browser. Transparent images are exported as JPEG with a white background.</p>`);
  let image=null, url=null;
  $("imageFile").onchange=()=>{
    const file=$("imageFile").files[0];if(!file)return;
    if(!file.type.startsWith("image/")){toast("Choose an image file");return;}
    const reader=new FileReader();reader.onload=()=>{
      image=new Image();image.onload=()=>{
        $("imgWidth").value=image.naturalWidth;$("imgHeight").value=image.naturalHeight;
        $("imagePreview").innerHTML=`<img src="${reader.result}" alt="Preview" style="max-width:100%;max-height:180px;border-radius:12px">`;
        $("processImage").disabled=false;
      };image.src=reader.result;
    };reader.readAsDataURL(file);
  };
  $("imgQuality").oninput=()=>$("qualityLabel").textContent=$("imgQuality").value+"%";
  $("processImage").onclick=()=>{
    if(!image)return;
    const w=Math.min(6000,Math.max(1,Number($("imgWidth").value)||image.naturalWidth));
    const h=Math.min(6000,Math.max(1,Number($("imgHeight").value)||image.naturalHeight));
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);ctx.drawImage(image,0,0,w,h);
    canvas.toBlob(blob=>{
      if(!blob){toast("Could not process image");return;}
      if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);
      const link=$("downloadImage");link.href=url;link.download="smart-toolbox-image.jpg";link.hidden=false;link.textContent=`Download JPG (${Math.round(blob.size/1024)} KB)`;
      toast("Image ready to download");
    },"image/jpeg",Number($("imgQuality").value)/100);
  };
  activeCleanup=()=>{if(url)URL.revokeObjectURL(url);};
}

async function qrTool() {
  openModal("QR scanner", `
    <p class="muted">Allow camera access to scan a QR code. Camera access requires HTTPS and a supported browser.</p>
    <video id="qrVideo" class="video-box" playsinline></video>
    <div class="row" style="margin-top:12px"><button class="btn" id="startScan">Start camera</button><button class="btn secondary" id="stopScan">Stop</button></div>
    <div class="field" style="margin-top:15px"><label for="qrFile">Or scan an image</label><input id="qrFile" type="file" accept="image/*"></div>
    <div class="result" id="qrResult">Scan result will appear here.</div>
    <button class="btn secondary" id="copyQR" style="margin-top:10px">Copy result</button>`);
  let stream=null,raf=null,detector=null,stopped=false;
  const video=$("qrVideo"),result=$("qrResult");
  async function stop(){stopped=true;if(raf)cancelAnimationFrame(raf);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;}
  $("startScan").onclick=async()=>{
    try{
      if(!("BarcodeDetector" in window)){toast("QR camera scanning is not supported in this browser. Try scanning an image or use a supported browser.");return;}
      detector=new BarcodeDetector({formats:["qr_code"]});
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false});
      stopped=false;video.srcObject=stream;await video.play();
      const scan=async()=>{if(stopped)return;try{const codes=await detector.detect(video);if(codes.length){result.textContent=codes[0].rawValue;toast("QR code detected");await stop();return;}}catch{}raf=requestAnimationFrame(scan);};
      scan();
    }catch(e){toast("Camera unavailable: "+e.message);}
  };
  $("stopScan").onclick=stop;
  $("qrFile").onchange=async()=>{
    const file=$("qrFile").files[0];if(!file)return;
    if(!("BarcodeDetector" in window)){toast("Image QR scanning is not supported in this browser.");return;}
    try{detector=new BarcodeDetector({formats:["qr_code"]});const bitmap=await createImageBitmap(file);const codes=await detector.detect(bitmap);result.textContent=codes.length?codes[0].rawValue:"No QR code found.";}catch(e){toast("Could not scan this image");}
  };
  $("copyQR").onclick=()=>copyText(result.textContent);
  activeCleanup=stop;
}

async function flashlightTool() {
  openModal("Flashlight", `
    <div class="result" style="text-align:center;padding:28px"><div style="font-size:65px">🔦</div><h3>Camera torch</h3><p class="muted">Torch control is available only on some phones and browsers. It may not work in every browser.</p><button class="btn" id="torchOn">Turn on torch</button><button class="btn secondary" id="torchOff" style="margin-left:7px">Turn off</button></div>
    <p class="muted">If this does not work, use your phone's built-in Quick Settings flashlight. A normal website cannot guarantee access to the phone torch.</p>`);
  let stream=null,track=null;
  async function turnOff(){if(track){try{await track.applyConstraints({advanced:[{torch:false}]});}catch{} }if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;track=null;}}
  $("torchOn").onclick=async()=>{
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw Error("Camera access is unavailable");
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false});
      track=stream.getVideoTracks()[0];
      if(!track.getCapabilities?.().torch)throw Error("This browser or phone does not expose torch control");
      await track.applyConstraints({advanced:[{torch:true}]});toast("Torch enabled");
    }catch(e){await turnOff();toast(e.message);}
  };
  $("torchOff").onclick=async()=>{await turnOff();toast("Torch stopped");};
  activeCleanup=turnOff;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
async function copyText(text) {
  try{await navigator.clipboard.writeText(text);toast("Copied to clipboard");}
  catch{const ta=document.createElement("textarea");ta.value=text;document.body.appendChild(ta);ta.select();document.execCommand("copy");ta.remove();toast("Copied");}
}

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(()=>{}));
}
