(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const slides = Array.from(document.querySelectorAll("#slides .slide"));
  const recap = $("recap");
  const shareTypes = [
    {key:"year",name:"年間まとめ"},
    {key:"friends",name:"交流まとめ"},
    {key:"rank",name:"ランキング"},
    {key:"style",name:"タイプ診断"}
  ];
  if (!recap || !slides.length || $("myxCardExportPanel")) return;
  let busy = false;

  const style = document.createElement("style");
  style.id = "myxCardExportStyle";
  style.textContent = [
    ".myx-card-export{display:grid;gap:9px;margin:14px 0 20px;padding:15px;border:1px solid #ffffff24;border-radius:17px;background:#ffffff08}",
    ".myx-card-export h3{margin:0;font-size:14px;color:#fff}",
    ".myx-card-export p{margin:0;color:#cfc4e8;font-size:11px;line-height:1.7}",
    ".myx-card-export .myx-card-buttons{display:grid;grid-template-columns:1fr 1fr;gap:9px}",
    ".myx-card-export button{border:0;border-radius:12px;padding:13px 12px;font-weight:900;font-size:12px;cursor:pointer;min-height:46px}",
    ".myx-card-export .myx-card-all{background:#f8eb68;color:#291d35}",
    ".myx-card-export .myx-card-current{background:#68e9ec;color:#10212b}",
    ".myx-card-export .myx-card-xset{background:#b9a1ff;color:#241a3b}",
    ".myx-card-export .myx-card-post{background:#ffffff1a;color:#fff;border:1px solid #ffffff40}",
    ".myx-card-export button:disabled{opacity:.55;cursor:wait}",
    ".myx-card-export .myx-card-status{min-height:16px;color:#a9f1d2;overflow-wrap:anywhere}",
    "@media(max-width:520px){.myx-card-export{padding:12px}.myx-card-export .myx-card-buttons{grid-template-columns:1fr}}",
    ".myx-card-one{position:absolute;right:14px;bottom:14px;z-index:10;border:1px solid #ffffff70;border-radius:99px;padding:8px 11px;background:#1b1730d9;color:#fff;font-size:11px;font-weight:900;cursor:pointer;box-shadow:0 4px 15px #0003}",
    ".myx-card-one:disabled{opacity:.55}"
  ].join("");
  document.head.append(style);

  const panel = document.createElement("section");
  panel.id = "myxCardExportPanel";
  panel.className = "myx-card-export";
  panel.innerHTML =
    '<h3>🖼️ カード画像を保存</h3>' +
    '<p>振り返り17枚はX投稿用セットとして保存できます。Xは1投稿に写真・動画を最大20件添付できるため、17枚を1つの投稿にまとめられます。共有用4種類を含む全21枚の保存もできます。</p>' +
    '<div class="myx-card-buttons">' +
      '<button type="button" class="myx-card-current" id="myxSaveCurrentCard">このカードをPNG保存</button>' +
      '<button type="button" class="myx-card-xset" id="myxSaveXSet">𝕏 X投稿用17枚セットを保存</button>' +
      '<button type="button" class="myx-card-post" id="myxOpenXPost">投稿文を入れてXを開く</button>' +
      '<button type="button" class="myx-card-all" id="myxSaveAllCards">📦 全21枚をまとめて保存</button>' +
    '</div>' +
    '<p class="myx-card-status" id="myxCardExportStatus" role="status" aria-live="polite"></p>';

  const slideNav = recap.querySelector(".slide-nav");
  if (slideNav) slideNav.insertAdjacentElement("afterend", panel);
  else recap.insertBefore(panel, recap.firstChild);

  const currentBtn = $("myxSaveCurrentCard");
  const allBtn = $("myxSaveAllCards");
  const xSetBtn = $("myxSaveXSet");
  const openXBtn = $("myxOpenXPost");
  const status = $("myxCardExportStatus");
  const typeLabel = Object.fromEntries(shareTypes.map(x => [x.key,x.name]));

  function safeName(value) {
    return String(value || "my-account").replace(/[^a-z0-9_-]/gi,"_").slice(0,32) || "my-account";
  }
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function canvasBlob(canvas) {
    return new Promise((resolve,reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG画像を作成できませんでした。")),"image/png");
    });
  }
  function loadRenderer() {
    if (window.html2canvas) return Promise.resolve(window.html2canvas);
    if (window.__myxHtml2CanvasPromise) return window.__myxHtml2CanvasPromise;
    window.__myxHtml2CanvasPromise = new Promise((resolve,reject) => {
      const urls = [
        "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js",
        "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"
      ];
      const attempt = index => {
        const tag = document.createElement("script");
        tag.src = urls[index];
        tag.crossOrigin = "anonymous";
        tag.referrerPolicy = "no-referrer";
        tag.onload = () => window.html2canvas
          ? resolve(window.html2canvas)
          : (index + 1 < urls.length ? attempt(index + 1) : reject(new Error("画像変換ライブラリを読み込めませんでした。")));
        tag.onerror = () => {
          tag.remove();
          if(index + 1 < urls.length) attempt(index + 1);
          else { window.__myxHtml2CanvasPromise = null; reject(new Error("画像変換ライブラリを読み込めませんでした。通信状態を確認してね。")); }
        };
        document.head.append(tag);
      };
      attempt(0);
    });
    return window.__myxHtml2CanvasPromise;
  }
  const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  async function captureSlide(slide) {
    const renderer = await loadRenderer();
    const oldActive = slides.map(el => el.classList.contains("active"));
    const oldAnimation = slide.style.animation;
    const oldScroll = window.scrollY;
    const buttons = Array.from(slide.querySelectorAll(".myx-card-one"));
    const oldVisibility = buttons.map(el => el.style.visibility);
    try {
      slides.forEach(el => el.classList.remove("active"));
      slide.classList.add("active");
      slide.style.animation = "none";
      buttons.forEach(el => el.style.visibility = "hidden");
      await frame();
      const rect = slide.getBoundingClientRect();
      const width = Math.max(1,Math.round(rect.width || slide.offsetWidth));
      const scale = Math.max(1,Math.min(2.5,1080/width));
      const canvas = await renderer(slide,{
        backgroundColor:null,
        scale,
        width,
        height:Math.max(slide.scrollHeight,slide.offsetHeight),
        windowWidth:Math.max(document.documentElement.clientWidth,width),
        windowHeight:Math.max(document.documentElement.clientHeight,slide.scrollHeight),
        scrollX:0,
        scrollY:0,
        useCORS:false,
        allowTaint:false,
        logging:false
      });
      return await canvasBlob(canvas);
    } finally {
      slides.forEach((el,i) => el.classList.toggle("active",oldActive[i]));
      slide.style.animation = oldAnimation;
      buttons.forEach((el,i) => el.style.visibility = oldVisibility[i]);
      window.scrollTo({top:oldScroll,behavior:"auto"});
    }
  }

  function u16(view,offset,value){view.setUint16(offset,value,true);}
  function u32(view,offset,value){view.setUint32(offset,value>>>0,true);}
  function utf8(str){return new TextEncoder().encode(str);}
  function crc32(bytes){
    let c=0xffffffff;
    for(const b of bytes){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}
    return (c^0xffffffff)>>>0;
  }
  async function makeZip(files) {
    if(files.length>65535)throw new Error("画像の枚数が多すぎます。");
    const localParts=[],centralParts=[];
    let localOffset=0,centralSize=0;
    const now=new Date();
    const dosTime=(now.getHours()<<11)|(now.getMinutes()<<5)|(Math.floor(now.getSeconds()/2));
    const dosDate=((Math.max(1980,now.getFullYear())-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();

    for(const file of files){
      const name=utf8(file.name);
      const bytes=new Uint8Array(await file.blob.arrayBuffer());
      if(bytes.length>0xffffffff)throw new Error("1枚の画像がZIPの上限を超えています。");
      const crc=crc32(bytes);
      const local=new Uint8Array(30+name.length);
      const lv=new DataView(local.buffer);
      u32(lv,0,0x04034b50);u16(lv,4,20);u16(lv,6,0x0800);u16(lv,8,0);
      u16(lv,10,dosTime);u16(lv,12,dosDate);u32(lv,14,crc);
      u32(lv,18,bytes.length);u32(lv,22,bytes.length);
      u16(lv,26,name.length);u16(lv,28,0);local.set(name,30);
      localParts.push(local,bytes);

      const central=new Uint8Array(46+name.length);
      const cv=new DataView(central.buffer);
      u32(cv,0,0x02014b50);u16(cv,4,20);u16(cv,6,20);u16(cv,8,0x0800);u16(cv,10,0);
      u16(cv,12,dosTime);u16(cv,14,dosDate);u32(cv,16,crc);
      u32(cv,20,bytes.length);u32(cv,24,bytes.length);
      u16(cv,28,name.length);u16(cv,30,0);u16(cv,32,0);u16(cv,34,0);
      u16(cv,36,0);u32(cv,38,0);u32(cv,42,localOffset);central.set(name,46);
      centralParts.push(central);
      localOffset+=local.length+bytes.length;
      centralSize+=central.length;
      if(localOffset>0xffffffff||centralSize>0xffffffff)throw new Error("保存する画像が大きすぎます。複数回に分けて保存してください。");
    }
    const end=new Uint8Array(22),ev=new DataView(end.buffer);
    u32(ev,0,0x06054b50);u16(ev,4,0);u16(ev,6,0);
    u16(ev,8,files.length);u16(ev,10,files.length);
    u32(ev,12,centralSize);u32(ev,16,localOffset);u16(ev,20,0);
    return new Blob([...localParts,...centralParts,end],{type:"application/zip"});
  }

  function getCurrentSlide() {
    return slides.find(el => el.classList.contains("active")) || slides[0];
  }
  function slideFilename(slide,index) {
    const title = (slide.querySelector("h2")?.textContent || "").replace(/\s+/g," ").trim();
    return "MY-X-2026-slide-" + String(index+1).padStart(2,"0") + (title ? "-" + safeName(title) : "") + ".png";
  }

  currentBtn.addEventListener("click",async() => {
    if(busy)return;
    if(!document.querySelector("#recap.active")){status.textContent="先にアーカイブを読み込んでまとめを作成してね。";return;}
    const slide=getCurrentSlide();
    const index=slides.indexOf(slide);
    busy=true;currentBtn.disabled=true;allBtn.disabled=true;
    status.textContent="表示中のカードを画像にしています…";
    try{
      const blob=await captureSlide(slide);
      downloadBlob(blob,slideFilename(slide,index));
      status.textContent="カード "+(index+1)+" 枚目のPNGを保存しました。";
    }catch(err){status.textContent=err?.message||"画像を保存できませんでした。";}
    finally{busy=false;currentBtn.disabled=false;allBtn.disabled=false;}
  });

  slides.forEach((slide,index) => {
    const one=document.createElement("button");
    one.type="button";
    one.className="myx-card-one";
    one.textContent="📥 このカードを保存";
    one.setAttribute("aria-label","カード "+(index+1)+" をPNG画像で保存");
    one.addEventListener("click",async(event) => {
      event.stopPropagation();
      if(busy)return;
      busy=true;currentBtn.disabled=true;allBtn.disabled=true;
      status.textContent="カード "+(index+1)+" を画像にしています…";
      try{
        const blob=await captureSlide(slide);
        downloadBlob(blob,slideFilename(slide,index));
        status.textContent="カード "+(index+1)+" 枚目のPNGを保存しました。";
      }catch(err){status.textContent=err?.message||"画像を保存できませんでした。";}
      finally{busy=false;currentBtn.disabled=false;allBtn.disabled=false;}
    });
    slide.append(one);
  });

  xSetBtn.addEventListener("click",async() => {
    if(busy)return;
    if(!document.querySelector("#recap.active")){status.textContent="先にアーカイブを読み込んでまとめを作成してね。";return;}
    busy=true;xSetBtn.disabled=true;currentBtn.disabled=true;allBtn.disabled=true;
    const files=[];
    try{
      for(let i=0;i<slides.length;i++){
        status.textContent="X投稿用カードを作成中… "+(i+1)+"/"+slides.length;
        const blob=await captureSlide(slides[i]);
        files.push({name:slideFilename(slides[i],i),blob});
      }
      status.textContent="17枚のカードをZIPにまとめています…";
      const zip=await makeZip(files);
      downloadBlob(zip,"MY-X-2026-X-post-17-cards.zip");
      status.textContent="完了！17枚のPNGを保存しました。ZIPを解凍してXで画像を17枚選択してね。";
    }catch(err){
      status.textContent=err?.message||"X投稿用画像を保存できませんでした。";
    }finally{
      busy=false;xSetBtn.disabled=false;currentBtn.disabled=false;allBtn.disabled=false;
    }
  });

  openXBtn.addEventListener("click",() => {
    if(!document.querySelector("#recap.active")){status.textContent="先にアーカイブを読み込んでまとめを作成してね。";return;}
    const caption="MY X 2026の年間まとめを作りました！✨\n全17枚で、2026年の投稿や活動を振り返ります。\n#MYX2026";
    window.open("https://x.com/intent/post?text="+encodeURIComponent(caption),"_blank","noopener,noreferrer");
    status.textContent="Xの投稿画面を開きました。17枚セットを解凍して画像を添付してね。";
  });

  allBtn.addEventListener("click",async() => {
    if(busy)return;
    if(!document.querySelector("#recap.active")){status.textContent="先にアーカイブを読み込んでまとめを作成してね。";return;}
    if(!window.MYX2026 || typeof window.MYX2026.drawShareCard!=="function"){
      status.textContent="共有画像の準備ができていません。ページを再読み込みしてね。";
      return;
    }
    const showNames = !!$("shareNames")?.checked || !!$("shareOwnName")?.checked;
    if(showNames && !window.confirm("共有画像に自分または交流相手のユーザー名が表示される設定です。そのまま保存しますか？")) return;
    busy=true;allBtn.disabled=true;currentBtn.disabled=true;
    const files=[];
    try{
      const total=slides.length+shareTypes.length;
      for(let i=0;i<slides.length;i++){
        status.textContent="振り返りカードを作成中… "+(i+1)+"/"+total;
        const blob=await captureSlide(slides[i]);
        files.push({name:"slides/"+slideFilename(slides[i],i),blob});
      }
      for(let i=0;i<shareTypes.length;i++){
        const type=shareTypes[i];
        status.textContent="共有画像を作成中… "+(slides.length+i+1)+"/"+total;
        const canvas=window.MYX2026.drawShareCard(type.key);
        if(!canvas)throw new Error(typeLabel[type.key]+"の画像を作れませんでした。");
        files.push({name:"share-cards/"+type.key+".png",blob:await canvasBlob(canvas)});
      }
      status.textContent="21枚の画像をZIPにまとめています…";
      const zip=await makeZip(files);
      downloadBlob(zip,"MY-X-2026-all-cards.zip");
      status.textContent="完了！振り返り "+slides.length+"枚＋共有画像 "+shareTypes.length+"種類を保存しました。";
    }catch(err){
      status.textContent=err?.message||"一括保存に失敗しました。1枚ずつ保存してみてね。";
    }finally{
      busy=false;allBtn.disabled=false;currentBtn.disabled=false;
    }
  });

  document.documentElement.dataset.myxCardExport="ready";
})();