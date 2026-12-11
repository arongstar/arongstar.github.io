// ⌨️ 타자 놀이터 — 단계·연습 판·낱말·문장·긴 글.
// 모든 낱말·문장·글은 이 앱을 위해 새로 썼어요(속담은 예부터 전해 오는 말).
import { symbolsOf, makeGuide } from './hangul.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ── 낱말 ───────────────────────────── */
export const WORD_THEMES = [
  { id: 'school', name: '학교', emoji: '🏫', words: ['학교', '교실', '선생님', '친구', '공책', '연필', '지우개', '필통', '칠판', '책상', '의자', '운동장', '도서관', '급식', '방학', '숙제', '시간표', '받아쓰기', '국어', '수학', '사회', '과학', '음악', '미술', '체육', '영어', '컴퓨터', '자판', '발표', '모둠', '짝꿍', '알림장', '졸업식', '입학식', '실험', '동아리', '학급 회의', '교과서', '색연필', '줄넘기'] },
  { id: 'animal', name: '동물', emoji: '🐣', words: ['강아지', '고양이', '토끼', '거북이', '다람쥐', '호랑이', '사자', '코끼리', '기린', '하마', '원숭이', '펭귄', '돌고래', '고래', '상어', '문어', '오징어', '나비', '잠자리', '개미', '꿀벌', '무당벌레', '달팽이', '개구리', '두더지', '너구리', '여우', '늑대', '곰', '판다', '앵무새', '참새', '까치', '독수리', '부엉이', '오리', '닭', '염소', '젖소', '낙타'] },
  { id: 'nature', name: '자연과 날씨', emoji: '🌈', words: ['하늘', '구름', '바람', '햇빛', '무지개', '소나기', '장마', '태풍', '눈사람', '고드름', '서리', '안개', '번개', '천둥', '바다', '파도', '모래', '바위', '산', '강', '시냇물', '호수', '숲', '나무', '나뭇잎', '단풍', '꽃잎', '새싹', '열매', '씨앗', '봄', '여름', '가을', '겨울', '별', '달', '해님', '지구', '우주', '화산'] },
  { id: 'food', name: '음식', emoji: '🍎', words: ['김치', '밥', '국', '떡볶이', '김밥', '비빔밥', '불고기', '된장찌개', '미역국', '만두', '라면', '국수', '떡국', '송편', '호떡', '붕어빵', '사과', '배', '포도', '딸기', '수박', '참외', '복숭아', '감', '귤', '바나나', '우유', '두부', '달걀', '감자', '고구마', '옥수수', '당근', '오이', '토마토', '양파', '콩나물', '시금치', '과자', '빵'] },
  { id: 'heart', name: '마음과 몸', emoji: '💚', words: ['기쁨', '슬픔', '용기', '걱정', '설렘', '고마움', '미안함', '사랑', '우정', '믿음', '자신감', '행복', '웃음', '눈물', '머리', '어깨', '무릎', '발가락', '손가락', '손목', '팔꿈치', '눈썹', '코', '입술', '귀', '이마', '볼', '배꼽', '심장', '뼈', '근육', '생각', '꿈', '희망', '약속', '배려', '존중', '칭찬', '인사', '양보'] },
  { id: 'town', name: '사람과 곳', emoji: '🏢', words: ['우체국', '소방서', '경찰서', '병원', '약국', '시장', '은행', '놀이터', '공원', '박물관', '미술관', '과학관', '체육관', '수영장', '기차역', '버스 정류장', '공항', '항구', '농장', '과수원', '소방관', '경찰관', '의사', '간호사', '요리사', '농부', '어부', '집배원', '과학자', '화가', '가수', '작가', '기자', '운동선수', '목수', '미용사', '사서', '약사', '조종사', '선장'] },
];
export const ALL_WORDS = [...new Set(WORD_THEMES.flatMap((t) => t.words))];

