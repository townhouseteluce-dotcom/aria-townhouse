# 아리아 타운하우스 — 독립 홈페이지

파주시 월롱면 위전리 44-39번지 외 **아리아 타운하우스** 전용 독립 랜딩 페이지입니다.
`index.html` 한 장과 `assets/`만 있으면 동작합니다(빌드·서버 없음, 외부 핫링크 없음).

- **현재 배포 URL**: https://townhouseteluce-dotcom.github.io/aria-townhouse/
- **연결 예정 도메인**: `아리아타운하우스.com` (`xn--oy2b27nt6bba43pxa711p3ui.com`)
- **상담 번호**: `010-5533-4663` (이름 표기 없음 · 헤더·히어로·CTA·폼·푸터·JSON-LD 동일)

## 페이지 구성 (`index.html`)

1. **헤더·히어로** — 조감도 배경, `아리아 타운하우스` 타이틀, 핵심 배지 7종, 가격 박스, 전화·문자·사전예약 버튼
2. **GRAND OPEN 띠배너** — 파주 월롱역 · 1차 11세대 · 100% 사전예약제
3. **입지·강점 (#why)** — 영도초 바로 위 언덕, 110세대 주거지 바로 위, 10평~39평형, 토지 포함 2억 원대 / 단지 조성 3단계 / 유의 문구
4. **구성 (#lineup)** — 루나 17, 아모라 10 + 키친가든·데크, 2층형 39평·단층형, 상단부 2필지 벙커주차장
5. **39평 2층형 (#build39)** — 1층 26평 + 2층 11평 = 총 39평, 평면도 2장
6. **모델 라인업 (#models)** — 카탈로그 실사 6종(아모라 10·레고 10·프라임 20·프라임 24·루나 24·프레임 27) + 1번 필지 루나 17
7. **1차 11세대 배치 (#lots)** — 모듈러 8세대 + 건축 중 3세대, 대면형 배치 도해, 구성 표
8. **입지 (#location)** — 영도초·금촌역·월롱역·금촌IC·도내IC 표
9. **조감도 (#gallery)** — 입지·항공 배치·입구 전경 3장
10. **사전예약 (#reserve)** — 성함·연락처·관심 구성·방문 희망일 → 문자 전송 링크 생성(서버 저장 없음)
11. **FAQ (#faq)** — 8문항 (FAQPage 구조화데이터 포함)
12. **CTA·푸터·모바일 하단 콜바** — 상담 전화 010-5533-4663

## 이미지 (`assets/`)

| 파일 | 크기 | 내용 |
|---|---|---|
| `hero.jpg` (1600×1067) | 입지 조감도 — 언덕 위 단지 + 아래 영도초 + 110세대 마을 |
| `hero-800.jpg` (800×533) | hero 경량본 |
| `site-a.jpg` (1600×1067) | 항공 배치 조감도 |
| `entrance.jpg` (1600×1067) | 단지 입구 전경 |
| `plan-39-1f.jpg` (1028×815) | 39평 2층형 1층 평면도 |
| `plan-39-2f.jpg` (1028×904) | 39평 2층형 2층 평면도 |
| `models/amora.jpg` | 아모라 10 실사 |
| `models/lego.jpg` | 레고 10 실사 |
| `models/prime20.jpg` | 프라임 20 실사 |
| `models/prime24.jpg` | 프라임 24 실사 |
| `models/luna24.jpg` | 루나 24 실사 |
| `models/frame27.jpg` | 프레임 27 실사 |
| `models/luna17-garden.jpg` | 1번 필지 루나 17 앞마당 정원 연출 예시 |
| `og-aria.jpg` (1200×630) | OG 대표 이미지 |
| `logo-mark-navy.png` / `logo-mark-gold.png` | HOUSE RING 마크 |
| `lp.css` | 공용 랜딩 스타일 |

## SEO · 메타

- `index.html` head: title·description·keywords·canonical·OG·Twitter 카드·`Residence` JSON-LD·`FAQPage` JSON-LD
- `robots.txt`: 전 페이지 허용 + sitemap
- `sitemap.xml`: 현재 배포 URL 1건
- `llms.txt`: 단지 요약
- `robots` = `index, follow`

## 커스텀 도메인 연결 시 (도메인 구매·DNS 후)

1. 호스팅케이알 DNS에서 `아리아타운하우스.com`(`xn--oy2b27nt6bba43pxa711p3ui.com`) → GitHub Pages A 레코드 연결
   - `185.199.108.153` / `185.199.109.153` / `185.199.110.153` / `185.199.111.153`
   - `www` 가 필요하면 CNAME → `townhouseteluce-dotcom.github.io`
2. 저장소 루트에 `CNAME` 파일 생성 — 내용은 한 줄 `xn--oy2b27nt6bba43pxa711p3ui.com`
3. GitHub 저장소 Settings → Pages → Custom domain에 `xn--oy2b27nt6bba43pxa711p3ui.com` 입력 후 저장, `Enforce HTTPS` 체크
4. `index.html`의 canonical·`og:url`·`og:image`·`twitter:image`·JSON-LD `url`/`image` 값과 `robots.txt`·`sitemap.xml`·`llms.txt`의 URL을 `https://xn--oy2b27nt6bba43pxa711p3ui.com/`로 일괄 변경
   ```bash
   grep -rl 'townhouseteluce-dotcom.github.io/aria-townhouse' . --exclude-dir=.git | xargs sed -i 's#https://townhouseteluce-dotcom.github.io/aria-townhouse#https://xn--oy2b27nt6bba43pxa711p3ui.com#g'
   ```
5. Google Search Console·네이버 서치어드바이저에 새 도메인 등록 후 `sitemap.xml` 제출

## 배포

- 저장소: `townhouseteluce-dotcom/aria-townhouse` (Public)
- GitHub Pages: `main` 브랜치 `/` 루트, `.nojekyll` 포함
