/**
 * 台北市即時雨量監控系統 - 科技化儀表板版
 * 核心技術：p5.js, Mappa.js, Leaflet, OpenData API
 */

// 系統狀態與資料存儲
let rainMap;
let rainCanvas;
let mergedData = [];   // 已定位的測站資料 (原本的圈圈)
let rawStations = [];  // 所有的原始資料 (側邊數據)
let isLoading = true;
let errorMessage = "";
let updateTime = "";

// UI 狀態與位置
let showPanel = true;
let showLegend = true;
let panelPos = { x: 0, y: 10 };
let legendPos = { x: 0, y: 0 };
let dragOffset = { x: 0, y: 0 };
let draggingTarget = null; // 'panel' 或 'legend'

const mappa = new Mappa('Leaflet');

// 地圖參數：改用常見的淺色 OpenStreetMap 風格
const mapConfig = {
  lat: 25.07, lng: 121.56, zoom: 12,
  style: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
};

// ── 座標庫（CWA 代碼 + wic.gov.taipei 全區站名）─────
const COORDS = {
  // CWA 官方站碼
  "C0AC70":{"n":"信義",    "lo":121.5646,  "la":25.037823},
  "C0A9F0":{"n":"內湖",    "lo":121.57545, "la":25.079422},
  "C0AH70":{"n":"松山CWA", "lo":121.55042, "la":25.04871 },
  "C0A9E0":{"n":"士林",    "lo":121.50302, "la":25.090254},
  "C0A9C0":{"n":"大安",    "lo":121.51665, "la":25.042333},
  "C0A9A0":{"n":"大同",    "lo":121.5106,  "la":25.0632  },
  "C0AD40":{"n":"石牌",    "lo":121.515,   "la":25.113   },
  "C0AC40":{"n":"大屯山",  "lo":121.529,   "la":25.173   },
  "C0AC60":{"n":"文山CWA", "lo":121.559,   "la":24.999   },
  "C0ACA0":{"n":"大直",    "lo":121.549,   "la":25.077   },
  "C0AD30":{"n":"貓空CWA", "lo":121.586,   "la":24.978   },
  "C0AI00":{"n":"竹子湖",  "lo":121.543,   "la":25.162   },
  "C0A9B0":{"n":"中山CWA", "lo":121.538,   "la":25.057   },
  "C0A9G0":{"n":"南港CWA", "lo":121.599,   "la":25.053   },
  "C0A990":{"n":"萬華CWA", "lo":121.508,   "la":25.030   },
  "C0AD00":{"n":"天母CWA", "lo":121.517,   "la":25.133   },
  "C0AD10":{"n":"菁山",    "lo":121.573,   "la":25.117   },
  "C0AD20":{"n":"擎天崗",  "lo":121.589,   "la":25.117   },
  "C0AD50":{"n":"鞍部",    "lo":121.533,   "la":25.183   },
  "C0AD60":{"n":"坪頂",    "lo":121.560,   "la":25.193   },
  "C0AD70":{"n":"風櫃嘴",  "lo":121.602,   "la":25.150   },
  "C0AD80":{"n":"福德CWA", "lo":121.590,   "la":25.010   },
  "C0AD90":{"n":"指南CWA", "lo":121.560,   "la":24.980   },
  // 北投區
  "北投":     {"lo":121.502,"la":25.132}, "北投國小":{"lo":121.5005,"la":25.1321},
  "北投國中": {"lo":121.505,"la":25.131}, "貴子坑":  {"lo":121.472,"la":25.127},
  "豬母坑":   {"lo":121.465,"la":25.115}, "關渡":    {"lo":121.448,"la":25.122},
  "湖田國小": {"lo":121.5323,"la":25.1528}, "大屯國小":{"lo":121.4925,"la":25.1741},
  "桃源國中": {"lo":121.4914,"la":25.1397}, "中洲":    {"lo":121.4608,"la":25.1235},
  "格致國中": {"lo":121.5387,"la":25.1362},
  "洲美":     {"lo":121.493,"la":25.095}, "石牌國小":{"lo":121.516,"la":25.113},
  "立農":     {"lo":121.496,"la":25.096}, "立農國小":{"lo":121.496,"la":25.097},
  "大業":     {"lo":121.502,"la":25.119}, "桃源":    {"lo":121.509,"la":25.137},
  "桃源國小": {"lo":121.510,"la":25.137}, "復興":    {"lo":121.506,"la":25.127},
  "文化國小": {"lo":121.508,"la":25.129}, "福興":    {"lo":121.498,"la":25.105},
  // 士林區
  "士林":     {"lo":121.503,"la":25.090}, "天母":    {"lo":121.517,"la":25.133},
  "百拉卡":   {"lo":121.543,"la":25.173}, "雙溪":    {"lo":121.568,"la":25.135},
  "菁山":     {"lo":121.573,"la":25.117}, "擎天崗":  {"lo":121.589,"la":25.117},
  "陽明高中": {"lo":121.5148,"la":25.0945}, "平等國小":{"lo":121.5714,"la":25.1278},
  "至善國中": {"lo":121.5489,"la":25.1014},
  "劍潭":     {"lo":121.519,"la":25.073}, "劍潭國小":{"lo":121.520,"la":25.074},
  "至善":     {"lo":121.542,"la":25.094}, "至善國小":{"lo":121.542,"la":25.094},
  "志清":     {"lo":121.526,"la":25.082}, "志清國小":{"lo":121.527,"la":25.082},
  "社子":     {"lo":121.489,"la":25.094}, "竹子湖":  {"lo":121.543,"la":25.162},
  "坪頂":     {"lo":121.560,"la":25.193}, "鞍部":    {"lo":121.533,"la":25.183},
  "風櫃嘴":   {"lo":121.602,"la":25.150}, "士林國小":{"lo":121.503,"la":25.088},
  "士林國中": {"lo":121.505,"la":25.090}, "陽明":    {"lo":121.550,"la":25.155},
  // 內湖區
  "內湖":     {"lo":121.578,"la":25.079}, "碧山":    {"lo":121.586,"la":25.090},
  "大湖":     {"lo":121.600,"la":25.073}, "白石湖":  {"lo":121.603,"la":25.109},
  "金龍":     {"lo":121.598,"la":25.083}, "南湖":    {"lo":121.582,"la":25.072},
  "南湖國小": {"lo":121.582,"la":25.071}, "南湖國中":{"lo":121.581,"la":25.074},
  "碧湖國小": {"lo":121.5878,"la":25.0811}, "東湖國小":{"lo":121.6169,"la":25.0689},
  "瑠公國中": {"lo":121.5847,"la":25.0372},
  "瑞光":     {"lo":121.566,"la":25.079}, "瑞光國小":{"lo":121.566,"la":25.079},
  "大直":     {"lo":121.549,"la":25.077}, "成功高中":{"lo":121.567,"la":25.067},
  "內湖國小": {"lo":121.571,"la":25.081}, "內湖國中":{"lo":121.582,"la":25.074},
  "麗山":     {"lo":121.591,"la":25.081}, "麗山國小":{"lo":121.591,"la":25.081},
  "麗山高中": {"lo":121.591,"la":25.082}, "康寧":    {"lo":121.598,"la":25.075},
  "葫洲":     {"lo":121.595,"la":25.072}, "新明":    {"lo":121.574,"la":25.085},
  // 南港區
  "南港":     {"lo":121.607,"la":25.052}, "南港高工":{"lo":121.613,"la":25.048},
  "五指山":   {"lo":121.637,"la":25.087}, "舊莊":    {"lo":121.638,"la":25.048},
  "舊莊國小": {"lo":121.6186,"la":25.0402}, "中研":    {"lo":121.622,"la":25.045},
  "研究院":   {"lo":121.620,"la":25.045}, "南港國小":{"lo":121.605,"la":25.054},
  "南港國中": {"lo":121.609,"la":25.054}, "玉成":    {"lo":121.609,"la":25.059},
  "東新":     {"lo":121.625,"la":25.049}, "重陽":    {"lo":121.612,"la":25.062},
  // 文山區
  "木柵":     {"lo":121.557,"la":24.993}, "貓空":    {"lo":121.587,"la":24.978},
  "博嘉國小": {"lo":121.5886,"la":25.0000}, "北政國中":{"lo":121.5786,"la":24.9861},
  "福德":     {"lo":121.591,"la":25.010}, "指南宮":  {"lo":121.579,"la":24.977},
  "指南":     {"lo":121.562,"la":24.980}, "深坑":    {"lo":121.619,"la":24.991},
  "景美":     {"lo":121.540,"la":24.994}, "景美國小":{"lo":121.540,"la":24.994},
  "景美女中": {"lo":121.543,"la":24.997}, "木柵國小":{"lo":121.557,"la":24.991},
  "木柵高工": {"lo":121.562,"la":24.992}, "興隆":    {"lo":121.548,"la":25.003},
  "興隆國小": {"lo":121.548,"la":25.003}, "萬芳":    {"lo":121.553,"la":25.000},
  "萬芳國小": {"lo":121.553,"la":24.999}, "政大":    {"lo":121.576,"la":24.988},
  "政治大學": {"lo":121.576,"la":24.988}, "文山":    {"lo":121.560,"la":25.001},
  "文山國小": {"lo":121.556,"la":25.005}, "景興":    {"lo":121.542,"la":25.001},
  "景興國小": {"lo":121.543,"la":25.001}, "螢橋":    {"lo":121.508,"la":25.022},
  "螢橋國小": {"lo":121.508,"la":25.022}, "秀明":    {"lo":121.560,"la":24.986},
  // 信義區
  "信義":     {"lo":121.565,"la":25.038}, "四獸山":  {"lo":121.572,"la":25.037},
  "吳興":     {"lo":121.563,"la":25.029}, "吳興國小":{"lo":121.563,"la":25.029},
  "中崙":     {"lo":121.555,"la":25.048}, "中崙國小":{"lo":121.555,"la":25.048},
  "松友":     {"lo":121.572,"la":25.043}, "信義國小":{"lo":121.563,"la":25.040},
  "西松":     {"lo":121.568,"la":25.055}, "永吉":    {"lo":121.568,"la":25.042},
  "永吉國小": {"lo":121.569,"la":25.042}, "三興":    {"lo":121.558,"la":25.024},
  "三興國小": {"lo":121.5583,"la":25.0303},
  "台灣大學(新)": {"lo":121.5397,"la":25.0175},
  // 大安區
  "大安":     {"lo":121.517,"la":25.042}, "公館":    {"lo":121.534,"la":25.017},
  "和平":     {"lo":121.522,"la":25.026}, "新生":    {"lo":121.534,"la":25.036},
  "和平國小": {"lo":121.523,"la":25.026}, "金華":    {"lo":121.534,"la":25.030},
  "金華國小": {"lo":121.534,"la":25.031}, "大安國小":{"lo":121.536,"la":25.038},
  "大安國中": {"lo":121.534,"la":25.033}, "建安":    {"lo":121.529,"la":25.036},
  "建安國小": {"lo":121.530,"la":25.037}, "長安國小":{"lo":121.5283,"la":25.0489},
  // 中正區
  "中正":     {"lo":121.518,"la":25.032}, "中正國中":{"lo":121.5201,"la":25.0336},
  "古亭":     {"lo":121.524,"la":25.020}, "古亭國小":{"lo":121.524,"la":25.019},
  "中正高中": {"lo":121.527,"la":25.020}, "南門":    {"lo":121.517,"la":25.028},
  "南門國小": {"lo":121.517,"la":25.028}, "新和":    {"lo":121.510,"la":25.028},
  "建成":     {"lo":121.513,"la":25.050}, "忠義":    {"lo":121.506,"la":25.038},
  "太平國小": {"lo":121.5111,"la":25.0610},
  // 萬華區
  "萬華":     {"lo":121.508,"la":25.030}, "萬華國中":{"lo":121.502,"la":25.030},
  "艋舺":     {"lo":121.505,"la":25.040}, "雙園":    {"lo":121.4925,"la":25.0232},
  "萬華國中": {"lo":121.4986,"la":25.0278},
  "雙園國小": {"lo":121.497,"la":25.027}, "老松":    {"lo":121.506,"la":25.040},
  "老松國小": {"lo":121.506,"la":25.040}, "西園":    {"lo":121.499,"la":25.034},
  // 松山區
  "松山":     {"lo":121.550,"la":25.049}, "健康":    {"lo":121.561,"la":25.052},
  "健康國小": {"lo":121.561,"la":25.052}, "三民":    {"lo":121.543,"la":25.058},
  "三民國小": {"lo":121.543,"la":25.058}, "松山家商":{"lo":121.556,"la":25.051},
  "松山工農": {"lo":121.552,"la":25.058}, "信義國中":{"lo":121.562,"la":25.044},
  "中崙高中": {"lo":121.556,"la":25.048}, "民族":    {"lo":121.553,"la":25.056},
  "敦化":     {"lo":121.551,"la":25.051}, "東光":    {"lo":121.566,"la":25.056},
  "民生國中": {"lo":121.5606,"la":25.0602},
  // 中山區
  "中山":     {"lo":121.538,"la":25.057}, "圓山":    {"lo":121.521,"la":25.073},
  "大龍":     {"lo":121.513,"la":25.069}, "大龍國小":{"lo":121.513,"la":25.069},
  "中山國小": {"lo":121.540,"la":25.057}, "中山國中":{"lo":121.535,"la":25.070},
  "新興":     {"lo":121.531,"la":25.058}, "長安":    {"lo":121.533,"la":25.054},
  // 大同區
  "大同":     {"lo":121.511,"la":25.063}, "民生":    {"lo":121.511,"la":25.063},
  "蓬萊":     {"lo":121.505,"la":25.062}, "蓬萊國小":{"lo":121.505,"la":25.062},
  "大龍峒":   {"lo":121.514,"la":25.069}, "延平":    {"lo":121.509,"la":25.057},
};