/** 자리 연습용으로 더 모은 낱말(기본 자리·윗줄·쌍자음·겹모음·겹받침) */
const EXTRA_WORDS = [
  // 기본 자리(ㅁㄴㅇㄹ ㅓㅏㅣ)와 ㅎ·ㅗ
  '나라', '머리', '어머니', '아이', '이마', '아리랑', '마리', '미리', '아니', '나이', '어린이', '엄마', '언니', '얼마', '아마', '나리', '미나리', '어마어마', '인어', '만남', '알림', '날', '말', '알', '일', '안',
  '하나', '하마', '호랑이', '오리', '오이', '놀이', '할머니', '호미', '노란', '놀람', '로마', '미로', '모임', '나란히', '홀로', '올림', '말놀이', '하하 호호', '몰라', '놀라',
  // 윗줄
  '아버지', '어제', '오늘', '내일', '가게', '바다', '사진', '가방', '시계', '기차', '고기', '새해', '여기', '저기', '거기', '이야기', '자석', '세상', '여행', '요리', '배달', '부모', '나비', '지도', '제비', '기러기', '대나무', '바지', '요요', '야구', '병아리', '선물', '동생', '어른', '형',
  // 쌍자음
  '아빠', '오빠', '뿌리', '빨래', '뽀뽀', '짜장면', '찌개', '쪽지', '짝꿍', '땅', '딸기', '떡', '뚜껑', '꼬리', '까치', '꿀벌', '깃발', '꽃', '끝', '쌀', '씨앗', '싸움', '쓰레기', '쑥', '아저씨', '빨강', '깜짝', '똑똑', '쏙쏙', '쌍둥이', '꼭꼭', '뚝딱', '눈썹', '토끼', '어깨',
  // ㅒ ㅖ
  '얘기', '얘들아', '걔', '쟤', '예', '예쁘다', '예절', '계절', '시계', '세계', '계단', '지혜', '폐', '혜성', '차례', '실례', '예순', '계산', '경례', '계획',
  // 겹모음
  '과자', '사과', '화가', '왕관', '기와', '돼지', '왜', '외투', '참외', '회사', '원숭이', '병원', '공원', '더워요', '추워요', '궤도', '스웨터', '꿰매다', '귀', '쥐', '위', '가위', '바위', '다람쥐', '의사', '의자', '희망', '무늬', '띄어쓰기', '회의', '주의', '의견', '과학', '화요일', '좌우', '뭐', '줘',
  // 겹받침
  '닭', '흙', '읽다', '맑다', '밝다', '늙다', '굵다', '삶', '젊다', '넓다', '여덟', '짧다', '밟다', '핥다', '읊다', '옳다', '싫다', '잃다', '앓다', '끓다', '많다', '괜찮다', '끊다', '않다', '앉다', '얹다', '몫', '넋', '값', '없다', '닭갈비', '흙탕물', '읽기', '맑음', '넓이', '짧은', '없어요', '앉아요', '많이', '괜찮아',
];
const WORD_POOL = [...new Set([...ALL_WORDS, ...EXTRA_WORDS])];

