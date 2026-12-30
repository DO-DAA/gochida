/**
 * 고장 목록. 질문 화면의 보기와 요청서의 판정 · 할 일이 모두 여기서 나옴.
 * 문구는 일반적으로 알려진 원인과 조치. 사진이나 현장을 보고 내린 진단이 아님.
 */

/** 결론 세 가지. call=바로 사람을 부름, hire=수리를 맡김, try=먼저 직접 확인 */
export type Verdict = 'call' | 'hire' | 'try';

export type ItemKey =
  | 'faucet' | 'drain' | 'silicone' | 'screen' | 'electric' | 'door' | 'wall' | 'other';

export interface Symptom {
  key: string;
  label: string;
  verdict: Verdict;
  /** 결론 한 줄 */
  headline: string;
  /** 흔한 원인 */
  cause: string;
  /** 기다리는 동안 먼저 할 일. 위험을 줄이는 순서대로 */
  first?: string[];
  /** 도구 없이 해 볼 수 있는 확인 */
  checks?: string[];
  /** 직접 하면 안 되는 일 */
  avoid: string[];
  /** 기사에게 도움이 되는 사진 */
  photo: string;
  /**
   * 증상을 고르자마자 질문을 멈추고 first부터 보여 줌.
   * do=조치한 뒤 이어서 답함, leave=대피와 119가 먼저, report=신고로 끝나고 요청서를 만들지 않음
   */
  gate?: 'do' | 'leave' | 'report';
  /** 요청서에 쓰는 이름이 고장 난 곳과 다를 때. 예: 변기 · 배수구 가운데 변기 */
  noun?: string;
  /** repairPriceGuides의 key. 그 증상에 맞는 작업이 없으면 비움 */
  guide?: string;
}

export interface Item {
  key: ItemKey;
  label: string;
  icon: 'droplet' | 'wave' | 'tile' | 'window' | 'plug' | 'door' | 'roller' | 'more';
  /** 요청서에 쓰는 이름 */
  noun: string;
  symptoms: Symptom[];
}

// 안전 수칙 화면과 요청서가 같은 문장을 씀. 한쪽만 고쳐 서로 달라지지 않게 함
/** 차단기를 내리라는 말보다 앞에 둠. 순서대로 따라 하다 젖은 차단기함을 만지지 않게 함 */
const WET_BREAKER = '차단기함까지 젖었으면 만지지 말고 나와서 119에 신고하세요.';
/** 젖은 전기가 먼저, 물은 그다음 */
const WET_POWER = '콘센트나 전기제품 주변이 젖었으면 마른 바닥에 서서 마른 손으로 차단기부터 내리세요.';
/** 전기가 살아 있는 젖은 곳에 손을 넣지 않게 밸브보다 앞에 둠 */
const STAY_OUT = '차단기를 못 내렸으면 젖은 곳에 들어가지 마세요.';
const valve = (near: string) => `${near} 밸브를 잠그세요. 못 잠그면 수도 계량기 옆 밸브를 잠그세요.`;
export const WATER_FIRST = [WET_BREAKER, WET_POWER, STAY_OUT, valve('가까운')];
export const POWER_FIRST = [
  '연기나 불꽃이 보이면 바로 나와서 119에 신고하세요.',
  '보이지 않으면 차단기를 내리고 다시 올리지 마세요.',
];
export const GAS_FIRST = [
  '라이터나 가스레인지를 켜지 말고, 전등과 환풍기 스위치도 만지지 마세요.',
  '가스 밸브를 잠그고 창문을 여세요.',
  '집 밖으로 나와서 119나 도시가스 회사에 신고하세요.',
];
export const WET_ELECTRIC_FIRST = [
  '연기나 불꽃이 보이거나 차단기함까지 젖었으면 바로 나와서 119에 신고하세요.',
  '젖은 콘센트나 전기제품은 만지지 말고 떨어지세요.',
  '차단기함 앞에 물이 없으면 마른 손으로 차단기를 내리세요. 물이 있으면 그대로 두고 관리사무소나 전기 기사를 부르세요.',
];
/** 사진에서 위험이 보였는데 고른 증상은 위험한 증상(gate)이 아닐 때. 무엇이 위험한지 몰라 어느 경우에나 맞는 것만 */
export const RISKY_FIRST = [
  '고장 난 곳은 만지지 말고 떨어지세요.',
  '연기나 불꽃이 보이거나 가스 냄새가 나면 바로 나와서 119에 신고하세요.',
  '전선이나 콘센트가 그을렸거나 젖었으면 마른 손으로 차단기를 내리고 다시 올리지 마세요.',
];
const NO_WIRES = '덮개를 열거나 전선을 만지는 일';