// 字根比對（去除學校類型後綴）
const SUFFIX_RE = /[國市立私]*(國小|國中|高中|高工|高職|商工|工商|家商|商職|女中|工農|國中小|雨量站|分校|分部)/g;

// 標準化文字（統一將「台」轉為「臺」）
function normalize(n) {
  if (!n) return "";
  return n.replace(/台/g, "臺").trim();
}

function coreOf(n) { 
  return normalize(n).replace(SUFFIX_RE, "").trim(); 
}

function findCoords(stNo, stName) {
  const sName = normalize(stName);
  const sNo = stNo ? stNo.trim() : "";

  // ① 站碼直接比對
  if (sNo && COORDS[sNo]) return COORDS[sNo];
  // ② 站名精確比對
  if (sName && COORDS[sName]) return COORDS[sName];
  
  // ③ 字根精確比對
  const core = coreOf(sName);
  if (core && COORDS[core]) return COORDS[core];

  // ④ 站名包含比對（stName 包含某個鍵名，或鍵名包含 stName）
  for (const key of Object.keys(COORDS)) {
    const kn = normalize(COORDS[key].n || key);
    if (sName === kn || sName.includes(kn) || kn.includes(sName)) return COORDS[key];
  }

  // ⑤ 字根包含比對
  if (core.length >= 2) {
    for (const key of Object.keys(COORDS)) {
      const kn = normalize(COORDS[key].n || key);
      const kc = coreOf(kn);
      if (core === kc || core.includes(kc) || kc.includes(core)) return COORDS[key];
    }
  }

  // ⑥ 行政區備援比對 (District Fallback)
  // 如果還是找不到，至少定位到該行政區的中心點
  const districts = ["北投", "士林", "內湖", "南港", "松山", "信義", "大安", "中正", "萬華", "大同", "中山", "文山"];
  for (let d of districts) {
    if (sName.includes(d)) {
      return {
        ...COORDS[d],
        isEstimated: true // 標記為估計座標
      };
    }
  }

  return null;
}