/* ── 짧은 문장 ───────────────────────────── */
export const SENTENCE_THEMES = [
  { id: 'school', name: '학교생활', emoji: '🏫', lines: [
    '오늘은 내가 우유 당번이에요.', '쉬는 시간에 친구와 공기놀이를 했어요.', '발표할 때는 또박또박 말해요.', '급식으로 맛있는 카레가 나왔어요.',
    '복도에서는 사뿐사뿐 걸어요.', '체육 시간에 피구를 하면 신이 나요.', '모둠 친구들과 함께 포스터를 그렸어요.', '알림장에 준비물을 꼼꼼히 적었어요.',
    '도서관에서 빌린 책을 제때 돌려줘요.', '청소 시간에는 모두가 힘을 모아요.', '내일은 즐거운 체험 학습 날이에요.', '궁금한 것은 손을 들고 물어봐요.'] },
  { id: 'family', name: '가족과 친구', emoji: '👫', lines: [
    '우리 가족은 주말마다 공원을 걸어요.', '넘어진 동생의 손을 잡아 일으켜 주었어요.', '할아버지께서 옛날이야기를 들려주셨어요.', '엄마 생신에 손 편지를 써 드렸어요.',
    '아빠와 함께 자전거를 타고 강가에 갔어요.', '친구가 슬퍼 보여서 곁에서 이야기를 들었어요.', '짝꿍이 지우개를 빌려주어서 고마웠어요.', '형과 나는 저녁마다 번갈아 설거지를 해요.',
    '사촌 동생과 함께 블록을 높이 쌓았어요.', '오랜만에 만난 친구와 손을 흔들며 인사했어요.', '누나가 수학 문제를 친절하게 알려 주었어요.', '우리 집 강아지는 내가 오면 꼬리를 흔들어요.'] },
  { id: 'season', name: '계절과 자연', emoji: '🌈', lines: [
    '봄이 오면 개나리와 진달래가 피어요.', '여름에는 매미 소리가 하루 종일 들려요.', '가을 하늘은 높고 푸르러요.', '겨울 아침, 창문에 하얀 성에가 끼었어요.',
    '소나기가 그치자 무지개가 떴어요.', '바람이 불 때마다 나뭇잎이 춤을 춰요.', '밤하늘에 둥근 보름달이 떠올랐어요.', '첫눈이 내리면 눈사람을 만들고 싶어요.',
    '개구리는 겨울 동안 땅속에서 잠을 자요.', '바닷가 모래 위로 작은 게가 기어가요.', '단풍잎이 빨갛고 노랗게 물들었어요.', '씨앗을 심고 물을 주면 싹이 돋아요.'] },
  { id: 'kind', name: '고운 말', emoji: '💬', lines: [
    '고마워, 네 덕분에 힘이 났어.', '미안해, 다음부터는 조심할게.', '괜찮아, 누구나 실수할 수 있어.', '같이 하자, 네가 있으면 더 즐거워.',
    '잘했어! 정말 멋진 생각이야.', '힘들면 언제든지 나에게 말해 줘.', '네 이야기를 끝까지 들어 줄게.', '먼저 해도 돼, 나는 기다릴 수 있어.',
    '처음엔 다 어려워, 천천히 해 보자.', '오늘 하루도 수고 많았어.', '네가 웃으니까 나도 기분이 좋아.', '도와줘서 정말 고마워!'] },
  { id: 'proverb', name: '속담', emoji: '📜', lines: [
    '가는 말이 고와야 오는 말이 곱다.', '낮말은 새가 듣고 밤말은 쥐가 듣는다.', '티끌 모아 태산.', '세 살 버릇 여든까지 간다.',
    '백지장도 맞들면 낫다.', '천 리 길도 한 걸음부터.', '원숭이도 나무에서 떨어질 때가 있다.', '콩 심은 데 콩 나고 팥 심은 데 팥 난다.',
    '소 잃고 외양간 고친다.', '등잔 밑이 어둡다.', '우물 안 개구리.', '하룻강아지 범 무서운 줄 모른다.'] },
  { id: 'science', name: '알쏭달쏭 과학', emoji: '🔍', lines: [
    '지구는 하루에 한 바퀴씩 스스로 돌아요.', '달은 스스로 빛을 내지 못해요.', '물은 얼면 부피가 커져요.', '식물은 햇빛을 받아 양분을 만들어요.',
    '소리는 공기를 떨게 하며 퍼져 나가요.', '자석의 같은 극끼리는 서로 밀어내요.', '거미는 다리가 여덟 개라서 곤충이 아니에요.', '무지개는 햇빛이 물방울을 지나며 생겨요.',
    '우리 몸의 뼈는 이백 개가 넘어요.', '박쥐는 소리를 내어 길을 찾아요.', '화산이 터지면 뜨거운 용암이 흘러나와요.', '바닷물이 짠 까닭은 소금이 녹아 있기 때문이에요.'] },
];
/** 6학년 문장 이어 달리기에 쓸 문장(속담 빼고 골고루) */
export const RACE_LINES = SENTENCE_THEMES.filter((t) => t.id !== 'proverb').flatMap((t) => t.lines);

