/* ============================================================
   PhotoAnalysis — 100% 기기 내 로컬 이미지 분석 (네트워크 전송 없음)
   - 흔들림(블러): 라플라시안 분산
   - 어두움: 평균 휘도
   - 중복·유사: dHash(64bit) 해밍 거리
   - 카테고리: MobileNet v2 라벨 매핑 + 색상/밝기/피부톤/문서 휴리스틱
   - EXIF 촬영일(DateTimeOriginal) 파싱
   ============================================================ */
(function (global) {
  'use strict';

  const TH = {
    blurVar: 60,         // 라플라시안 분산이 이 값보다 작으면 흔들림
    darkLuma: 30,        // 평균 휘도(0~255)가 이 값보다 작으면 어두움
    nightLumaMax: 78,    // 야경·밤 휴리스틱 상한
    nightDarkRatio: 0.40,
    dupHamming: 6,       // dHash 해밍 거리 <= 이 값이면 중복·유사
    dupMae: 15,          // 8x8 밝기 시그니처 평균절대차(MAE) <= 이 값이면 중복
    dupMaeCentered: 9,   // 밝기 평균을 뺀 MAE (노출 차이 보정)
  };

  /* ---------- ImageNet(MobileNet v2) 라벨 → 카테고리 매핑 ---------- */
  const AI_ORDER = ['food', 'pets', 'docs', 'travel'];
  const AI_KEYWORDS = {
    food: [
      'pizza', 'cheeseburger', 'hotdog', 'hot dog', 'bagel', 'pretzel', 'ice cream', 'icecream',
      'ice lolly', 'espresso', 'coffee mug', 'espresso maker', 'cup', 'plate', 'soup', 'consomme',
      'hot pot', 'hotpot', 'carbonara', 'spaghetti', 'guacamole', 'burrito', 'trifle', 'mashed potato',
      'french loaf', 'waffle', 'dough', 'meat loaf', 'potpie', 'frying pan', 'wok', 'soup bowl',
      'dining table', 'restaurant', 'grocery store', 'bakery', 'confectionery', 'teapot', 'red wine',
      'beer glass', 'beer bottle', 'wine bottle', 'whiskey jug', 'pomegranate', 'strawberry', 'orange',
      'lemon', 'banana', 'pineapple', 'broccoli', 'cauliflower', 'head cabbage', 'cucumber', 'bell pepper',
      'mushroom', 'corn', 'artichoke', 'zucchini', 'acorn squash', 'butternut squash', 'spaghetti squash',
      'cardoon', 'fig', 'jackfruit', 'custard apple', 'granny smith', 'rotisserie', 'caldron', 'dutch oven',
      'crock pot', 'mixing bowl', 'tray', 'ladle', 'spatula', 'wooden spoon', 'saltshaker', 'salt shaker',
      'menu', 'cocktail shaker', 'goblet', 'milk can', 'water jug', 'water bottle', 'pop bottle', 'eggnog',
      'chocolate sauce', 'cabbage', 'pomegranate', 'pizza pie'
    ],
    pets: [
      'dog', 'dogsled', 'chihuahua', 'japanese spaniel', 'maltese dog', 'pekinese', 'shih-tzu',
      'blenheim spaniel', 'papillon', 'toy terrier', 'rhodesian ridgeback', 'afghan hound', 'basset',
      'beagle', 'bloodhound', 'bluetick', 'coonhound', 'walker hound', 'foxhound', 'redbone', 'borzoi',
      'irish wolfhound', 'italian greyhound', 'whippet', 'ibizan hound', 'norwegian elkhound', 'otterhound',
      'saluki', 'scottish deerhound', 'weimaraner', 'staffordshire bullterrier', 'american staffordshire terrier',
      'bedlington terrier', 'border terrier', 'kerry blue terrier', 'irish terrier', 'norfolk terrier',
      'norwich terrier', 'yorkshire terrier', 'wire-haired fox terrier', 'lakeland terrier', 'sealyham terrier',
      'airedale', 'cairn', 'australian terrier', 'dandie dinmont', 'boston bull', 'miniature schnauzer',
      'giant schnauzer', 'standard schnauzer', 'scotch terrier', 'tibetan terrier', 'silky terrier',
      'soft-coated wheaten terrier', 'west highland white terrier', 'lhasa', 'flat-coated retriever',
      'curly-coated retriever', 'golden retriever', 'labrador retriever', 'chesapeake bay retriever',
      'german short-haired pointer', 'vizsla', 'english setter', 'irish setter', 'gordon setter',
      'brittany spaniel', 'clumber', 'english springer', 'welsh springer spaniel', 'cocker spaniel',
      'sussex spaniel', 'irish water spaniel', 'kuvasz', 'schipperke', 'groenendael', 'malinois', 'briard',
      'kelpie', 'komondor', 'old english sheepdog', 'shetland sheepdog', 'collie', 'bouvier des flandres',
      'rottweiler', 'german shepherd', 'doberman', 'miniature pinscher', 'greater swiss mountain dog',
      'bernese mountain dog', 'appenzeller', 'entlebucher', 'boxer', 'bull mastiff', 'tibetan mastiff',
      'french bulldog', 'great dane', 'saint bernard', 'eskimo dog', 'malamute', 'siberian husky', 'dalmatian',
      'affenpinscher', 'basenji', 'pug', 'leonberg', 'newfoundland', 'great pyrenees', 'samoyed', 'pomeranian',
      'chow', 'keeshond', 'brabancon griffon', 'pembroke', 'cardigan', 'toy poodle', 'miniature poodle',
      'standard poodle', 'mexican hairless', 'timber wolf', 'white wolf', 'red wolf', 'coyote', 'dingo',
      'dhole', 'african hunting dog', 'hyena', 'red fox', 'kit fox', 'arctic fox', 'grey fox', 'tabby',
      'tiger cat', 'persian cat', 'siamese cat', 'egyptian cat', 'cougar', 'lynx', 'leopard', 'snow leopard',
      'jaguar', 'lion', 'tiger', 'cheetah', 'brown bear', 'american black bear', 'ice bear', 'sloth bear',
      'mongoose', 'meerkat', 'hamster', 'wood rabbit', 'cottontail', 'hare', 'angora', 'porcupine',
      'fox squirrel', 'marmot', 'beaver', 'guinea pig', 'sorrel', 'zebra', 'hog', 'wild boar', 'warthog',
      'hippopotamus', 'ox', 'water buffalo', 'bison', 'ram', 'bighorn', 'ibex', 'hartebeest', 'impala',
      'gazelle', 'arabian camel', 'llama', 'weasel', 'mink', 'polecat', 'black-footed ferret', 'otter',
      'skunk', 'badger', 'armadillo', 'three-toed sloth', 'orangutan', 'gorilla', 'chimpanzee', 'gibbon',
      'siamang', 'guenon', 'patas', 'baboon', 'macaque', 'langur', 'colobus', 'proboscis monkey', 'marmoset',
      'capuchin', 'howler monkey', 'titi', 'spider monkey', 'squirrel monkey', 'madagascar cat', 'indri',
      'indian elephant', 'african elephant', 'lesser panda', 'giant panda', 'parrot', 'macaw', 'cockatoo',
      'lorikeet', 'coucal', 'hummingbird', 'toucan', 'goose', 'black swan', 'drake', 'red-breasted merganser',
      'hen', 'cock', 'ostrich', 'peacock', 'quail', 'partridge', 'prairie chicken', 'black grouse', 'ptarmigan',
      'ruffed grouse', 'flamingo', 'heron', 'egret', 'bittern', 'crane', 'limpkin', 'gallinule', 'coot',
      'bustard', 'turnstone', 'sandpiper', 'redshank', 'dowitcher', 'oystercatcher', 'pelican', 'king penguin',
      'albatross', 'goldfish', 'tench', 'shark', 'stingray', 'electric ray', 'hammerhead', 'eel', 'salmon',
      'sturgeon', 'lionfish', 'puffer', 'anemone fish', 'rock beauty', 'barracouta', 'turtle', 'terrapin',
      'loggerhead', 'leatherback', 'mud turtle', 'box turtle', 'iguana', 'chameleon', 'lizard', 'gecko',
      'alligator', 'crocodile', 'komodo dragon', 'boa', 'python', 'cobra', 'mamba', 'viper', 'rattlesnake',
      'sidewinder', 'trilobite', 'scorpion', 'black widow', 'tarantula', 'wolf spider', 'tick', 'centipede',
      'jelly fish', 'sea anemone', 'crab', 'lobster', 'crayfish', 'hermit crab', 'isopod', 'conch', 'snail',
      'slug', 'nautilus', 'chiton', 'koala', 'wombat', 'kangaroo', 'wallaby', 'echidna', 'platypus', 'tusker'
    ],
    docs: [
      'envelope', 'notebook', 'book jacket', 'comic book', 'crossword', 'web site', 'website', 'binder',
      'packet', 'ballpoint', 'quill', 'pencil box', 'pencil sharpener', 'rubber eraser', 'ruler',
      'letter opener', 'file, file cabinet', 'screen, crt', 'computer keyboard', 'desk', 'laptop',
      'typewriter keyboard', 'wallet', 'mailbox', 'notebook computer'
    ],
    travel: [
      'alp', 'cliff', 'coral reef', 'geyser', 'lakeside', 'lakeshore', 'promontory', 'sandbar', 'seashore',
      'seacoast', 'valley', 'volcano', 'ocean', 'castle', 'palace', 'church', 'mosque', 'monastery',
      'triumphal arch', 'suspension bridge', 'viaduct', 'steel arch bridge', 'fountain', 'pier',
      'lighthouse', 'beacon', 'dome', 'stupa', 'megalith', 'obelisk', 'sundial', 'balloon', 'airship',
      'liner, ocean liner', 'schooner', 'catamaran', 'gondola', 'yawl', 'speedboat', 'canoe', 'breakwater',
      'patio', 'picket fence', 'stone wall', 'barn', 'boathouse', 'greenhouse', 'street sign',
      'traffic light', 'bullet train', 'steam locomotive', 'streetcar', 'trolleybus', 'passenger car',
      'mountain tent', 'rapeseed', 'daisy', 'water tower', 'yurt', 'totem pole', 'maypole', 'tile roof',
      'thatch', 'bell cote', 'ski', 'cliff dwelling', 'mobile home'
    ],
  };

  const AI_RULES = [];
  for (const cat of AI_ORDER) {
    for (const kw of AI_KEYWORDS[cat]) {
      const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '[\\s-]+');
      AI_RULES.push({ cat, re: new RegExp('(^|[^a-z])' + esc + '($|[^a-z])', 'i') });
    }
  }

  function mapAiCategory(className) {
    const s = ' ' + String(className || '').toLowerCase() + ' ';
    for (const r of AI_RULES) {
      if (r.re.test(s)) return r.cat;
    }
    return null;
  }

  /* ---------- 이미지 로딩 / 캔버스 ---------- */
  async function fileToBitmap(file) {
    if ('createImageBitmap' in global) {
      try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) {}
      try { return await createImageBitmap(file); } catch (e2) {}
    }
    return await new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('이미지를 열 수 없어요')); };
      img.src = url;
    });
  }

  function drawToCanvas(src, w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, w, h);
    return c;
  }

  function makeThumb(src) {
    const iw = src.width || src.naturalWidth || 1;
    const ih = src.height || src.naturalHeight || 1;
    const max = 480;
    const s = Math.min(1, max / Math.max(iw, ih));
    const w = Math.max(1, Math.round(iw * s));
    const h = Math.max(1, Math.round(ih * s));
    const canvas = drawToCanvas(src, w, h);
    return { canvas, url: canvas.toDataURL('image/jpeg', 0.84), width: iw, height: ih };
  }

  /* ---------- 지표 계산 ---------- */
  function computeMetrics(src) {
    const W = 256, H = 256;
    const c = drawToCanvas(src, W, H);
    const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
    const gray = new Float32Array(W * H);
    let sumL = 0, dark = 0, bright = 0, white = 0, green = 0, blue = 0, warm = 0, skin = 0, sumS = 0;

    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      gray[p] = l;
      sumL += l;
      if (l < 40) dark++;
      if (l > 200) bright++;

      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const df = mx - mn;
      const v = mx / 255;
      const s = mx ? df / mx : 0;
      sumS += s;
      if (s < 0.12 && v > 0.78) white++;

      let h = 0;
      if (df > 0) {
        if (mx === r) h = ((g - b) / df) % 6;
        else if (mx === g) h = (b - r) / df + 2;
        else h = (r - g) / df + 4;
        h *= 60;
        if (h < 0) h += 360;
      }
      if (s > 0.22 && v > 0.18) {
        if (h >= 65 && h <= 170) green++;
        if (h >= 178 && h <= 252) blue++;
        if ((h <= 42 || h >= 345) && s > 0.35 && v > 0.35) warm++;
      }

      // 피부톤(YCbCr + 색상각) — 모래·나무·빵 같은 갈색·살구색은 색상각과 비율로 걸러낸다
      if (l > 85 && r > g && g > b) {
        const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        if (cr >= 135 && cr <= 175 && cb >= 80 && cb <= 130 && (r - b) > 18 &&
            (r / g) < 1.42 && (g / b) < 1.62 && s < 0.5 && h >= 4 && h <= 34) {
          skin++;
        }
      }
    }

    const N = W * H;

    // 라플라시안 분산(블러 감지)
    let sum = 0, sum2 = 0, cnt = 0;
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const p = y * W + x;
        const lap = 4 * gray[p] - gray[p - 1] - gray[p + 1] - gray[p - W] - gray[p + W];
        sum += lap; sum2 += lap * lap; cnt++;
      }
    }
    const meanL = sum / cnt;
    const blurVar = Math.max(0, sum2 / cnt - meanL * meanL);

    // dHash 64bit (9x8 그레이스케일 인접 비교)
    const dc = drawToCanvas(src, 9, 8);
    const dd = dc.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, 9, 8).data;
    let hash = 0n;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const i1 = (y * 9 + x) * 4, i2 = (y * 9 + x + 1) * 4;
        const l1 = 0.299 * dd[i1] + 0.587 * dd[i1 + 1] + 0.114 * dd[i1 + 2];
        const l2 = 0.299 * dd[i2] + 0.587 * dd[i2 + 1] + 0.114 * dd[i2 + 2];
        hash = (hash << 1n) | (l1 > l2 ? 1n : 0n);
      }
    }

    // 8x8 밝기 시그니처 (32x32 블록 평균) — 미세한 재저장·이동·노출 차이에 강한 중복 판별용
    const sig = [];
    for (let by = 0; by < 8; by++) {
      for (let bx = 0; bx < 8; bx++) {
        let s = 0;
        for (let yy = 0; yy < 32; yy += 2) {
          const row = (by * 32 + yy) * W + bx * 32;
          for (let xx = 0; xx < 32; xx += 2) s += gray[row + xx];
        }
        sig.push(Math.round(s / 256));
      }
    }

    return {
      lumaMean: +(sumL / N).toFixed(2),
      darkRatio: +(dark / N).toFixed(4),
      brightRatio: +(bright / N).toFixed(4),
      whiteRatio: +(white / N).toFixed(4),
      greenRatio: +(green / N).toFixed(4),
      blueRatio: +(blue / N).toFixed(4),
      warmRatio: +(warm / N).toFixed(4),
      skinRatio: +(skin / N).toFixed(4),
      satMean: +(sumS / N).toFixed(4),
      blurVar: +blurVar.toFixed(1),
      dhash: hash.toString(16).padStart(16, '0'),
      sig: sig,
    };
  }

  function hammingHex(a, b) {
    let x = BigInt('0x' + a) ^ BigInt('0x' + b);
    let c = 0;
    while (x) { c += Number(x & 1n); x >>= 1n; }
    return c;
  }

  /* ---------- 카테고리 결정 ---------- */
  function decideCategory(m, preds) {
    const score = { food: 0, travel: 0, people: 0, pets: 0, docs: 0, night: 0 };

    if (preds && preds.length) {
      for (const p of preds) {
        const cat = mapAiCategory(p.className);
        if (cat) score[cat] = Math.max(score[cat], Math.min(0.99, p.probability * 1.3));
      }
    }

    const h = {};
    if (m.whiteRatio > 0.55 && m.brightRatio > 0.30 && m.satMean < 0.16 && m.skinRatio < 0.08) h.docs = 0.95;
    if (m.lumaMean >= TH.darkLuma && m.lumaMean < TH.nightLumaMax && m.darkRatio > TH.nightDarkRatio) h.night = 0.93;
    if (m.skinRatio > 0.11) h.people = Math.min(0.95, 0.76 + m.skinRatio * 1.2);
    if (m.warmRatio > 0.20 && m.satMean > 0.25) h.food = Math.min(0.86, 0.52 + m.warmRatio * 0.9);
    if (m.blueRatio > 0.30) h.travel = Math.max(h.travel || 0, Math.min(0.90, 0.55 + (m.blueRatio - 0.30) * 0.9));
    if (m.greenRatio > 0.20 && m.greenRatio >= m.blueRatio) {
      h.travel = Math.max(h.travel || 0, Math.min(0.88, 0.48 + m.greenRatio * 0.8));
    }
    for (const k in h) score[k] = Math.max(score[k], h[k]);

    let best = 'etc', bestV = 0;
    for (const k in score) {
      if (score[k] > bestV) { bestV = score[k]; best = k; }
    }
    if (bestV < 0.34) best = 'etc';
    return { category: best, score, confidence: +bestV.toFixed(2) };
  }

  /* ---------- 삭제 추천 플래그 ---------- */
  function detectFlags(m, prevPhotos) {
    const out = {};
    if (m.lumaMean < TH.darkLuma) out.dark = true;
    if (m.blurVar < TH.blurVar && m.lumaMean >= TH.darkLuma) out.blur = true;

    let dupOf = null, minDist = 999, minMae = 999, minMaeC = 999, bestRank = 999;
    for (const prev of prevPhotos) {
      if (!prev || !prev.metrics) continue;
      const pm = prev.metrics;
      const d = hammingHex(pm.dhash, m.dhash);
      let mae = 0, maeC = 0;
      if (pm.sig && m.sig) {
        let ma = 0, mb = 0;
        for (let i = 0; i < 64; i++) { ma += pm.sig[i]; mb += m.sig[i]; }
        ma /= 64; mb /= 64;
        for (let i = 0; i < 64; i++) {
          const da = pm.sig[i] - m.sig[i];
          mae += Math.abs(da);
          maeC += Math.abs(da - (ma - mb));
        }
        mae /= 64; maeC /= 64;
      } else {
        mae = 255; maeC = 255;
      }
      const isDup = d <= TH.dupHamming || mae <= TH.dupMae || maeC <= TH.dupMaeCentered;
      if (!isDup) continue;
      const rank = Math.min(d / TH.dupHamming, mae / TH.dupMae, maeC / TH.dupMaeCentered);
      if (rank < bestRank) {
        bestRank = rank; dupOf = prev.id;
        minDist = d; minMae = +mae.toFixed(1); minMaeC = +maeC.toFixed(1);
      }
    }
    if (dupOf != null) { out.dup = true; out.dupDistance = minDist; out.dupMae = minMae; out.dupMaeC = minMaeC; }

    const flags = [];
    if (out.blur) flags.push({ type: 'blur', label: '흔들림' });
    if (out.dup) flags.push({ type: 'dup', label: '중복·유사' });
    if (out.dark) flags.push({ type: 'dark', label: '어두움' });
    return { flags, dupOf, dupInfo: out.dup ? { distance: out.dupDistance, mae: out.dupMae, maeC: out.dupMaeC } : null };
  }

  /* ---------- EXIF DateTimeOriginal ---------- */
  function readExifDate(buf) {
    try {
      const dv = new DataView(buf);
      if (dv.byteLength < 20 || dv.getUint16(0) !== 0xFFD8) return null;
      let off = 2;
      while (off + 4 < dv.byteLength) {
        if (dv.getUint8(off) !== 0xFF) break;
        const marker = dv.getUint8(off + 1);
        if (marker === 0xDA || marker === 0xD9) break;
        const size = dv.getUint16(off + 2);
        if (size < 2) break;
        if (marker === 0xE1) {
          const start = off + 4;
          if (dv.getUint32(start) === 0x45786966 && dv.getUint16(start + 4) === 0) {
            const tiff = start + 6;
            const little = dv.getUint16(tiff) === 0x4949;
            const rd16 = (o) => dv.getUint16(o, little);
            const rd32 = (o) => dv.getUint32(o, little);
            if (rd16(tiff + 2) !== 0x002A) return null;
            const ifd0 = tiff + rd32(tiff + 4);
            const n0 = rd16(ifd0);
            let exifIfd = 0;
            for (let i = 0; i < n0; i++) {
              const e = ifd0 + 2 + i * 12;
              if (rd16(e) === 0x8769) exifIfd = tiff + rd32(e + 8);
            }
            if (!exifIfd) return null;
            const n1 = rd16(exifIfd);
            for (let i = 0; i < n1; i++) {
              const e = exifIfd + 2 + i * 12;
              if (rd16(e) === 0x9003) {
                const cnt = Math.min(rd32(e + 4), 20);
                const vo = tiff + rd32(e + 8);
                let s = '';
                for (let k = 0; k < cnt; k++) s += String.fromCharCode(dv.getUint8(vo + k));
                const mm = s.match(/^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
                if (mm) {
                  const dt = new Date(+mm[1], +mm[2] - 1, +mm[3], +mm[4], +mm[5], +mm[6]);
                  if (!isNaN(dt)) return dt;
                }
              }
            }
            return null;
          }
        }
        off += 2 + size;
      }
    } catch (e) { /* 무시 */ }
    return null;
  }

  async function readDate(file) {
    try {
      if (file && /jpe?g/i.test(file.type || file.name || '')) {
        const head = file.slice(0, Math.min(file.size, 256 * 1024));
        const buf = await head.arrayBuffer();
        const d = readExifDate(buf);
        if (d) return d;
      }
    } catch (e) {}
    return new Date(file.lastModified || Date.now());
  }

  global.PhotoAnalysis = {
    TH,
    mapAiCategory,
    fileToBitmap,
    makeThumb,
    computeMetrics,
    hammingHex,
    decideCategory,
    detectFlags,
    readExifDate,
    readDate,
  };
})(window);