function setup() {
  rainCanvas = createCanvas(windowWidth, windowHeight);
  rainCanvas.style('z-index','9999');
  rainCanvas.style('pointer-events','none');
  rainMap = mappa.tileMap(mapConfig);
  rainMap.overlay(rainCanvas);

  // 初始化 UI 位置
  panelPos.x = windowWidth - 238;
  legendPos = { x: windowWidth - 388, y: windowHeight - 190 };

  const proxyRain = "https://corsproxy.io/?" +
    encodeURIComponent("https://wic.gov.taipei/OpenData/API/Rain/Get?stationNo=&loginId=open_rain&dataKey=85452C1D");
  const proxyInfo = "https://corsproxy.io/?" +
    encodeURIComponent("https://data.taipei/api/v1/dataset/b2289657-3aa5-4dd6-9e6d-5a9e3ddf7af1?scope=resourceAquire");

  Promise.all([
    fetch(proxyRain).then(r => { if(!r.ok) throw new Error("雨量API "+r.status); return r.json(); }),
    fetch(proxyInfo).then(r => { if(!r.ok) throw new Error("座標API "+r.status); return r.json(); })
  ])
  .then(([rain, info]) => {
    // 解析雨量資料
    let raw = Array.isArray(rain) ? rain : (rain.data||rain.list||[rain]);
    rawStations = raw; 
    if (raw.length > 0)
      updateTime = (raw[0].recTime||raw[0].time||"").replace("T"," ");

    // 嘗試從 data.taipei 建立動態座標（自動偵測 TWD97/WGS84）
    let dynExtra = {};
    const infoList = info?.result?.results || info?.data || (Array.isArray(info)?info:[]);
    if (Array.isArray(infoList)) {
      infoList.forEach(st => {
        const x  = parseFloat(st.X||st.TWD97X||st.lon||0);
        const y  = parseFloat(st.Y||st.TWD97Y||st.lat||0);
        const id = (st.STATIONID||st.stationNo||"").trim();
        const nm = (st.NAME||st.name||"").trim();
        if (!x||!y) return;
        let lo, la;
        if (x>100000 && y>1000000)  { const c=twd97(x,y); lo=c.lo; la=c.la; }
        else if (x>119&&x<123&&y>21&&y<26) { lo=x; la=y; }
        else return;
        if (la<21||la>26||lo<119||lo>123) return;
        const e={lo,la};
        if (id) dynExtra[id]=e;
        if (nm) dynExtra["__"+nm]=e;
      });
      console.log("座標API 動態載入:", Object.keys(dynExtra).length/2, "站");
    }

    // 合併
    const unmatched=[];
    mergedData = raw.map(item => {
      const stNo  = (item.stationNo||item.StationNo||item.id||"").trim();
      const stName= (item.stationName||item.StationName||item.name||"未知").trim();

      // 先查動態座標
      let c = dynExtra[stNo] || dynExtra["__"+stName];
      if (!c) {
        for (const k of Object.keys(dynExtra)) {
          if (k.startsWith("__")) continue;
          const dn=dynExtra[k].n||""; // 動態無 .n，跳過名稱比對
          if (stNo===k) { c=dynExtra[k]; break; }
        }
      }
      // 再查本地 COORDS
      if (!c) c = findCoords(stNo, stName);

      if (c && c.la && c.lo) {
        return {...item, lat:c.la, lon:c.lo, stationName:stName, isEstimated: c.isEstimated || false};
      }
      unmatched.push(stName);
      return item;
    }).filter(i => i.lon && i.lat);

    console.log(`✅ 顯示 ${mergedData.length}/${raw.length} 站`);
    if (unmatched.length)
      console.warn("❌ 未比對（請回報這些站名）:", unmatched.join("、"));

    isLoading = false;
  })
  .catch(err => { errorMessage = err.toString(); isLoading = false; });
}

