# 🗂️ 포토정리 — 로컬 AI 사진 정리

> 사진 정리, 기기 안에서 끝내요. 선택한 사진은 단 한 장도 외부로 전송되지 않아요.

## 라이브
- https://moonsul0422-ai.github.io/jejufind/photo-tidy/

## 핵심 기능
- **100% 기기 내 로컬 처리**: 사진·썸네일·분석 결과는 브라우저 메모리/Canvas 안에서만 다뤄요. 서버·계정·업로드가 없어요.
- **경량 로컬 AI**: TensorFlow.js + MobileNet v2를 브라우저에서 실행(`models/mobilenet/`에 모델 자체 호스팅). 로딩 진행률을 표시하고, 모델을 못 불러오면 EXIF·색상·밝기·피부톤 기반 규칙으로 자동 폴백해요.
- **시각화된 폴더 정리**: 사진이 한 장씩 스캔된 뒤 카테고리 폴더(`맛집·음식`, `풍경·여행`, `인물·셀피`, `반려동물`, `문서·메모`, `야경·밤`, `기타`)로 날아가 담기는 애니메이션과 실시간 카운트.
- **삭제 추천**: 흔들림(라플라시안 분산), 중복·유사(dHash 해밍 거리), 어두움(평균 휘도)을 판별해 `삭제 추천` 폴더로 모으고, 사유 배지와 확보 가능 용량을 보여줘요. 사진은 빨간 사유 칩을 단 채 🗑️ 삭제 추천 폴더로 날아가고, 삭제 추천 탭에서는 확보 용량 숫자가 올라가요.
- **최종 결정은 사용자 몫**: 사진마다 `삭제 예정 ↔ 남기기`를 직접 토글. 실제 원본은 절대 자동 삭제되지 않아요.
- **내보내기**: JSZip으로 카테고리 폴더 구조 그대로 ZIP 내려받기. PC 크롬·엣지는 `showDirectoryPicker`(File System Access API)로 선택한 폴더에 바로 저장도 가능.
- **탭**: 전체 사진 · 폴더 정리 · 삭제 추천 · 날짜별 정리(EXIF 촬영일 우선).
- **샘플 체험**: 버튼 한 번으로 캔버스로 그린 15장(음식·바다·산·셀피·강아지·고양이·문서·야경·흔들림·중복·어두움 등)을 즉시 생성해 정리 과정을 체험.
- **PWA**: `manifest.json` + `sw.js`(오프라인 캐시). 모바일·PC 반응형.

## 파일
- `index.html`, `styles.css`, `app.js` — UI와 흐름
- `analysis.js` — 로컬 지표(블러·밝기·dHash·색상·피부톤·EXIF) + AI 라벨 매핑
- `sample.js` — 체험용 샘플 사진 캔버스 생성기
- `models/mobilenet/` — MobileNet v2 (ImageNet) TF.js 그래프 모델 자체 호스팅
- 외부 CDN: TensorFlow.js 4.22.0, @tensorflow-models/mobilenet 2.1.1, JSZip 3.10.1, Pretendard 폰트 (jsDelivr) — 실패 시에도 앱은 규칙 기반으로 계속 동작

## 개인정보
모든 처리는 브라우저 안에서 이루어지며, 네트워크 요청은 정적 파일(GitHub Pages·jsDelivr CDN) GET뿐입니다. 사진 데이터를 담은 요청은 없습니다.

## 샘플 사진 출처
- 캔버스로 즉석 생성한 샘플 13장 외에, 실사 반려동물 샘플 2장을 CC0(퍼블릭 도메인)으로 포함합니다.
  - `samples/dog-boxer.jpg` — Wikimedia Commons “Boxer dog in iran.jpg” (Mostafameraji, CC0)
  - `samples/cat-tabby.jpg` — Wikimedia Commons “Cat portrait (Unsplash).jpg” (Anton Petrov, CC0)
- 샘플 사진은 ‘샘플 사진으로 체험하기’를 눌렀을 때만 로컬 파일로 읽어요(외부 전송 없음).