/* ── 긴 글 ───────────────────────────── */
export const TEXTS = [
  { id: 'bean', name: '우리 반 강낭콩', emoji: '🌱', grade: '3~4학년', lines: [
    '우리 반 창가에는 작은 화분이 다섯 개 있다.',
    '지난주에 모둠마다 강낭콩을 한 알씩 심었다.',
    '사흘이 지나자 흙을 밀고 연두색 싹이 올라왔다.',
    '우리는 날마다 키를 재고 관찰 일지에 적었다.',
    '햇빛을 잘 받은 콩은 줄기가 굵고 튼튼했다.',
    '그늘에 둔 콩은 키만 크고 잎이 노랬다.',
    '식물도 빛이 있어야 건강하게 자란다는 것을 알았다.'] },
  { id: 'rain', name: '비 오는 날의 체육 시간', emoji: '🌧️', grade: '3~4학년', lines: [
    '아침부터 굵은 빗방울이 창문을 두드렸다.',
    '체육 시간에 밖에 나가지 못해서 조금 아쉬웠다.',
    '선생님께서 교실에서 할 놀이를 알려 주셨다.',
    '우리는 몸으로 모양을 만들어 맞히는 놀이를 했다.',
    '짝꿍이 두 팔을 둥글게 모아 보름달을 만들었다.',
    '쉬는 시간이 끝날 무렵 거짓말처럼 비가 그쳤다.',
    '물웅덩이마다 파란 하늘이 조각조각 담겨 있었다.'] },
  { id: 'library', name: '도서관에서 만난 책', emoji: '📚', grade: '4~5학년', lines: [
    '점심시간에 친구와 함께 학교 도서관에 갔다.',
    '책장 맨 아래 칸에서 낡은 그림책 한 권을 찾았다.',
    '표지에는 커다란 고래가 별을 삼키는 그림이 있었다.',
    '첫 장을 넘기자 바닷속 마을 이야기가 펼쳐졌다.',
    '종이 울리는 줄도 모르고 끝까지 읽어 버렸다.',
    '사서 선생님께서 빙그레 웃으며 대출 카드를 내미셨다.',
    '오늘 밤에는 그 책을 동생에게 읽어 줄 생각이다.'] },
  { id: 'kimchi', name: '할머니 댁 김장하는 날', emoji: '🥬', grade: '4~5학년', lines: [
    '지난 주말에 가족이 모두 할머니 댁에 모였다.',
    '마당에는 소금에 절인 배추가 산처럼 쌓여 있었다.',
    '어른들은 빨간 양념을 배추 사이사이에 꼼꼼히 발랐다.',
    '나는 고무장갑을 끼고 배추를 통에 담는 일을 맡았다.',
    '할머니께서 갓 버무린 김치를 돌돌 말아 입에 넣어 주셨다.',
    '맵고 짭짤했지만 이상하게 자꾸 손이 갔다.',
    '김치 한 통에 여러 사람의 손길이 담겨 있다는 것을 알았다.'] },
  { id: 'stars', name: '밤하늘의 길잡이 별', emoji: '🌌', grade: '5~6학년', lines: [
    '맑은 밤에 고개를 들면 수많은 별이 반짝여요.',
    '옛날 사람들은 별과 별을 이어 그림을 그렸어요.',
    '이렇게 별을 묶어 이름을 붙인 것을 별자리라고 해요.',
    '북쪽 하늘에는 국자 모양의 북두칠성이 있어요.',
    '국자 끝의 두 별을 따라가면 북극성을 찾을 수 있어요.',
    '북극성은 거의 움직이지 않아서 길잡이가 되어 주었어요.',
    '오늘 밤, 가족과 함께 북극성을 찾아보면 어떨까요?'] },
  { id: 'water', name: '물방울의 여행', emoji: '💧', grade: '5~6학년', lines: [
    '바다에 살던 물방울이 햇볕을 받아 따뜻해졌어요.',
    '물방울은 수증기가 되어 하늘로 둥실 떠올랐어요.',
    '높은 하늘은 무척 차가워서 수증기가 다시 물방울이 되었어요.',
    '작은 물방울들이 모여 커다란 구름이 되었어요.',
    '구름이 무거워지자 물방울은 비가 되어 산에 떨어졌어요.',
    '산에서 시내로, 시내에서 강으로 물방울은 쉬지 않고 흘렀어요.',
    '그리고 마침내 처음 떠났던 바다로 돌아왔어요.'] },
  { id: 'keys', name: '자판과 친해지는 방법', emoji: '⌨️', grade: '3~6학년', lines: [
    '처음 자판을 배울 때는 손가락이 마음대로 움직이지 않아요.',
    '그럴 때는 빠르게 치기보다 바르게 치는 것이 먼저예요.',
    '두 검지를 돌기가 있는 글쇠에 올리고 시작해요.',
    '자판을 보지 않고 화면을 보며 치려고 노력해요.',
    '틀린 글자는 침착하게 지우고 다시 치면 돼요.',
    '하루에 십 분씩 꾸준히 연습하면 손가락이 길을 기억해요.',
    '어느새 생각하는 만큼 빠르게 글을 쓸 수 있을 거예요.'] },
];

/* ── 자리 연습 판 ───────────────────────────── */
const KEYSET = {
  homeL: ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ'],
  homeR: ['ㅓ', 'ㅏ', 'ㅣ'],
  reach: ['ㅎ', 'ㅗ'],
  topL: ['ㅂ', 'ㅈ', 'ㄷ', 'ㄱ', 'ㅅ'],
  topR: ['ㅛ', 'ㅕ', 'ㅑ', 'ㅐ', 'ㅔ'],
  botL: ['ㅋ', 'ㅌ', 'ㅊ', 'ㅍ'],
  botR: ['ㅠ', 'ㅜ', 'ㅡ'],
  dblC: ['ㅃ', 'ㅉ', 'ㄸ', 'ㄲ', 'ㅆ'],
  dblV: ['ㅒ', 'ㅖ'],
};
const VOWELS = new Set(['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ']);
const PUNCT = new Set([' ', '.', ',', '?', '!']);
const COMPOUND_V = /[ㅘㅙㅚㅝㅞㅟㅢ]/;
const hasCompoundVowel = (w) => [...w].some((ch) => { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c <= 11171 && [9, 10, 11, 14, 15, 16, 19].includes(Math.floor((c % 588) / 28)); }) || COMPOUND_V.test(w);
const hasCompoundJong = (w) => [...w].some((ch) => { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c <= 11171 && [3, 5, 6, 9, 10, 11, 12, 13, 14, 15, 18].includes(c % 28); });