function draw() {
  clear();

  if (isLoading) {
    fill(0); stroke(255); strokeWeight(3);
    textAlign(CENTER,CENTER); textSize(28);
    text("資料載入中...",width/2,height/2);
    return;
  }
  if (errorMessage) {
    fill(220,50,50); textAlign(CENTER,CENTER); textSize(20);
    text("錯誤："+errorMessage,width/2,height/2);
    return;
  }

  // 標題
  textAlign(LEFT,TOP); textSize(24);
  fill(0, 80, 150); stroke(255); strokeWeight(3);
  text("台北市即時雨量地圖",20,18);
  textSize(13); noStroke(); fill(50);
  text("資料時間："+updateTime,20,48);
  text("顯示 "+mergedData.length+" / "+rawStations.length+" 站",20,65);

  let hovered=null;
  // 繪製已比對的測站圓點
  for (let i=0;i<mergedData.length;i++) {
    const s=mergedData[i];
    const pos=rainMap.latLngToPixel(s.lat,s.lon); // 修正變數名稱 myMap -> rainMap
    if (!pos||pos.x===undefined) continue;
    const x=pos.x,y=pos.y;
    // 修正：API 實際欄位為 'now'
    const rain=parseFloat(s.now || s.rain || s.Rain || 0);
    
    // 統一圓圈顏色為實心亮橘色
    let rc = color(255, 100, 0); // 實心亮橘色 (移除透明度)
    if (rain === 0) rc = color(0, 190, 255); // 無雨時改為明顯的「晴空藍」

    // 座標缺失提示
    if (s.isEstimated) stroke(255, 0, 0); 
    else stroke(255); // 實心白色邊框
    
    fill(rc); strokeWeight(2);
    const sz=map(rain,0,50,20,60,true);
    ellipse(x,y,sz,sz);

    // 站名標籤
    noStroke(); fill(30); 
    textSize(11); textAlign(CENTER,TOP);
    text(s.stationName,x,y+sz/2+2);
    if (dist(mouseX,mouseY,x,y)<sz/2+2)
      hovered={...s,x,y,rain};
  }

  textAlign(LEFT);
  if (showLegend) drawLegend(legendPos.x, legendPos.y);
  if (showPanel) drawStationPanel(panelPos.x, panelPos.y);
  
  drawUIToggles(); // 繪製右上角開啟按鈕

  if (hovered) {
    fill(10,15,30,230); stroke(0,255,255); strokeWeight(1);
    rect(hovered.x+15,hovered.y-26,160,52,8);
    fill(255); textAlign(LEFT,CENTER); textSize(14);
    text("站名: "+hovered.stationName+"\n雨量: "+hovered.rain+" mm",hovered.x+24,hovered.y);
    if (hovered.rain===0) drawSun();
  }
}