export const ITEMS: Item[] = [
  {
    key: 'faucet', label: '수전 · 싱크대', noun: '수전', icon: 'droplet',
    symptoms: [
      {
        key: 'leak', label: '물이 새요', verdict: 'hire', headline: '전기와 물부터 끊고 맡기세요', gate: 'do',
        cause: '패킹이나 카트리지가 닳았거나 연결 호스가 풀린 경우가 많습니다.',
        first: WATER_FIRST,
        avoid: ['벽 속 배관을 건드리는 일', '온수가 나오는 상태에서 분해하는 일'],
        photo: '물이 맺히는 곳과 아래쪽 연결 부분',
        guide: 'faucet',
      },
      {
        key: 'weak', label: '물이 약하게 나와요', verdict: 'try', headline: '필터부터 확인해 보세요',
        cause: '수전 끝 필터에 이물질이 끼었거나 아래 밸브가 덜 열린 경우가 많습니다.',
        checks: ['수전 끝 필터를 돌려 빼고 이물질을 씻어 내세요.', '아래쪽 밸브가 끝까지 열렸는지 보세요.', '다른 수전도 약하면 관리사무소에 먼저 물어보세요.'],
        avoid: ['공구로 수전 몸통을 억지로 돌리는 일'],
        photo: '수전 전체와 아래쪽 밸브',
      },
      {
        key: 'loose', label: '손잡이가 헐거워요', verdict: 'hire', headline: '부품 교체를 맡기세요',
        cause: '손잡이 안쪽 나사가 풀렸거나 카트리지가 닳은 경우가 많습니다.',
        checks: ['손잡이 마개 안쪽 나사가 풀렸는지 보세요.'],
        avoid: ['밸브를 잠그지 않고 손잡이를 빼는 일'],
        photo: '손잡이 앞면과 제품 이름이 적힌 곳',
        guide: 'faucet',
      },
    ],
  },
  {
    key: 'drain', label: '변기 · 배수구', noun: '변기/배수구', icon: 'wave',
    symptoms: [
      {
        key: 'clog', label: '변기가 막혔어요', noun: '변기', verdict: 'try', headline: '한 번만 뚫어 보고, 안 되면 맡기세요',
        cause: '휴지나 물에 녹지 않는 것이 걸린 경우가 많습니다.',
        checks: ['물을 더 내리지 말고 수위가 내려가는지 보세요.', '압축기를 써도 그대로면 멈추고 맡기세요.'],
        avoid: ['서로 다른 세제를 섞어 붓는 일', '철사로 배관 안쪽을 긁는 일'],
        photo: '물이 찬 높이와 변기 전체',
        guide: 'plumbing',
      },
      {
        key: 'drain', label: '배수구가 막혔어요', noun: '배수구', verdict: 'try', headline: '거름망부터 빼 보고, 안 되면 맡기세요',
        cause: '머리카락이나 기름때가 걸린 경우가 많습니다.',
        checks: ['거름망을 빼서 걸린 것을 치우세요.', '물을 조금 부어 내려가는지 보세요.', '압축기를 써도 그대로면 멈추고 맡기세요.'],
        avoid: ['서로 다른 세제를 섞어 붓는 일', '철사로 배관 안쪽을 긁는 일'],
        photo: '물이 찬 높이와 배수구 주변',
        guide: 'plumbing',
      },
      {
        key: 'leak', label: '변기에서 물이 새요', noun: '변기', verdict: 'hire', headline: '전기와 물부터 끊고 맡기세요', gate: 'do',
        cause: '바닥 연결부나 물탱크 부품이 닳은 경우가 많습니다.',
        first: [WET_BREAKER, '비데나 콘센트가 젖었으면 마른 바닥에 서서 마른 손으로 차단기부터 내리세요.', STAY_OUT, valve('변기 옆'), '관리사무소에 알려 아랫집 누수도 확인하세요.'],
        avoid: ['변기를 직접 들어내는 일'],
        photo: '물이 고이는 바닥과 변기 옆면',
      },
      {
        key: 'smell', label: '배수구에서 냄새가 올라와요', noun: '배수구', verdict: 'try', headline: '물부터 부어 보세요',
        cause: '배수구 안에 고여 있어야 할 물이 말라 냄새가 올라오는 경우가 많습니다.',
        checks: ['오래 안 쓴 배수구에 물을 한 바가지 부으세요.', '거름망과 덮개를 씻고 하루 뒤 다시 맡아 보세요.'],
        avoid: ['서로 다른 세제를 섞어 붓는 일'],
        photo: '배수구 덮개를 연 모습',
      },
      {
        key: 'running', label: '변기 물이 멈추지 않아요', noun: '변기', verdict: 'hire', headline: '밸브를 잠그고 부품 교체를 맡기세요',
        cause: '물탱크 안 고무마개나 부레가 제대로 닫히지 않는 경우가 많습니다.',
        first: ['변기 옆 밸브를 잠그면 물이 멈춥니다.'],
        checks: ['물탱크 뚜껑을 열어 줄이 꼬였는지 보세요.'],
        avoid: ['물탱크 뚜껑을 바닥에 세워 두는 일'],
        photo: '물탱크 안쪽',
      },
    ],
  },
  {
    key: 'silicone', label: '타일 · 실리콘', noun: '타일/실리콘', icon: 'tile',
    symptoms: [
      {
        key: 'mold', label: '실리콘에 곰팡이가 폈어요', noun: '실리콘', verdict: 'try', headline: '닦아 보고, 안 지워지면 실리콘을 새로 바르세요',
        cause: '물기가 오래 남아 실리콘 속까지 곰팡이가 번진 경우가 많습니다.',
        checks: ['창문을 열고 곰팡이 제거제를 한 가지만 쓰세요.', '닦아도 검게 남으면 실리콘을 새로 쏴야 합니다.'],
        avoid: ['서로 다른 세제를 섞는 일', '문을 닫고 제거제를 쓰는 일'],
        photo: '곰팡이가 난 줄 전체',
        guide: 'silicone',
      },
      {
        key: 'gap', label: '실리콘이 떨어지거나 벌어졌어요', noun: '실리콘', verdict: 'hire', headline: '재시공을 맡기세요',
        cause: '실리콘이 굳어 갈라졌거나 바탕이 젖은 채로 시공된 경우가 많습니다.',
        first: ['벌어진 틈에 물이 닿지 않게 해 두세요.'],
        avoid: ['오래된 실리콘 위에 덧바르는 일'],
        photo: '벌어진 곳과 주변 전체',
        guide: 'silicone',
      },
      {
        key: 'tile', label: '타일이 깨졌어요', noun: '타일', verdict: 'hire', headline: '부분 교체를 맡기세요',
        cause: '타일 뒤가 비어 있거나 충격을 받은 경우가 많습니다.',
        first: ['깨진 조각에 다치지 않게 테이프로 덮어 두세요.'],
        avoid: ['깨진 타일을 억지로 떼어 내는 일'],
        photo: '깨진 타일과 같은 타일이 이어진 벽',
      },
    ],
  },
  {
    key: 'screen', label: '방충망 · 창문', noun: '창문', icon: 'window',
    symptoms: [
      {
        key: 'torn', label: '방충망이 찢어졌어요', noun: '방충망', verdict: 'hire', headline: '방충망 교체를 맡기세요',
        cause: '망이 삭았거나 걸려 찢어진 경우가 많습니다.',
        avoid: ['높은 층 바깥 창에서 방충망을 직접 떼는 일'],
        photo: '찢어진 곳과 창 전체, 줄자로 잰 가로 · 세로',
        guide: 'screen',
      },
      {
        key: 'off', label: '방충망이 빠졌어요', noun: '방충망', verdict: 'hire', headline: '떨어지기 전에 맡기세요',
        cause: '바퀴가 닳았거나 틀이 휘어 레일에서 벗어난 경우가 많습니다.',
        first: ['창밖으로 떨어지지 않게 창문을 닫아 두세요.'],
        avoid: ['높은 층에서 몸을 내밀고 다시 끼우는 일'],
        photo: '빠진 쪽 레일과 바퀴',
        guide: 'screen',
      },
      {
        key: 'stuck', label: '창문이 잘 안 닫혀요', verdict: 'try', headline: '레일부터 닦아 보세요',
        cause: '레일에 먼지가 끼었거나 바퀴 높이가 맞지 않는 경우가 많습니다.',
        checks: ['레일의 먼지와 모래를 치우고 다시 닫아 보세요.', '한쪽만 뜨면 바퀴 높이를 맞춰야 하니 맡기세요.'],
        avoid: ['창문을 발로 밀거나 들어서 끼우는 일'],
        photo: '창문을 닫았을 때 벌어진 틈',
      },
      {
        key: 'draft', label: '바람이 들어와요', verdict: 'hire', headline: '틈막이 교체를 맡기세요',
        cause: '창틀 고무나 털 모양 틈막이가 닳은 경우가 많습니다.',
        checks: ['창문 잠금장치가 끝까지 걸리는지 보세요.'],
        avoid: ['바깥쪽 창틀에 직접 실리콘을 쏘는 일'],
        photo: '바람이 드는 쪽 창틀',
      },
    ],
  },
  {
    key: 'electric', label: '조명 · 콘센트', noun: '전기', icon: 'plug',
    symptoms: [
      {
        key: 'dead', label: '불이 안 켜져요', noun: '조명', verdict: 'try', headline: '전구와 차단기부터 확인하세요',
        cause: '전구 수명이 다했거나 차단기가 내려간 경우가 많습니다.',
        checks: ['같은 방의 다른 전등과 콘센트도 안 되는지 보세요.', '내려간 차단기는 탄 냄새나 물기가 없을 때 한 번만 올리세요. 또 내려가면 더 올리지 마세요.', '차단기를 내리고 전구를 바꿔 끼워 보세요.'],
        avoid: [NO_WIRES],
        photo: '전등 전체와 스위치',
        guide: 'electric',
      },
      {
        key: 'flicker', label: '불이 깜빡여요', noun: '조명', verdict: 'hire', headline: '점검과 교체를 맡기세요',
        cause: '전등 안 부품 수명이 다했거나 접촉이 나쁜 경우가 많습니다.',
        checks: ['깜빡이는 전등이 하나인지 여러 개인지 보세요. 여러 개면 꼭 알리세요.'],
        avoid: [NO_WIRES],
        photo: '전등 전체와 제품 이름이 적힌 곳',
        guide: 'electric',
      },
      {
        key: 'burnt', label: '탄 냄새나 연기, 그을음이 있어요', verdict: 'call', headline: '연기가 보이면 나오고, 아니면 차단기를 내리세요',
        cause: '접촉이 나쁜 곳에서 열이 나는 상태일 수 있습니다. 불이 날 수 있습니다.',
        first: POWER_FIRST,
        avoid: [NO_WIRES, '확인하려고 전원을 다시 켜는 일'],
        photo: '그을린 자국. 차단기를 내린 뒤에 떨어져서 찍으세요',
        gate: 'leave',
      },
      {
        key: 'wet', label: '물에 젖었어요', verdict: 'call', headline: '젖은 곳에 가까이 가지 마세요',
        cause: '전기에 물이 닿으면 감전되거나 불이 날 수 있습니다.',
        first: WET_ELECTRIC_FIRST,
        avoid: [NO_WIRES, '말랐다고 바로 다시 켜는 일'],
        photo: '젖은 곳. 가까이 가지 말고 떨어져서 찍으세요',
        gate: 'leave',
      },
      {
        key: 'trip', label: '차단기가 자꾸 내려가요', verdict: 'call', headline: '올리지 말고 바로 부르세요', gate: 'do',
        cause: '전기가 새거나 한꺼번에 많이 쓰는 상태일 수 있습니다.',
        first: ['차단기를 억지로 올려 두지 마세요.', '마지막에 꽂은 가전제품의 플러그를 빼 두세요.'],
        avoid: [NO_WIRES, '차단기를 테이프로 고정하는 일'],
        photo: '차단기함 안에서 내려간 스위치',
      },
    ],
  },
  {
    key: 'door', label: '문 · 도어락', noun: '문', icon: 'door',
    symptoms: [
      {
        key: 'lock', label: '도어락이 안 돼요', noun: '도어락', verdict: 'try', headline: '건전지부터 바꿔 보세요',
        cause: '건전지가 다 닳은 경우가 많습니다.',
        checks: ['안쪽 덮개를 열어 건전지를 모두 새것으로 바꾸세요.', '밖에 있다면 단자에 9V 건전지를 대고 번호를 눌러 보세요. 단자가 있는 제품만 됩니다.'],
        avoid: ['도어락을 분해하는 일'],
        photo: '도어락 안팎과 제품 이름',
      },
      {
        key: 'close', label: '문이 잘 안 닫혀요', verdict: 'hire', headline: '경첩 조정을 맡기세요',
        cause: '경첩 나사가 풀려 문이 처졌거나 문틀이 틀어진 경우가 많습니다.',
        checks: ['경첩 나사가 튀어나왔는지 보세요. 풀렸으면 드라이버로 조여 보세요.'],
        avoid: ['문을 통째로 떼어 내는 일'],
        photo: '문과 문틀이 닿는 곳, 경첩',
        guide: 'door',
      },
      {
        key: 'noise', label: '소리가 나요', verdict: 'try', headline: '경첩에 윤활제를 뿌려 보세요',
        cause: '경첩이 말랐거나 나사가 풀린 경우가 많습니다.',
        checks: ['경첩에 윤활제를 조금 뿌리고 문을 여러 번 움직이세요.', '나사가 풀렸으면 조이세요.'],
        avoid: ['식용유를 바르는 일'],
        photo: '소리가 나는 경첩',
        guide: 'door',
      },
      {
        key: 'handle', label: '손잡이가 헐거워요', verdict: 'try', headline: '나사를 조여 보세요',
        cause: '손잡이 고정 나사가 풀린 경우가 많습니다.',
        checks: ['손잡이 안쪽 나사를 드라이버로 조이세요.', '조여도 흔들리면 손잡이를 바꿔야 합니다.'],
        avoid: ['안에서 잠긴 채로 손잡이를 빼는 일'],
        photo: '손잡이 안팎과 문 두께',
        guide: 'door',
      },
    ],
  },
  {
    key: 'wall', label: '벽지 · 바닥', noun: '벽지/바닥', icon: 'roller',
    symptoms: [
      {
        key: 'wet', label: '벽이나 바닥이 젖었어요', noun: '누수', verdict: 'call', headline: '전기부터 끊고 관리사무소에 알리세요', gate: 'do',
        cause: '윗집이나 벽 속 배관에서 물이 새는 상태일 수 있습니다. 새는 곳부터 찾아야 합니다.',
        first: [WET_BREAKER, WET_POWER, STAY_OUT, '관리사무소와 윗집에 바로 알리고 젖은 곳을 날짜가 보이게 찍어 두세요.'],
        avoid: ['물이 새는 곳을 찾기 전에 도배부터 하는 일'],
        photo: '젖은 범위 전체와 천장',
      },
      {
        key: 'mold', label: '벽지에 곰팡이가 폈어요', noun: '벽지', verdict: 'hire', headline: '원인을 확인하고 맡기세요',
        cause: '벽이 차가워 물방울이 맺히거나 물이 새는 경우가 많습니다.',
        checks: ['만졌을 때 젖어 있으면 물이 새는지부터 확인하세요.', '가구를 벽에서 조금 떼고 창문을 자주 여세요.'],
        avoid: ['마른 곰팡이를 긁어 가루를 날리는 일'],
        photo: '곰팡이가 난 벽 전체',
        guide: 'wallpaper',
      },
      {
        key: 'lift', label: '벽지가 들뜨거나 찢어졌어요', noun: '벽지', verdict: 'hire', headline: '부분 보수를 맡기세요',
        cause: '풀이 마르거나 바탕이 고르지 않은 경우가 많습니다.',
        checks: ['남은 벽지가 있는지 찾아보세요. 있으면 보수가 쉽습니다.'],
        avoid: ['들뜬 곳을 칼로 넓게 잘라 내는 일'],
        photo: '들뜬 곳과 무늬가 보이는 벽',
        guide: 'wallpaper',
      },
      {
        key: 'floor', label: '장판이나 마루가 들떴어요', noun: '바닥', verdict: 'hire', headline: '부분 보수를 맡기세요',
        cause: '바닥에 습기가 찼거나 접착력이 떨어진 경우가 많습니다.',
        checks: ['눌렀을 때 물이 배어 나오면 누수인지부터 확인하세요.', '남은 장판이나 마루가 있는지 찾아보세요. 있으면 보수가 쉽습니다.'],
        avoid: ['들뜬 곳을 칼로 넓게 잘라 내는 일'],
        photo: '들뜬 곳과 무늬가 보이는 바닥',
      },
    ],
  },
  {
    key: 'other', label: '그 밖의 고장', noun: '', icon: 'more',
    symptoms: [
      {
        key: 'broken', label: '부서졌어요', verdict: 'hire', headline: '사진과 함께 물어보세요',
        cause: '고장 난 물건에 따라 원인이 다릅니다.',
        avoid: ['무거운 것을 혼자 들거나 떼어 내는 일'],
        photo: '부서진 곳과 전체 모습',
      },
      {
        key: 'noise', label: '소리가 나요', verdict: 'hire', headline: '소리를 녹음해 함께 보내세요',
        cause: '고장 난 물건에 따라 원인이 다릅니다.',
        checks: ['소리가 나는 때와 멈추는 때를 적어 두세요.'],
        avoid: ['기계를 켜 둔 채 덮개를 여는 일'],
        photo: '소리가 나는 곳',
      },
      {
        key: 'leak', label: '물이 새요', verdict: 'hire', headline: '전기와 물부터 끊고 맡기세요', gate: 'do',
        cause: '물이 새는 곳에 따라 원인이 다릅니다.',
        first: WATER_FIRST,
        avoid: ['벽이나 바닥을 직접 뜯는 일'],
        photo: '물이 나오는 곳과 젖은 범위',
      },
      {
        key: 'gas', label: '가스 냄새가 나요', verdict: 'call', headline: '창문을 열고 밖에서 신고하세요',
        cause: '가스가 새는 상태일 수 있습니다.',
        first: GAS_FIRST,
        avoid: ['불을 켜거나 스위치를 만지는 일', '집 안에서 전화하는 일'],
        photo: '',
        gate: 'report',
      },
    ],
  },
];

export const PLACES = ['주방', '욕실', '거실', '방', '베란다', '현관', '다른 곳'] as const;
export const SINCE = ['오늘', '며칠 됐어요', '한 달 넘었어요', '잘 모르겠어요'] as const;

export const findItem = (key: string) => ITEMS.find((i) => i.key === key);
export const findSymptom = (item: string, key: string) =>
  findItem(item)?.symptoms.find((s) => s.key === key);