/**
 * 단계
 * 연습 판(lesson): { id, name, desc, keys(새 글쇠), learned(지금까지 배운 글쇠), make() → 줄 목록, strict(틀리면 안 넘어감), mode('line'|'word'), tip, say }
 */
const L = (...sets) => sets.flatMap((s) => KEYSET[s]);
export const STAGES = [
  { n: 1, name: '자리 익히기', emoji: '🖐️', desc: '기본 자리 ㅁㄴㅇㄹ · ㅓㅏㅣ', lessons: [
    { id: 'h1', name: '왼손 기본 자리', desc: 'ㅁ ㄴ ㅇ ㄹ', keys: KEYSET.homeL, learned: L('homeL'), kind: 'jamo',
      tip: '왼손 새끼손가락은 ㅁ, 약지는 ㄴ, 중지는 ㅇ, 검지는 ㄹ에 올려요. ㄹ에는 작은 돌기가 있어요.',
      say: '왼손 새끼손가락은 미음, 약지는 니은, 중지는 이응, 검지는 리을에 올려요. 리을 글쇠에는 작은 돌기가 있어서 눈을 감고도 찾을 수 있어요. 띄어쓰기는 엄지로 눌러요.' },
    { id: 'h2', name: '오른손 기본 자리', desc: 'ㅓ ㅏ ㅣ', keys: KEYSET.homeR, learned: L('homeL', 'homeR'), kind: 'jamo',
      tip: '오른손 검지는 ㅓ, 중지는 ㅏ, 약지는 ㅣ에 올려요. ㅓ에도 돌기가 있어요.',
      say: '오른손 검지는 어, 중지는 아, 약지는 이에 올려요. 어 글쇠에도 작은 돌기가 있어요.' },
    { id: 'h3', name: '기본 자리 글자', desc: '마 너 리 · 나라 머리', keys: [], learned: L('homeL', 'homeR'), kind: 'syl',
      tip: '자음과 모음을 차례로 누르면 글자가 돼요. ㄴ + ㅏ = 나',
      say: '자음과 모음을 차례로 누르면 글자가 만들어져요. 니은 다음에 아를 누르면 나가 돼요.' },
    { id: 'h4', name: '검지 뻗기', desc: 'ㅎ ㅗ · 하마 오리', keys: KEYSET.reach, learned: L('homeL', 'homeR', 'reach'), kind: 'syl',
      tip: 'ㅎ은 왼손 검지를, ㅗ는 오른손 검지를 안쪽으로 살짝 뻗어 눌러요. 누르고 나면 다시 기본 자리로!',
      say: '히읗은 왼손 검지를, 오는 오른손 검지를 안쪽으로 살짝 뻗어서 눌러요. 누르고 나면 다시 기본 자리로 돌아와요.' },
  ] },
  { n: 2, name: '윗줄', emoji: '⬆️', desc: 'ㅂㅈㄷㄱㅅ · ㅛㅕㅑㅐㅔ', lessons: [
    { id: 't1', name: '왼손 윗줄', desc: 'ㅂ ㅈ ㄷ ㄱ ㅅ', keys: KEYSET.topL, learned: L('homeL', 'homeR', 'reach', 'topL'), kind: 'jamo',
      tip: '손가락을 위로 한 칸 올려 누르고, 다시 기본 자리로 돌아와요. ㄱ과 ㅅ은 둘 다 왼손 검지예요.',
      say: '손가락을 위로 한 칸 올려서 누르고, 다시 기본 자리로 돌아와요. 기역과 시옷은 둘 다 왼손 검지로 눌러요.' },
    { id: 't2', name: '오른손 윗줄', desc: 'ㅛ ㅕ ㅑ ㅐ ㅔ', keys: KEYSET.topR, learned: L('homeL', 'homeR', 'reach', 'topL', 'topR'), kind: 'jamo',
      tip: 'ㅛ와 ㅕ는 오른손 검지, ㅑ는 중지, ㅐ는 약지, ㅔ는 새끼손가락이에요.',
      say: '요와 여는 오른손 검지, 야는 중지, 애는 약지, 에는 새끼손가락으로 눌러요.' },
    { id: 't3', name: '윗줄 낱말', desc: '바다 · 가게 · 여행', keys: [], learned: L('homeL', 'homeR', 'reach', 'topL', 'topR'), kind: 'word',
      tip: '지금까지 배운 글쇠로 만든 낱말이에요. 자판을 보지 말고 화면을 보며 쳐요.',
      say: '지금까지 배운 글쇠로 만든 낱말이에요. 자판을 보지 말고 화면을 보며 쳐 봐요.' },
  ] },
  { n: 3, name: '아랫줄', emoji: '⬇️', desc: 'ㅋㅌㅊㅍ · ㅠㅜㅡ', lessons: [
    { id: 'b1', name: '왼손 아랫줄', desc: 'ㅋ ㅌ ㅊ ㅍ', keys: KEYSET.botL, learned: L('homeL', 'homeR', 'reach', 'topL', 'topR', 'botL'), kind: 'jamo',
      tip: '손가락을 아래로 한 칸 내려 눌러요. ㅍ은 왼손 검지예요.',
      say: '손가락을 아래로 한 칸 내려서 눌러요. 피읖은 왼손 검지로 눌러요.' },
    { id: 'b2', name: '오른손 아랫줄', desc: 'ㅠ ㅜ ㅡ', keys: KEYSET.botR, learned: L('homeL', 'homeR', 'reach', 'topL', 'topR', 'botL', 'botR'), kind: 'jamo',
      tip: 'ㅠ는 왼손 검지로 눌러요(조심!). ㅜ와 ㅡ는 오른손 검지예요.',
      say: '유는 왼손 검지로 눌러요. 헷갈리기 쉬우니 조심해요. 우와 으는 오른손 검지로 눌러요.' },
    { id: 'b3', name: '아랫줄 낱말', desc: '토끼 · 우유 · 그림', keys: [], learned: L('homeL', 'homeR', 'reach', 'topL', 'topR', 'botL', 'botR'), kind: 'word',
      tip: '이제 기본 글쇠를 모두 배웠어요! 낱말을 바르게 쳐 봐요.',
      say: '이제 기본 글쇠를 모두 배웠어요. 낱말을 바르게 쳐 봐요.' },
  ] },
  { n: 4, name: '쌍자음·겹모음', emoji: '🧩', desc: 'Shift로 ㄲㅆ · ㅘㅢ · 겹받침', lessons: [
    { id: 'x1', name: '쌍자음', desc: 'ㅃ ㅉ ㄸ ㄲ ㅆ', keys: KEYSET.dblC, learned: L('homeL', 'homeR', 'reach', 'topL', 'topR', 'botL', 'botR', 'dblC'), kind: 'dbl',
      tip: '오른손 새끼손가락으로 Shift를 누른 채, 왼손으로 ㅂㅈㄷㄱㅅ을 누르면 ㅃㅉㄸㄲㅆ이 돼요.',
      say: '오른손 새끼손가락으로 쉬프트를 누른 채, 왼손으로 비읍 지읒 디귿 기역 시옷을 누르면 쌍자음이 돼요.' },
    { id: 'x2', name: 'ㅒ와 ㅖ', desc: 'Shift + ㅐ ㅔ', keys: KEYSET.dblV, learned: L('homeL', 'homeR', 'reach', 'topL', 'topR', 'botL', 'botR', 'dblC', 'dblV'), kind: 'dbl',
      tip: '왼손 새끼손가락으로 Shift를 누른 채, 오른손으로 ㅐ나 ㅔ를 누르면 ㅒ, ㅖ가 돼요.',
      say: '왼손 새끼손가락으로 쉬프트를 누른 채, 오른손으로 애나 에를 누르면 얘, 예가 돼요.' },
    { id: 'x3', name: '겹모음', desc: 'ㅘ ㅙ ㅚ ㅝ ㅞ ㅟ ㅢ', keys: [], learned: L('homeL', 'homeR', 'reach', 'topL', 'topR', 'botL', 'botR', 'dblC', 'dblV'), kind: 'cv',
      tip: '모음 두 개를 차례로 누르면 겹모음이 돼요. ㅗ + ㅏ = ㅘ, ㅜ + ㅓ = ㅝ, ㅡ + ㅣ = ㅢ',
      say: '모음 두 개를 차례로 누르면 겹모음이 돼요. 오 다음에 아를 누르면 와가 되고, 으 다음에 이를 누르면 의가 돼요.' },
    { id: 'x4', name: '겹받침', desc: 'ㄺ ㄻ ㄼ ㄳ ㄶ ㅄ', keys: [], learned: L('homeL', 'homeR', 'reach', 'topL', 'topR', 'botL', 'botR', 'dblC', 'dblV'), kind: 'cj',
      tip: '받침 자음 두 개를 차례로 누르면 겹받침이 돼요. 다 + ㄹ + ㄱ = 닭',
      say: '받침 자음 두 개를 차례로 누르면 겹받침이 돼요. 다 다음에 리을, 기역을 누르면 닭이 돼요.' },
  ] },
  { n: 5, name: '낱말', emoji: '🧱', desc: '주제별 낱말 15개', lessons: [
    ...WORD_THEMES.map((t) => ({ id: 'w-' + t.id, name: t.name, desc: t.words.slice(0, 3).join(' · '), emoji: t.emoji, kind: 'theme', theme: t.id,
      tip: '낱말을 치면 다음 낱말로 넘어가요. 틀리면 ⌫ 지우기로 고쳐요.', say: `${t.name} 낱말을 쳐 봐요. 틀리면 지우기 글쇠로 고쳐요.` })),
    { id: 'w-mix', name: '모두 섞어서', desc: '여러 주제 낱말', emoji: '🎲', kind: 'theme', theme: 'mix', tip: '여러 주제의 낱말이 섞여 나와요.', say: '여러 주제의 낱말이 섞여 나와요.' },
  ] },
  { n: 6, name: '짧은 문장', emoji: '💬', desc: '띄어쓰기·문장 부호까지', lessons: SENTENCE_THEMES.map((t) => ({
    id: 's-' + t.id, name: t.name, desc: t.lines[0], emoji: t.emoji, kind: 'sent', theme: t.id,
    tip: '띄어쓰기와 문장 부호(. , ? !)까지 똑같이 쳐요. 물음표와 느낌표는 Shift를 함께 눌러요.',
    say: `${t.name} 문장을 쳐 봐요. 띄어쓰기와 문장 부호까지 똑같이 쳐요.` })) },
  { n: 7, name: '긴 글', emoji: '📖', desc: '짧은 이야기·설명하는 글', lessons: TEXTS.map((t) => ({
    id: 'l-' + t.id, name: t.name, desc: `${t.grade} · ${t.lines.length}줄`, emoji: t.emoji, kind: 'text', theme: t.id,
    tip: '한 줄을 다 치면 다음 줄로 넘어가요. 빠르기보다 바르게!', say: `${t.name}. 한 줄을 다 치면 다음 줄로 넘어가요. 빠르기보다 바르게 쳐 봐요.` })) },
];
export const LESSONS = STAGES.flatMap((s) => s.lessons.map((l) => ({ ...l, stage: s.n })));
export const lessonById = (id) => LESSONS.find((l) => l.id === id);
export const nextLesson = (id) => { const i = LESSONS.findIndex((l) => l.id === id); return LESSONS[i + 1] || null; };