// 繪製右上角的面板開關
function drawUIToggles() {
  const btnSize = 32;
  const padding = 10;
  
  // 站點面板開關 (右)
  drawIconButton(width - btnSize - padding, padding, "站", showPanel, () => showPanel = !showPanel);
  // 圖例開關 (左)
  drawIconButton(width - (btnSize * 2) - padding * 2, padding, "圖", showLegend, () => showLegend = !showLegend);
}

function drawIconButton(x, y, txt, isActive, callback) {
  const size = 32;
  // 偵測點擊 (由於在 draw 裡，這裡只負責畫，點擊邏輯在 mousePressed)
  let isHover = mouseX > x && mouseX < x + size && mouseY > y && mouseY < y + size;
  
  fill(isActive ? color(0, 102, 204) : color(200));
  if (isHover) stroke(255, 100, 0); else stroke(255);
  strokeWeight(2);
  rect(x, y, size, size, 5);
  
  fill(isActive ? 255 : 50);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(14);
  text(txt, x + size/2, y + size/2);
}

function mousePressed() {
  const btnSize = 32;
  const padding = 10;

  // 1. 檢查右上角按鈕點擊
  if (mouseY > padding && mouseY < padding + btnSize) {
    if (mouseX > width - btnSize - padding && mouseX < width - padding) {
      showPanel = !showPanel; 
      if (rainMap.map) rainMap.map.dragging.disable(); return;
    }
    if (mouseX > width - (btnSize * 2) - padding * 2 && mouseX < width - btnSize - padding * 2) {
      showLegend = !showLegend; 
      if (rainMap.map) rainMap.map.dragging.disable(); return;
    }
  }

  // 2. 檢查面板拖動或關閉 (後者優先)
  if (showPanel) {
    // 關閉按鈕點擊
    if (dist(mouseX, mouseY, panelPos.x + 215, panelPos.y + 15) < 10) {
      showPanel = false; return;
    }

    // 檢查點擊測站列表內容
    const PW=230, LH=18, PAD=8;
    let listStartY = panelPos.y + PAD + 30;
    let listEndY = listStartY + mergedData.length * LH;
    // 動態計算目前顯示的高度限制
    const PH = Math.min(mergedData.length * LH + 50, height - panelPos.y - 15);
    let visibleEndY = panelPos.y + PH - PAD;

    if (mouseX > panelPos.x && mouseX < panelPos.x + PW && mouseY > listStartY && mouseY < visibleEndY) {
      let idx = floor((mouseY - listStartY) / LH);
      if (idx >= 0 && idx < mergedData.length) {
        let st = mergedData[idx];
        if (rainMap.map) rainMap.map.setView([st.lat, st.lon], 15);
      }
    }

    // 標題列拖動
    if (mouseX > panelPos.x && mouseX < panelPos.x + 230 && mouseY > panelPos.y && mouseY < panelPos.y + 35) {
      draggingTarget = 'panel';
      dragOffset.x = mouseX - panelPos.x;
      dragOffset.y = mouseY - panelPos.y;
      if (rainMap.map) rainMap.map.dragging.disable(); // 拖動面板時鎖定地圖
      return;
    }
  }

  if (showLegend) {
    // 關閉按鈕點擊
    if (dist(mouseX, mouseY, legendPos.x + 120, legendPos.y + 15) < 10) {
      showLegend = false; return;
    }
    // 標題列拖動
    if (mouseX > legendPos.x && mouseX < legendPos.x + 135 && mouseY > legendPos.y && mouseY < legendPos.y + 35) {
      draggingTarget = 'legend';
      dragOffset.x = mouseX - legendPos.x;
      dragOffset.y = mouseY - legendPos.y;
      if (rainMap.map) rainMap.map.dragging.disable(); // 拖動圖例時鎖定地圖
      return;
    }
  }
}

function mouseDragged() {
  if (draggingTarget === 'panel') {
    // 加入邊界限制，防止面板離開畫面
    panelPos.x = constrain(mouseX - dragOffset.x, 0, width - 230);
    panelPos.y = constrain(mouseY - dragOffset.y, 0, height - 60);
  } else if (draggingTarget === 'legend') {
    legendPos.x = constrain(mouseX - dragOffset.x, 0, width - 135);
    legendPos.y = constrain(mouseY - dragOffset.y, 0, height - 60);
  }
}

function mouseReleased() {
  draggingTarget = null;
  // 放開滑鼠後重新啟用旋轉/拖移地圖功能
  if (rainMap.map) rainMap.map.dragging.enable();
}

// ── 右側站名總覽面板（顯示所有 API 站，已比對✓ 未比對✗）─
function drawStationPanel(PX, PY) {
  if (!mergedData.length) return;
  const PW=230, LH=18, PAD=8;
  // 動態高度計算：總內容長度 vs 剩餘螢幕空間
  const PH = Math.min(mergedData.length * LH + 50, height - PY - 15);

  fill(255, 255, 255, 230); stroke(200); strokeWeight(1);
  rect(PX,PY,PW,PH,6);
  
  // 繪製關閉按鈕 (X)
  push();
  stroke(150); strokeWeight(2);
  line(PX + PW - 20, PY + 10, PX + PW - 10, PY + 20);
  line(PX + PW - 10, PY + 10, PX + PW - 20, PY + 20);
  // 拖動提示線
  stroke(220);
  for(let i=0; i<3; i++) line(PX + 50, PY + 6 + i*3, PX + PW - 30, PY + 6 + i*3);
  pop();

  noStroke(); fill(0, 102, 204); textSize(12); textAlign(LEFT,TOP);
  text("已定位測站（"+mergedData.length+"站）", PX+PAD, PY+PAD);
  fill(100); text("✓=精確座標 ", PX+PAD, PY+PAD+14);

  // 裁切區域
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(PX, PY+PAD+28, PW, PH-PAD*2-30);
  drawingContext.clip();

  mergedData.forEach((s,i) => {
    const stName=(s.stationName||s.StationName||s.name||"?").trim();
    const rain  = parseFloat(s.now || s.rain || s.Rain || 0);
    const y2=PY+PAD+30+i*LH;
    if (y2+LH>PY+PH) return;

    // 背景
    noStroke();
    fill(color(240, 255, 240, 200));
    rect(PX+3, y2, PW-6, LH-1, 2);

    // ✓ (精確) / ✗ (估計)
    fill(!s.isEstimated ? [0, 150, 0] : [200, 0, 0]);
    textSize(10); textAlign(LEFT,CENTER);
    text(!s.isEstimated?"✓":"✗", PX+PAD, y2+LH/2);

    // 站名與數據
    fill(50); text(stName, PX+PAD+16, y2+LH/2);

    // 側邊面板的雨量數值顏色也同步更新
    fill(rain > 0 ? color(255, 100, 0) : color(0, 150, 255));
    textAlign(RIGHT,CENTER);
    text(rain.toFixed(1)+"mm", PX+PW-6, y2+LH/2);
    textAlign(LEFT,CENTER);
  });

  drawingContext.restore();
}