/* ── 줄 만들기 ───────────────────────────── */
const ALL_CONS = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ', 'ㄲ', 'ㄸ', 'ㅃ', 'ㅆ', 'ㅉ'];
const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const syl = (c, v, j = '') => String.fromCharCode(0xac00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(j));
const fits = (w, allowed) => symbolsOf(w).every((s) => allowed.has(s) || PUNCT.has(s));
/** 한 줄이 너무 길지 않게 낱말을 이어 붙여요 */
function packLines(items, maxLen = 18, maxLines = 6) {
  const lines = [];
  let cur = '';
  for (const w of items) {
    if (cur && (cur + ' ' + w).length > maxLen) { lines.push(cur); cur = ''; if (lines.length >= maxLines) break; }
    cur = cur ? cur + ' ' + w : w;
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}
/** 같은 종류(자음끼리 · 모음끼리) 낱자 묶음. 붙어서 글자가 되지 않게 해요 */
function jamoGroup(keys, n) {
  for (let t = 0; t < 30; t++) {
    let g = '';
    for (let i = 0; i < n; i++) g += pick(keys);
    if (makeGuide(g).ok) return g;
  }
  return keys[0];
}
function jamoLines(fresh, learned) {
  const cons = fresh.filter((k) => !VOWELS.has(k)), vows = fresh.filter((k) => VOWELS.has(k));
  const oldCons = learned.filter((k) => !VOWELS.has(k) && !fresh.includes(k));
  const oldVows = learned.filter((k) => VOWELS.has(k) && !fresh.includes(k));
  const same = cons.length ? cons : vows;
  const lines = [];
  lines.push(same.map((k) => k + k + k).join(' '));                      // ㅁㅁㅁ ㄴㄴㄴ …
  lines.push(packLines(shuffle([...same, ...same]).map((k) => k + k), 18)[0]);
  const pool = same.length >= 4 ? same : [...same, ...same, ...(cons.length ? oldCons : oldVows).slice(0, 3)];
  for (let i = 0; i < 3; i++) lines.push(Array.from({ length: 5 }, () => jamoGroup(pool, 2 + (i > 0 ? 1 : 0))).join(' '));
  // 마지막 줄: 배운 글쇠로 만든 글자(자음+모음)
  return [...lines, ...sylLines(learned, fresh, 1)];
}
/** 배운 자음·모음으로 만든 글자 묶음(뜻 없는 소리 글자) */
function sylLines(learned, fresh = [], n = 2) {
  const cons = learned.filter((k) => ALL_CONS.includes(k) && CHO.includes(k));
  const vows = learned.filter((k) => VOWELS.has(k));
  if (!cons.length || !vows.length) return [];
  const fc = fresh.filter((k) => cons.includes(k)), fv = fresh.filter((k) => vows.includes(k));
  const out = [];
  for (let l = 0; l < n; l++) {
    const items = Array.from({ length: 6 }, () => {
      const c = fc.length && Math.random() < 0.6 ? pick(fc) : pick(cons);
      const v = fv.length && Math.random() < 0.6 ? pick(fv) : pick(vows);
      return syl(c, v);
    });
    out.push(items.join(' '));
  }
  return out;
}
/** 배운 글쇠만으로 칠 수 있는 낱말(새 글쇠가 든 낱말 먼저) */
function wordsFor(learned, fresh = [], opts = {}) {
  const A = new Set(learned);
  let ws = WORD_POOL.filter((w) => fits(w, A));
  if (!opts.allowCompound) ws = ws.filter((w) => !hasCompoundVowel(w) && !hasCompoundJong(w));
  if (opts.only) ws = ws.filter(opts.only);
  const F = new Set(fresh);
  const withFresh = ws.filter((w) => symbolsOf(w).some((s) => F.has(s)));
  return [...shuffle(withFresh), ...shuffle(ws.filter((w) => !withFresh.includes(w)))];
}

/** 연습 판 하나의 줄 목록 만들기 */
export function buildLines(lesson) {
  const learned = lesson.learned || [];
  switch (lesson.kind) {
    case 'jamo': return jamoLines(lesson.keys, learned);
    case 'syl': {
      const ws = wordsFor(learned, lesson.keys);
      return [...sylLines(learned, lesson.keys, 2), ...packLines(ws, 16, 4)];
    }
    case 'word': return [...sylLines(learned, [], 1), ...packLines(wordsFor(learned), 16, 5)];
    case 'dbl': {
      const ws = wordsFor(learned, lesson.keys, { only: (w) => symbolsOf(w).some((s) => lesson.keys.includes(s)) });
      return [lesson.keys.join(' '), lesson.keys.map((k) => k + k).join(' '), ...sylLines(learned, lesson.keys, 1), ...packLines(ws, 16, 4)];
    }
    case 'cv': {
      const ws = wordsFor(learned, [], { allowCompound: true, only: (w) => hasCompoundVowel(w) && !hasCompoundJong(w) });
      return ['ㅘ ㅙ ㅚ ㅝ ㅞ ㅟ ㅢ', '와 왜 외 워 웨 위 의', ...packLines(ws, 16, 4)];
    }
    case 'cj': {
      const ws = wordsFor(learned, [], { allowCompound: true, only: (w) => hasCompoundJong(w) });
      return ['닭 흙 삶 값 몫 많 앉', ...packLines(ws, 16, 5)];
    }
    case 'theme': {
      const pool = lesson.theme === 'mix' ? ALL_WORDS : WORD_THEMES.find((t) => t.id === lesson.theme).words;
      return shuffle(pool).slice(0, 15);
    }
    case 'sent': return shuffle(SENTENCE_THEMES.find((t) => t.id === lesson.theme).lines).slice(0, 6);
    case 'text': return [...TEXTS.find((t) => t.id === lesson.theme).lines];
  }
  return [];
}

/* ── 떨어지는 낱말 게임 ───────────────────────────── */
const short = (w) => [...w].length <= 2 && !w.includes(' ');
export const RAIN_SETS = [
  { id: 'easy', name: '자리 글쇠', desc: '기본 자리·윗줄로 칠 수 있는 낱말', emoji: '🐣', words: () => wordsFor(L('homeL', 'homeR', 'reach', 'topL', 'topR')) },
  { id: 'short', name: '짧은 낱말', desc: '두 글자 낱말', emoji: '🐰', words: () => shuffle(WORD_POOL.filter((w) => short(w) && [...w].length === 2)) },
  { id: 'long', name: '긴 낱말', desc: '세 글자 넘는 낱말', emoji: '🐯', words: () => shuffle(ALL_WORDS.filter((w) => [...w].length >= 3)) },
];

/* ── 시험용 ───────────────────────────── */
export const __all = { WORD_POOL, EXTRA_WORDS, hasCompoundVowel, hasCompoundJong, wordsFor, fits };