function drawLegend(lx, ly) {
  // 確保圖例高度不會超出螢幕
  const LH_legend = Math.min(175, height - ly - 15);
  push(); translate(lx, ly);
  fill(20, 25, 35, 220); stroke(50); strokeWeight(1); rect(0, 0, 135, LH_legend, 8);
  fill(255); noStroke(); textSize(13); textAlign(CENTER,TOP); text("雨量圖例(mm)",67,12);
  
  // 繪製關閉按鈕
  stroke(200); strokeWeight(2);
  line(135 - 18, 8, 135 - 8, 18);
  line(135 - 8, 8, 135 - 18, 18);
  
  // 拖動提示
  stroke(80);
  for(let i=0; i<2; i++) line(10, 25+i*3, 125, 25+i*3);
  
  // 若高度太低（被遮擋）則不顯示內容
  if (LH_legend < 80) {
    pop();
    return;
  }

  const ld=[
    {l:"無雨(0)",      c:color(0, 190, 255)},
    {l:"小雨(<10)",    c:color(50,200,50,220)  },
    {l:"中雨(10-30)",  c:color(255,200,0,220)  },
    {l:"大雨(30-50)",  c:color(255,120,0,220)  },
    {l:"豪雨(50-100)", c:color(255,50,50,220)  },
    {l:"大豪雨(>100)", c:color(150,0,150,220)  }
  ];
  textAlign(LEFT,CENTER); textSize(11); fill(200);
  for (let i=0;i<ld.length;i++) {
    fill(ld[i].c); stroke(255, 150); strokeWeight(1); ellipse(16,45+i*23,12,12);
    fill(200); text(ld[i].l,32,45+i*23);
  }
  pop();
}

function PW(){return 230;}  // 右側面板寬

function drawSun(){
  push(); translate(width-PW()-8-80,100); rotate(frameCount*0.02);
  fill(255,204,0); stroke(255,153,0); strokeWeight(4); ellipse(0,0,60,60);
  for(let i=0;i<8;i++){line(0,-40,0,-65);rotate(PI/4);}
  pop();
  push(); fill(255,204,0); noStroke();
  textSize(18); textAlign(CENTER,TOP);
  text("晴天大太陽！",width-PW()-8-80,165); pop();
}

function windowResized(){resizeCanvas(windowWidth,windowHeight);}

// TWD97 → WGS84
function twd97(x,y){
  const a=6378137,b=6356752.314245,lon0=121*Math.PI/180,k0=0.9999,dx=250000;
  const e=Math.sqrt(1-b*b/(a*a)); x-=dx;
  const M=y/k0,mu=M/(a*(1-e*e/4-3*Math.pow(e,4)/64-5*Math.pow(e,6)/256));
  const e1=(1-Math.sqrt(1-e*e))/(1+Math.sqrt(1-e*e));
  const fp=mu+(3*e1/2-27*Math.pow(e1,3)/32)*Math.sin(2*mu)
              +(21*e1*e1/16-55*Math.pow(e1,4)/32)*Math.sin(4*mu)
              +(151*Math.pow(e1,3)/96)*Math.sin(6*mu)
              +(1097*Math.pow(e1,4)/512)*Math.sin(8*mu);
  const e2=Math.pow(e*a/b,2),C1=Math.pow(e2*Math.cos(fp),2),T1=Math.pow(Math.tan(fp),2);
  const N1=a/Math.sqrt(1-Math.pow(e*Math.sin(fp),2)),D=x/(N1*k0);
  const R1=a*(1-e*e)/Math.pow(1-Math.pow(e*Math.sin(fp),2),1.5);
  const Q1=N1*Math.tan(fp)/R1;
  const lat=fp-Q1*(D*D/2-(5+3*T1+10*C1-4*C1*C1-9*e2)*Math.pow(D,4)/24
                         +(61+90*T1+298*C1+45*T1*T1-3*C1*C1-252*e2)*Math.pow(D,6)/720);
  const lon=lon0+(D-(1+2*T1+C1)*D*D*D/6
                   +(5-2*C1+28*T1-3*C1*C1+8*e2+24*T1*T1)*Math.pow(D,5)/120)/Math.cos(fp);
  return {lo:lon*180/Math.PI, la:lat*180/Math.PI};
}