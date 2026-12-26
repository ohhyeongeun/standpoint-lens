    (function () {
      'use strict';

      var STORAGE_KEYS = {
        theme: 'standpoint_lens_theme_v1',
        bias: 'standpoint_lens_bias_v1',
        profile: 'standpoint_lens_profile_v1',
        community: 'standpoint_lens_community_v1',
        reactions: 'standpoint_lens_reactions_v1'
      };

      function safeRead(key, fallback) {
        try {
          var raw = window.localStorage.getItem(key);
          if (!raw) return fallback;
          return JSON.parse(raw);
        } catch (err) {
          return fallback;
        }
      }

      function safeWrite(key, value) {
        try {
          window.localStorage.setItem(key, JSON.stringify(value));
          return true;
        } catch (err) {
          return false;
        }
      }

      function esc(str) {
        return String(str == null ? '' : str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function showToast(message) {
        var region = document.getElementById('toastRegion');
        if (!region) return;
        var el = document.createElement('div');
        el.className = 'toast';
        el.textContent = message;
        region.appendChild(el);
        window.setTimeout(function () {
          if (el.parentNode) el.parentNode.removeChild(el);
        }, 2800);
      }

      // Custom confirmation modal (replaces confirm/alert)
      var pendingModalAction = null;
      function openConfirmModal(title, message, confirmLabel, onConfirm) {
        var modal = document.getElementById('confirmModal');
        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalMessage').textContent = message;
        document.getElementById('modalConfirmBtn').textContent = confirmLabel || '확인';
        pendingModalAction = onConfirm;
        modal.classList.add('open');
        document.getElementById('modalConfirmBtn').focus();
      }
      function closeConfirmModal() {
        var modal = document.getElementById('confirmModal');
        modal.classList.remove('open');
        pendingModalAction = null;
      }

      /* ===================== DATA ===================== */
      var BIAS_SCENARIOS = [
        {
          id: 'confirmation',
          shortName: '확증편향',
          enName: 'Confirmation Bias',
          title: '마음에 쏙 드는 기사를 발견한 순간',
          situation: '평소 관심 있던 정책이나 건강법에 대해 검색하던 중, 내 기존 생각과 정확히 일치하는 분석 글을 발견했습니다. 반대로 기존 생각과 다른 제목의 글도 바로 아래에 보입니다. 이때 가장 먼저 들기 쉬운 반응은 무엇인가요?',
          options: [
            {
              key: 'A',
              text: '‘역시 내 생각이 맞았구나’ 하며 그 글을 끝까지 읽고, 주변에도 바로 공유한다.',
              tag: '지름길이 강하게 작동하는 경향',
              feedback: '아주 자연스러운 반응입니다. 뇌는 에너지가 많이 드는 재검토 대신, 이미 가진 신념과 잘 맞는 정보를 우선 받아들이며 심리적 안정감을 지키려 합니다.',
              tip: '공유하기 전에 “이 주장에 반대되는 가장 단단한 근거 하나만 찾아본다면 무엇일까?”라고 10초만 질문해 보세요.'
            },
            {
              key: 'B',
              text: '찬성 글은 꼼꼼히 읽지만, 반대 글은 ‘출처가 편향됐을 것 같다’며 제목만 보고 넘긴다.',
              tag: '선택적 검증 경향',
              feedback: '우리는 내가 동의하지 않는 글에는 엄격한 돋보기를, 동의하는 글에는 너그러운 시선을 적용하는 경향(불균형 검증)을 누구나 가지고 있습니다.',
              tip: '동의하는 글의 출처와 한계를 반대 글과 똑같은 기준으로 체크해 보면 생각의 균형이 빠르게 잡힙니다.'
            },
            {
              key: 'C',
              text: '잠시 멈추고, 반대 제목의 글에서 상대가 가장 걱정하는 지점 한 문장만이라도 확인해 본다.',
              tag: '의식적 멈춤 경향',
              feedback: '확증편향의 자동 반응을 의식적으로 늦추는 좋은 습관입니다. 물론 바쁘거나 지칠 때는 누구든 A나 B로 돌아갈 수 있다는 점을 기억해도 좋습니다.',
              tip: '반대 글을 읽을 때는 ‘반박할 거리’ 대신 ‘내가 놓쳤던 전제 조건’을 찾는다고 마음을 먹으면 훨씬 수월합니다.'
            }
          ]
        },
        {
          id: 'availability',
          shortName: '가용성 휴리스틱',
          enName: 'Availability Heuristic',
          title: '최근 뉴스가 계속 떠오를 때',
          situation: '이번 주 내내 특정 사고나 사건(예: 전기차 화재, 길거리 안전 이슈, 항공기 난기류 등)이 뉴스와 SNS 상단에 반복적으로 올라왔습니다. 다음 주 비슷한 상황을 앞두고 어떤 생각이 가장 먼저 드나요?',
          options: [
            {
              key: 'A',
              text: '요즘 이런 일이 부쩍 늘어난 것 같아, 실제보다 훨씬 자주 일어날까 봐 불안해진다.',
              tag: '생생한 기억에 무게가 실림',
              feedback: '감정이 강하게 실렸거나 최근에 자주 본 장면일수록 뇌는 ‘잘 떠오른다 = 자주 일어난다’고 빠르게 계산합니다. 이것이 가용성 휴리스틱입니다.',
              tip: '‘뉴스 노출 빈도’와 ‘실제 발생 비율(전체 건수 대비 분모)’을 잠시 분리해서 떠올려 보세요.'
            },
            {
              key: 'B',
              text: '구체적인 확률은 모르지만, 혹시 모르니 당분간은 최대한 피하는 쪽이 마음 편하다.',
              tag: '안전 우선 반응',
              feedback: '불확실할 때 손실을 줄이려는 신중한 본능입니다. 특히 나나 가족과 연결된 일일수록 이 마음은 자연스럽게 커집니다.',
              tip: '불안을 억누르기보다 “실제 공식 통계에서 비교 대상(예: 자동차 vs 비행기)과 비교하면 어느 정도인지” 한 번만 확인해 보세요.'
            },
            {
              key: 'C',
              text: '보도가 집중되면 착시효과가 생길 수 있으니, 최근 몇 년 치 추세나 전체 비율을 떠올려 본다.',
              tag: '기저율(Base Rate) 점검 경향',
              feedback: '생생한 개별 사례보다 전체 맥락(기저율)을 함께 보려는 접근입니다. 다만 드물지만 치명적인 위험은 별도로 대비하는 균형도 중요합니다.',
              tip: '주변 사람이 과하게 불안해할 때 “통계적으로는 낮다”고만 말하기보다, 먼저 그 장면이 주는 불안을 공감해 주면 대화가 열립니다.'
            }
          ]
        },
        {
          id: 'fae',
          shortName: '근본적 귀인 오류',
          enName: 'Fundamental Attribution Error',
          title: '약속이나 마감에 늦은 두 사람',
          situation: '중요한 모임에 동료가 20분 늦었고, 별다른 설명 없이 허겁지겁 자리에 앉았습니다. 반대로 지난주에는 내가 예상치 못한 정체 때문에 20분 늦었습니다. 이때 마음속 해석은 어떻게 달라지나요?',
          options: [
            {
              key: 'A',
              text: '나는 어쩔 수 없는 상황 때문이었지만, 저 사람은 원래 시간 관리나 배려가 부족해 보인다.',
              tag: '상대는 성향, 나는 상황으로 해석',
              feedback: '타인의 행동은 그 사람의 ‘성격·태도’에서, 나의 행동은 ‘외부 상황’에서 원인을 찾는 매우 보편적인 인지 현상입니다.',
              tip: '누군가의 실수가 거슬릴 때 “만약 나였다면 어떤 피치 못할 상황이 있었을까?”라는 가설을 하나만 더 보태 보세요.'
            },
            {
              key: 'B',
              text: '요즘 바쁜 건 알지만, 그래도 중요한 날엔 미리 출발하는 성의가 조금 아쉬웠다고 느낀다.',
              tag: '부분적 성향 추론',
              feedback: '상대의 상황 가능성은 열어두되, 행동의 결과(기다림) 때문에 아쉬움이 성격 평가로 번지기 쉬운 자연스러운 경계선입니다.',
              tip: '사람 자체를 평가하기보다 ‘늦을 때 미리 연락이 없었던 행동’처럼 관찰 가능한 사실에만 집중해 대화해 보세요.'
            },
            {
              key: 'C',
              text: '‘무슨 급한 일이 생겼나 보다’ 하고, 먼저 숨을 고를 수 있게 상황을 물어본다.',
              tag: '상황적 요인 우선 고려',
              feedback: '보이지 않는 외부 맥락을 먼저 열어두는 관점입니다. 반복되는 패턴이라면 그때 경계나 규칙을 차분히 조율하면 됩니다.',
              tip: '이 습관을 사회 이슈에도 확장해 “저 사람들은 왜 저렇게 말할까?” 대신 “어떤 상황이면 저런 선택이 합리적일까?”로 바꿔 보세요.'
            }
          ]
        },
        {
          id: 'anchoring',
          shortName: '앵커링',
          enName: 'Anchoring Effect',
          title: '처음 본 숫자가 머리에서 떠나지 않을 때',
          situation: '중고 노트북을 찾던 중 한 판매자가 ‘120만 원’에 올렸다가 ‘90만 원으로 급처’라고 수정한 글을 보았습니다. 적정 시세는 아직 확인하지 못했습니다. 이때 드는 첫 느낌은 어떤가요?',
          options: [
            {
              key: 'A',
              text: '30만 원이나 내려왔으니 꽤 괜찮은 가격 같다는 느낌이 먼저 든다.',
              tag: '초기 기준점에 끌림',
              feedback: '처음 제시된 숫자(120만 원)가 머릿속에 닻(Anchor)처럼 내려가, 이후 모든 할인폭과 적정성을 그 숫자와 비교해 평가하게 됩니다.',
              tip: '할인율이나 이전 가격을 가린 채, “지금 적힌 90만 원 자체만 보고 내가 이 물건을 사고 싶은가?”라고 다시 물어보세요.'
            },
            {
              key: 'B',
              text: '조금 비싼가 싶다가도, 혹시 120만 원짜리 좋은 사양이라서 그런지 계속 비교하게 된다.',
              tag: '숫자에 따른 가치 추정',
              feedback: '정보가 부족할수록 우리는 처음 눈에 들어온 숫자를 ‘품질의 신호’로 활용하려는 경향이 강합니다.',
              tip: '결정을 내리기 전에 정반대의 기준점(예: 50만 원대 대안 모델)을 의도적으로 한 번 더 찾아보면 닻의 힘이 약해집니다.'
            },
            {
              key: 'C',
              text: '판매자가 처음 적은 가격은 일단 무시하고, 비슷한 조건의 실제 거래가 3건부터 따로 확인한다.',
              tag: '독립적 기준 재설정',
              feedback: '상대가 놓은 닻에서 벗어나 독립적인 기준선을 세우는 효과적인 전략입니다. 협상이나 정책 수치 평가에서도 똑같이 유용합니다.',
              tip: '뉴스에서 ‘기존 예산 대비 증감’이나 ‘목표치’가 제시될 때도 절대 규모와 비교 대상을 함께 확인해 보세요.'
            }
          ]
        },
        {
          id: 'statusquo',
          shortName: '현상유지 편향',
          enName: 'Status Quo Bias',
          title: '바꾸는 게 나을 것 같지만 망설여질 때',
          situation: '지금 쓰는 통신 요금제나 업무 방식보다 더 저렴하고 효율적인 대안이 있다는 걸 알게 되었습니다. 다만 바꾸려면 30분 정도 절차를 밟고 며칠간 적응해야 합니다. 어떤 선택이 가장 끌리나요?',
          options: [
            {
              key: 'A',
              text: '지금도 크게 불편하지 않은데 굳이 건드렸다가 문제가 생기면 귀찮으니 그대로 둔다.',
              tag: '익숙함에 대한 강한 선호',
              feedback: '우리 뇌는 바꿈으로써 얻을 ‘잠재적 이득’보다, 바꿨다가 겪을 ‘작은 불편이나 손실’을 훨씬 크게 계산합니다.',
              tip: '“지금 상태를 유지하는 것도 사실은 매달 비용을 지불하는 또 하나의 선택”이라고 바꿔 말해 보세요.'
            },
            {
              key: 'B',
              text: '바꿀 생각은 있지만, ‘이번 주말에 해야지’ 하고 자꾸 다음 달로 미루게 된다.',
              tag: '전환 비용에 따른 미루기',
              feedback: '큰 결심이 아니라 ‘작은 마찰 비용(가입·설정·적응)’이 행동을 멈추게 합니다. 정책이나 제도 개편을 둘러싼 갈등도 종종 여기서 시작됩니다.',
              tip: '전체 전환 대신 “한 달만 테스트해 본다”처럼 되돌릴 수 있는 작은 실험으로 쪼개 보세요.'
            },
            {
              key: 'C',
              text: '안 바꿀 때의 비용과 바꿨을 때의 번거로움을 종이에 적고, 일정 기간 뒤 되돌릴 수 있는지 따져본다.',
              tag: '기회비용과 번거로움 저울질',
              feedback: '현상유지도 하나의 선택지로 올려놓고 비교하는 방식입니다. 반대로, 새 방식이 누군가에게는 큰 불안일 수 있음도 이해하면 대화가 부드러워집니다.',
              tip: '변화를 제안할 때는 “왜 바뀌어야 하는가”만큼 “전환 과정의 위험을 어떻게 줄여 줄 것인가”를 함께 말해 보세요.'
            }
          ]
        },
        {
          id: 'ingroup',
          shortName: '내집단 편향',
          enName: 'In-Group Bias',
          title: '우리 쪽과 저쪽이 비슷한 실수를 했을 때',
          situation: '내가 속한 모임(부서·세대·지역·동호회 등)과 평소 거리를 두던 다른 모임이 똑같이 예산 집행 실수를 저질렀습니다. 이때 처음 떠오르는 문장은 무엇에 가까운가요?',
          options: [
            {
              key: 'A',
              text: '우리 쪽은 ‘일하다 보면 그럴 수도 있는 착오’ 같고, 저쪽은 ‘원래 관리가 허술한 것’ 같다.',
              tag: '내집단에 더 너그러운 이중 잣대',
              feedback: '같은 인간 집단인데도 ‘우리’에게는 선한 의도와 예외를, ‘저쪽’에게는 본질적 결함을 먼저 부여하기 쉽습니다. 소속감을 지키려는 오래된 심리입니다.',
              tip: '‘주어 바꾸기 테스트’를 해 보세요. 뉴스 속 집단 이름 자리에 내가 아끼는 집단을 넣어도 같은 비판을 할지 확인해 보는 방법입니다.'
            },
            {
              key: 'B',
              text: '저쪽 실수가 훨씬 크게 들리고, 우리 쪽 실수는 ‘왜 그런 맥락이었는지’ 먼저 설명하고 싶어진다.',
              tag: '맥락 제공의 비대칭성',
              feedback: '우리는 내가 속한 집단의 내부 사정은 잘 알고 있어 변명이 자연스럽게 떠오르지만, 다른 집단은 겉으로 드러난 한 장면만 보게 됩니다.',
              tip: '비슷한 문제를 겪는 다른 집단의 ‘내부 사정 한 가지’만 들어 보아도 감정의 온도가 눈에 띄게 낮아집니다.'
            },
            {
              key: 'C',
              text: '두 집단 모두 똑같은 구조적 구멍이나 압박 때문에 실수했을 가능성을 먼저 점검한다.',
              tag: '사람이 아닌 구조 점검',
              feedback: '집단 간 대립 구도에서 한 발 물러나 공통의 원인을 보는 시각입니다. 이렇게 하면 갈등이 ‘누가 더 나쁜가’에서 ‘어떻게 고칠까’로 옮겨갑니다.',
              tip: '논쟁 중 “저쪽 사람들은 다 그래”라는 말이 떠오르면 “그 집단 안에서 가장 합리적인 사람 한 명”을 떠올려 보세요.'
            }
          ]
        }
      ];

      var FAMILY_OPTIONS = [
        '독립 1인 가구',
        '부부·파트너 가구',
        '원가족 밀접',
        '자녀 양육 중',
        '부모·가족 돌봄 책임'
      ];

      var SIMULATOR_TOPICS = [
        {
          id: 'housing',
          category: '주거·부동산',
          title: '대출 규제 강화 & 도심 공급 확대',
          fact: '주거 안정을 목표로 가계대출 한도 관리(스트레스 DSR 등)를 강화하는 동시에, 도심·수도권 내 신규 주택 공급을 단계적으로 확대한다는 정책 방향이 발표되었습니다.',
          lenses: [
            {
              id: 'tenant',
              name: '무주택 청년·1인 가구',
              matchHint: 'incomeLow',
              risk: '내 집 마련 시기를 놓칠 불안 & 대출 문턱 상승',
              interpretation: '집값 과열이 진정되는 건 반갑지만, 정작 모아둔 자산이 적은 사람만 대출 규제로 사다리가 좁아진다고 느끼기 쉽습니다.',
              question: '‘자산이 적은 실수요자’가 실제로 들어갈 수 있는 진입로는 어디에 열려 있나요?'
            },
            {
              id: 'owner',
              name: '실거주 1주택·돌봄 가구',
              matchHint: 'familyCare',
              risk: '이사·학군 이동 제약 & 이자 부담 변동',
              interpretation: '당장 투기 목적이 아니라 부모 돌봄이나 자녀 학교 때문에 갈아타야 하는데, 거래 위축과 대출 제약이 생활 이동성을 막을까 걱정합니다.',
              question: '실거주 이사와 투기성 매수를 정책이 현실적으로 구분해 주고 있나요?'
            },
            {
              id: 'market',
              name: '시장·효율 중시 관점',
              matchHint: 'socialMarket',
              risk: '공급 지연 & 가격 신호 왜곡',
              interpretation: '수요를 인위적으로 누르면 일시적 진정은 되지만, 결국 규제 완화와 빠른 민간 공급이 병행되어야 장기적 가격 안정이 가능하다고 봅니다.',
              question: '발표된 공급 물량이 실제 입주까지 몇 년 안에 현실화될 수 있나요?'
            },
            {
              id: 'equity',
              name: '변화·분배·공동체 관점',
              matchHint: 'socialEquity',
              risk: '가계부채 시스템 위험 & 주거 불평등 심화',
              interpretation: '과도한 대출이 집값을 끌어올려 소득만으로 살 수 없는 구조를 굳혔기 때문에, 금융 건전성 관리와 공공임대·장기안정 주거 확충이 필수라고 봅니다.',
              question: '집을 ‘투자 자산’보다 ‘누구나 누릴 안전망’에 가깝게 만들 장치들이 충분한가요?'
            },
            {
              id: 'tradition',
              name: '신중·안정 중시 관점',
              matchHint: 'riskCautious',
              risk: '급격한 정책 변동에 따른 예측 불가능성',
              interpretation: '규제가 자주 바뀌면 가계도 건설사도 장기 계획을 세우기 어렵기 때문에, 일관되고 예측 가능한 속도 조절이 가장 중요하다고 봅니다.',
              question: '이 정책이 3~5년 뒤에도 흔들림 없이 유지될 사회적 합의가 있나요?'
            }
          ],
          sharedValue: '‘주거 때문에 삶의 안정과 미래 계획이 흔들리지 않아야 한다’는 마음은 다섯 시선 모두 같습니다.'
        },
        {
          id: 'ai',
          category: 'AI와 일자리',
          title: '생성형 AI 업무 도입 확대 & 채용 구조 변화',
          fact: '국내 여러 산업군에서 문서 작성, 코딩, 고객 응대 등에 생성형 AI 도구를 도입하는 비율이 늘고 있으며, 일부 기업은 신입·반복 업무 중심의 채용 비중과 요구 역량을 재조정하고 있습니다.',
          lenses: [
            {
              id: 'junior',
              name: '취업 준비생·주니어 직장인',
              matchHint: 'incomeLow',
              risk: '성장 기회(초급 업무) 축소 & 진입 장벽 상승',
              interpretation: '생산성이 높아진다는 말보다 “이제 막 경력을 쌓는 사람이 배울 첫 계단이 사라지는 건 아닐까”라는 불안이 먼저 다가옵니다.',
              question: 'AI가 초급 업무를 대신할 때, 다음 세대 전문가는 어디서 훈련받게 되나요?'
            },
            {
              id: 'business',
              name: '시장·효율·도전 중시 관점',
              matchHint: 'riskBold',
              risk: '기술 도입 지연에 따른 글로벌 경쟁력 약화',
              interpretation: '변화를 늦춘다고 사라질 일자리가 지켜지는 건 아니므로, 빠르게 도입해 새로운 부가가치와 더 나은 일자리를 만드는 편이 낫다고 봅니다.',
              question: 'AI를 활용해 절약한 시간과 비용이 실제 새로운 도전으로 이어지고 있나요?'
            },
            {
              id: 'safety',
              name: '공동체·분배 중시 관점',
              matchHint: 'socialEquity',
              risk: '생산성 과실의 편중 & 전환기 실업 충격',
              interpretation: '기술 발전의 이익은 특정 자본과 소수 숙련자에 집중되기 쉽기 때문에, 재교육 투자와 고용 안전망, 이익 공유 논의를 서둘러야 한다고 봅니다.',
              question: '전환기의 비용을 개인의 적응력에만 맡기지 않을 공동의 안전망이 있나요?'
            },
            {
              id: 'human',
              name: '전통·인문·관계 중시 관점',
              matchHint: 'worldviewTradition',
              risk: '인간적 신뢰, 윤리, 돌봄 가치의 약화',
              interpretation: '속도와 효율만으로 일을 재단하면 판단 책임, 공감, 장인정신처럼 사람을 사람답게 만드는 과정이 얇아질까 우려합니다.',
              question: '효율이 조금 떨어지더라도 끝까지 사람이 책임지고 남겨 두어야 할 영역은 무엇인가요?'
            },
            {
              id: 'caregiver',
              name: '돌봄·가족 책임 가구',
              matchHint: 'familyCare',
              risk: '일·가정 병행 중 학습 시간 부족',
              interpretation: '퇴근 후 돌봄 시간이 필요해 새 기술을 밤새 익힐 여유가 적기 때문에, 업무 시간 내 재교육과 유연근무가 함께 뒷받침되기를 바랍니다.',
              question: '배움의 속도를 따라가기 어려운 생활 환경에 있는 사람도 포용하고 있나요?'
            }
          ],
          sharedValue: '‘기술 변화 속에서도 사람이 존중받으며 일하고 다음 단계로 나아갈 수 있어야 한다’는 바람은 공통적입니다.'
        },
        {
          id: 'wage',
          category: '최저임금·물가',
          title: '최저임금 조정 논의와 체감 물가 부담',
          fact: '물가 상승과 생계비 부담이 이어지는 가운데, 매년 최저임금 수준을 두고 노동계의 생계 보장 요구와 영세 자영업·소상공인 측의 인건비 부담 호소가 동시에 제기되고 있습니다.',
          lenses: [
            {
              id: 'worker',
              name: '저임금 노동자·1인 가구',
              matchHint: 'incomeLow',
              risk: '실질임금 하락 & 기본 생계 유지 어려움',
              interpretation: '월세와 식료품 값이 오른 만큼 임금이 따라오지 않으면, 열심히 일해도 생활을 유지할 수 없다는 절박함을 가장 먼저 느낍니다.',
              question: '주 40시간 성실히 일했을 때 최소한의 안정된 삶을 꾸릴 수 있는 기준은 얼마인가요?'
            },
            {
              id: 'sme',
              name: '영세 자영업·소상공인',
              matchHint: 'riskCautious',
              risk: '폐업 위험 & 임대료·원자재·인건비 삼중 압박',
              interpretation: '일하는 분들의 사정을 모르는 게 아니라, 내 가게의 순이익이 이미 줄어든 상태에서 인건비와 주휴수당 부담까지 겹치면 버티기 힘들다고 느낍니다.',
              question: '인건비 인상분의 충격을 영세 점주 혼자 떠안지 않도록 임대료·수수료 구조도 함께 보고 있나요?'
            },
            {
              id: 'market',
              name: '시장·데이터 분석 관점',
              matchHint: 'thinkingAnalytical',
              risk: '단기 고용 축소 & 자동화 가속',
              interpretation: '급격한 인상은 일부 취약 계층의 근로시간 단축이나 무인화 전환을 앞당길 수 있어, 업종별·지역별 지불 능력과 고용 효과를 데이터로 봐야 한다고 봅니다.',
              question: '임금이 오른 사람과 근무시간이 줄어든 사람의 전체 순효과를 어떻게 살필 수 있을까요?'
            },
            {
              id: 'solidarity',
              name: '공동체·분배 중시 관점',
              matchHint: 'socialEquity',
              risk: '소득 양극화 & 내수 소비 위축',
              interpretation: '하위 소득층의 임금이 받쳐주어야 동네 상권 소비도 돌고 사회 전체의 신뢰가 지켜지므로, 최저임금은 비용이 아니라 경제의 바닥을 지탱하는 투자로 봅니다.',
              question: '대기업·프랜차이즈 본사·플랫폼과 영세 가맹점 간 분배 구조를 개선하면 해법이 넓어지지 않을까요?'
            }
          ],
          sharedValue: '‘열심히 일하는 노동자도, 버티며 가게를 지키는 사장님도 함께 무너지지 않아야 한다’는 마음은 같습니다.'
        },
        {
          id: 'welfare',
          category: '복지·세금',
          title: '고령화 가속에 따른 세금·사회보험 부담 논의',
          fact: '인구 고령화와 저출생 흐름이 이어지면서 국민연금·건강보험 재정의 지속가능성과, 복지 수준을 유지하기 위한 세금·보험료 부담 분담 방식이 핵심 의제로 논의되고 있습니다.',
          lenses: [
            {
              id: 'future',
              name: '청년·미래세대 관점',
              matchHint: 'incomeLow',
              risk: '내부담 증가 대비 미래 수급 불확실성',
              interpretation: '당장 내야 할 보험료는 늘어나는데 내가 노인이 되었을 때 같은 혜택을 받을 수 있을지에 대한 신뢰가 부족해 형평성 문제를 먼저 떠올립니다.',
              question: '세대 간 부담과 혜택의 균형이 지금 기준으로 투명하게 공개되고 있나요?'
            },
            {
              id: 'senior',
              name: '돌봄·부양 책임 가구',
              matchHint: 'familyCare',
              risk: '부모 의료·간병비 급증 & 가계 파탄 위험',
              interpretation: '공적 안전망이 약해지면 결국 의료비와 간병 부담이 가족 개인에게 쏟아지므로, 아플 때 무너지지 않게 하는 최소한의 보호 장치가 절실하다고 느낍니다.',
              question: '만약 내 가족이 장기 간병이 필요해진다면, 개인 저축만으로 얼마나 버틸 수 있을까요?'
            },
            {
              id: 'fiscal',
              name: '재정 안정·시장 중심 관점',
              matchHint: 'socialMarket',
              risk: '재정 적자 누적 & 경제 활력 저하',
              interpretation: '세율과 보험료를 계속 올리기보다, 지출 효율화와 성장 동력 확보를 통해 재정의 지속가능성을 먼저 다져야 다음 세대에 빚을 넘기지 않는다고 봅니다.',
              question: '중복되거나 효과가 낮은 복지·보조 지출을 점검할 여지가 남아 있나요?'
            },
            {
              id: 'solidarity',
              name: '연대·공동체·신앙/인문 관점',
              matchHint: 'worldviewTradition',
              risk: '사회적 약자 고립 & 공동체 해체',
              interpretation: '누구나 늙고 아플 수 있는 유한한 존재이기에, 부담 능력이 조금 더 있는 사람이 함께 나누는 상호부조가 품격 있는 사회의 토대라고 봅니다.',
              question: '내 당장의 손익 계산을 넘어, 우리가 어떤 사회에서 함께 나이 들고 싶나요?'
            }
          ],
          sharedValue: '‘지금 아픈 이웃도, 앞으로 늙어갈 미래 세대도 모두 안전하게 살아갈 지속가능한 약속’을 찾고 있다는 점은 같습니다.'
        }
      ];

      var SEED_POSTS = [
        {
          id: 'seed-1',
          nickname: '익명의 세입자',
          lensTag: '1인·독립 가구',
          topic: '주거·부동산',
          myView: '월세 비중이 높아서 매달 빠져나가는 고정비 때문에 저축 속도가 더딥니다. 그래서 대출 문턱이나 전월세 안정 이야기에 가장 먼저 예민해집니다.',
          steelman: '다만 단기적인 규제만으로는 집을 짓는 공급자의 유인이 줄어 몇 년 뒤 더 큰 물량 부족으로 돌아올 수 있다는 우려도 충분히 일리가 있다고 느꼈습니다.',
          createdAt: '2026-12-25T14:20:00+09:00',
          counts: { empathy: 8, broadened: 12 },
          replies: [
            {
              id: 'r-101',
              nickname: '동네 작은 부동산',
              lensTag: '시장·효율 중시',
              text: '‘고정비가 저축 속도를 막는다’는 표현을 보니 왜 규제 완화에 신중하신지 훨씬 구체적으로 와닿았습니다.',
              createdAt: '2026-12-25T18:05:00+09:00'
            }
          ]
        },
        {
          id: 'seed-2',
          nickname: '밤늦게 퇴근하는 팀장',
          lensTag: '돌봄·가족 경험',
          topic: 'AI와 일자리',
          myView: '업무가 몰릴 때 AI 덕분에 보고서 초안 시간이 줄어 아이와 저녁을 먹을 수 있게 됐습니다. 솔직히 당장은 고마운 마음이 큽니다.',
          steelman: '하지만 제가 초안을 써 보며 익혔던 업무 감각을 이제 막 들어온 신입들은 배울 기회가 줄어들고 있다는 지적은 무겁게 다가옵니다.',
          createdAt: '2026-12-24T21:10:00+09:00',
          counts: { empathy: 11, broadened: 9 },
          replies: []
        },
        {
          id: 'seed-3',
          nickname: '골목 카페 사장',
          lensTag: '신중·안정 중시',
          topic: '최저임금·물가',
          myView: '원두와 우유값, 전기료가 다 올라서 인건비 인상 뉴스가 나오면 밤에 잠이 잘 안 옵니다. 직원들과 오래 일하고 싶은데 여력이 줄어듭니다.',
          steelman: '그러면서도 최저임금으로 방세와 식비를 감당해야 하는 알바생 입장에서는 ‘그걸론 도저히 생활이 안 된다’는 말이 결코 과장이 아니라는 걸 매일 봅니다.',
          createdAt: '2026-12-23T11:30:00+09:00',
          counts: { empathy: 15, broadened: 14 },
          replies: [
            {
              id: 'r-102',
              nickname: '야간 알바 대학생',
              lensTag: '비공개',
              text: '사장님이 임금을 아끼려는 게 아니라 재료비랑 수수료 사이에서 버티시는 중이라는 걸 알고 나니 서로를 탓하기보다 구조를 같이 봐야겠어요.',
              createdAt: '2026-12-23T19:45:00+09:00'
            }
          ]
        },
        {
          id: 'seed-4',
          nickname: '조용한 서재',
          lensTag: '전통·신앙 렌즈',
          topic: '복지·세금',
          myView: '효율과 수익성만 따지기보다 약한 이들을 함께 돌보는 것이 공동체의 도리라고 믿습니다. 간병비나 의료비 때문에 가족이 무너지면 안 된다고 생각합니다.',
          steelman: '동시에 지금의 재정 계산을 투명하게 바로잡지 않으면, 선한 의도로 만든 제도가 오히려 다음 세대의 신뢰를 무너뜨릴 수 있다는 경고도 꼭 들어야 한다고 봅니다.',
          createdAt: '2026-12-22T09:15:00+09:00',
          counts: { empathy: 9, broadened: 10 },
          replies: []
        },
        {
          id: 'seed-5',
          nickname: '데이터 살펴보는 사람',
          lensTag: '세속·인문 렌즈',
          topic: '기타 일상',
          myView: '예전에는 통계나 숫자로 설명하지 않는 의견을 답답해하곤 했습니다. 그게 더 정확하고 빠르다고 믿었거든요.',
          steelman: '시나리오 점검을 해 보니, 숫자가 담지 못하는 개인의 트라우마나 지역별 맥락을 경험한 사람에게는 그 이야기가 훨씬 현실적인 데이터일 수 있겠다는 생각이 들었습니다.',
          createdAt: '2026-12-21T16:50:00+09:00',
          counts: { empathy: 13, broadened: 16 },
          replies: []
        }
      ];

      /* ===================== STATE ===================== */
      var state = {
        activeTab: 'bias',
        currentBiasIndex: 0,
        biasAnswers: safeRead(STORAGE_KEYS.bias, {}),
        profile: safeRead(STORAGE_KEYS.profile, {
          worldview: { value: 3, skipped: false },
          social: { value: 3, skipped: false },
          cognitive: { risk: 3, thinking: 3, skipped: false },
          family: { values: [], skipped: false },
          income: { value: 5, skipped: true }
        }),
        activeTopicId: SIMULATOR_TOPICS[0].id,
        leftLensId: SIMULATOR_TOPICS[0].lenses[0].id,
        rightLensId: SIMULATOR_TOPICS[0].lenses[3].id,
        compareSlider: 50,
        posts: loadInitialPosts(),
        userReactions: safeRead(STORAGE_KEYS.reactions, {}),
        topicFilter: '전체',
        lensFilter: 'ALL',
        searchQuery: '',
        sortOrder: 'newest',
        openReplies: {}
      };

      function loadInitialPosts() {
        var saved = safeRead(STORAGE_KEYS.community, null);
        if (Array.isArray(saved) && saved.length > 0) return saved;
        return JSON.parse(JSON.stringify(SEED_POSTS));
      }

      /* ===================== THEME ===================== */
      function applyTheme(theme) {
        var t = theme === 'dark' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', t);
        document.getElementById('themeIcon').textContent = t === 'dark' ? '☀️' : '🌙';
        document.getElementById('themeLabel').textContent = t === 'dark' ? '라이트' : '다크';
        safeWrite(STORAGE_KEYS.theme, t);
      }

      /* ===================== TABS ===================== */
      function switchTab(tabName) {
        state.activeTab = tabName;
        var btns = document.querySelectorAll('.tab-btn');
        var panels = document.querySelectorAll('.tab-panel');
        for (var i = 0; i < btns.length; i++) {
          var isSel = btns[i].getAttribute('data-tab') === tabName;
          btns[i].setAttribute('aria-selected', isSel ? 'true' : 'false');
        }
        for (var j = 0; j < panels.length; j++) {
          var isAct = panels[j].id === 'panel-' + tabName;
          panels[j].classList.toggle('active', isAct);
        }
        if (tabName === 'simulator') {
          renderSimulator();
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      /* ===================== MODULE 1: BIAS CHECK ===================== */
      function renderBiasModule() {
        var doneCount = 0;
        for (var i = 0; i < BIAS_SCENARIOS.length; i++) {
          if (state.biasAnswers[BIAS_SCENARIOS[i].id]) doneCount++;
        }

        document.getElementById('biasBadge').textContent = doneCount + '/' + BIAS_SCENARIOS.length;
        document.getElementById('biasProgressText').textContent =
          BIAS_SCENARIOS.length + '개 시나리오 중 ' + doneCount + '개 살펴봄';
        var pctBias = Math.round((doneCount / BIAS_SCENARIOS.length) * 100);
        var fillEl = document.getElementById('biasProgressFill');
        fillEl.className = 'progress-fill w-p' + (Math.round(pctBias / 5) * 5);

        // Pills
        var pillsHtml = '';
        for (var p = 0; p < BIAS_SCENARIOS.length; p++) {
          var sc = BIAS_SCENARIOS[p];
          var isActive = p === state.currentBiasIndex;
          var isDone = Boolean(state.biasAnswers[sc.id]);
          pillsHtml += '<button type="button" class="bias-pill ' +
            (isActive ? 'active ' : '') + (isDone ? 'done' : '') +
            '" data-bias-index="' + p + '">' +
            (isDone ? '✓ ' : '') + (p + 1) + '. ' + esc(sc.shortName) +
            '</button>';
        }
        document.getElementById('biasPills').innerHTML = pillsHtml;

        // Current scenario card
        var cur = BIAS_SCENARIOS[state.currentBiasIndex];
        var chosenKey = state.biasAnswers[cur.id] || null;
        var chosenOpt = null;

        var optHtml = '';
        for (var o = 0; o < cur.options.length; o++) {
          var opt = cur.options[o];
          var selected = chosenKey === opt.key;
          if (selected) chosenOpt = opt;
          optHtml += '<button type="button" class="option-btn ' + (selected ? 'selected' : '') +
            '" data-bias-option="' + esc(opt.key) + '">' +
            '<span class="option-letter">' + esc(opt.key) + '</span>' +
            '<span>' + esc(opt.text) + '</span>' +
            '</button>';
        }

        var feedbackHtml = '';
        if (chosenOpt) {
          feedbackHtml =
            '<div class="feedback-box">' +
              '<div class="feedback-head">' +
                '<h4 class="feedback-title">' + esc(cur.shortName) + ' (' + esc(cur.enName) + ')</h4>' +
                '<span class="chip chip-accent">' + esc(chosenOpt.tag) + '</span>' +
              '</div>' +
              '<p class="feedback-body">' + esc(chosenOpt.feedback) + '</p>' +
              '<div class="feedback-tip"><strong>디바이어싱 팁 ·</strong> ' + esc(chosenOpt.tip) + '</div>' +
            '</div>';
        }

        var prevDisabled = state.currentBiasIndex === 0 ? 'disabled' : '';
        var nextLabel = state.currentBiasIndex === BIAS_SCENARIOS.length - 1
          ? '요약 확인하기'
          : '다음 시나리오 →';

        document.getElementById('biasScenarioCard').innerHTML =
          '<div class="scenario-meta">' +
            '<span class="chip chip-blue">시나리오 ' + (state.currentBiasIndex + 1) + ' / ' + BIAS_SCENARIOS.length + '</span>' +
            '<span class="chip">' + esc(cur.shortName) + '</span>' +
          '</div>' +
          '<h3 class="scenario-title">' + esc(cur.title) + '</h3>' +
          '<p class="scenario-body">' + esc(cur.situation) + '</p>' +
          '<div class="options-list">' + optHtml + '</div>' +
          feedbackHtml +
          '<div class="nav-footer">' +
            '<button type="button" class="btn btn-secondary btn-sm" data-bias-nav="prev" ' + prevDisabled + '>← 이전</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-bias-nav="next">' + esc(nextLabel) + '</button>' +
          '</div>';

        // Summary card
        var summaryCard = document.getElementById('biasSummaryCard');
        if (doneCount >= 3) {
          summaryCard.classList.remove('hidden');
          var sumHtml = '';
          for (var s = 0; s < BIAS_SCENARIOS.length; s++) {
            var item = BIAS_SCENARIOS[s];
            var ansKey = state.biasAnswers[item.id];
            var ansObj = null;
            for (var k = 0; k < item.options.length; k++) {
              if (item.options[k].key === ansKey) ansObj = item.options[k];
            }
            sumHtml += '<div class="summary-item">' +
              '<h4>' + esc(item.shortName) + '</h4>' +
              '<p>' + (ansObj ? esc(ansObj.tag) : '아직 살펴보지 않음') + '</p>' +
              '</div>';
          }
          document.getElementById('biasSummaryGrid').innerHTML = sumHtml;
        } else {
          summaryCard.classList.add('hidden');
        }
      }

      /* ===================== MODULE 2: PROFILE ===================== */
      var WORLDVIEW_LABELS = [
        '전통·신앙 중심 (1/5)',
        '전통·신앙에 조금 더 가까움 (2/5)',
        '균형·다원 (3/5)',
        '세속·인문에 조금 더 가까움 (4/5)',
        '세속·경험·인문 중심 (5/5)'
      ];
      var SOCIAL_LABELS = [
        '안정·질서·시장 중심 (1/5)',
        '안정·시장에 조금 더 가까움 (2/5)',
        '실용·균형 (3/5)',
        '변화·공동체 책임에 조금 더 가까움 (4/5)',
        '변화·평등·공동체 책임 (5/5)'
      ];
      var RISK_LABELS = [
        '신중·위험회피 우선 (1/5)',
        '신중한 편 (2/5)',
        '신중과 도전의 균형 (3/5)',
        '열린 도전 편 (4/5)',
        '낙관·도전 우선 (5/5)'
      ];
      var THINKING_LABELS = [
        '직관·맥락 중심 (1/5)',
        '직관과 맥락에 무게 (2/5)',
        '직관과 분석의 혼합 (3/5)',
        '분석과 데이터에 무게 (4/5)',
        '분석·데이터 중심 (5/5)'
      ];

      function renderProfileModule() {
        var p = state.profile;

        // Worldview
        document.getElementById('skip-worldview').checked = Boolean(p.worldview.skipped);
        document.getElementById('range-worldview').value = p.worldview.value;
        document.getElementById('val-worldview').textContent = WORLDVIEW_LABELS[p.worldview.value - 1] || '';
        document.getElementById('wrap-worldview').classList.toggle('is-skipped', Boolean(p.worldview.skipped));
        document.querySelector('[data-skip-label="worldview"]').classList.toggle('skipped', Boolean(p.worldview.skipped));

        // Social
        document.getElementById('skip-social').checked = Boolean(p.social.skipped);
        document.getElementById('range-social').value = p.social.value;
        document.getElementById('val-social').textContent = SOCIAL_LABELS[p.social.value - 1] || '';
        document.getElementById('wrap-social').classList.toggle('is-skipped', Boolean(p.social.skipped));
        document.querySelector('[data-skip-label="social"]').classList.toggle('skipped', Boolean(p.social.skipped));

        // Cognitive
        document.getElementById('skip-cognitive').checked = Boolean(p.cognitive.skipped);
        document.getElementById('range-risk').value = p.cognitive.risk;
        document.getElementById('range-thinking').value = p.cognitive.thinking;
        document.getElementById('val-risk').textContent = RISK_LABELS[p.cognitive.risk - 1] || '';
        document.getElementById('val-thinking').textContent = THINKING_LABELS[p.cognitive.thinking - 1] || '';
        document.getElementById('wrap-cognitive').classList.toggle('is-skipped', Boolean(p.cognitive.skipped));
        document.querySelector('[data-skip-label="cognitive"]').classList.toggle('skipped', Boolean(p.cognitive.skipped));

        // Family
        document.getElementById('skip-family').checked = Boolean(p.family.skipped);
        document.getElementById('wrap-family').classList.toggle('is-skipped', Boolean(p.family.skipped));
        document.querySelector('[data-skip-label="family"]').classList.toggle('skipped', Boolean(p.family.skipped));
        var famHtml = '';
        for (var i = 0; i < FAMILY_OPTIONS.length; i++) {
          var fam = FAMILY_OPTIONS[i];
          var isAct = p.family.values.indexOf(fam) !== -1;
          famHtml += '<button type="button" class="choice-pill ' + (isAct ? 'active' : '') +
            '" data-family-opt="' + esc(fam) + '">' + esc(fam) + '</button>';
        }
        document.getElementById('familyChoices').innerHTML = famHtml;

        // Income
        document.getElementById('skip-income').checked = Boolean(p.income.skipped);
        document.getElementById('range-income').value = p.income.value;
        var incDesc = p.income.value <= 3 ? '완충 여력이 적은 편' : (p.income.value <= 7 ? '보통 수준의 완충 여력' : '상대적 완충 여력이 큰 편');
        document.getElementById('val-income').textContent = '체감 ' + p.income.value + '분위 (' + incDesc + ')';
        document.getElementById('wrap-income').classList.toggle('is-skipped', Boolean(p.income.skipped));
        document.querySelector('[data-skip-label="income"]').classList.toggle('skipped', Boolean(p.income.skipped));

        // Preview Meters
        var metersHtml = '';
        metersHtml += buildPreviewRow('세계관·신학관', p.worldview.skipped, WORLDVIEW_LABELS[p.worldview.value - 1], (p.worldview.value / 5) * 100);
        metersHtml += buildPreviewRow('정치·사회 성향', p.social.skipped, SOCIAL_LABELS[p.social.value - 1], (p.social.value / 5) * 100);
        metersHtml += buildPreviewRow('위험 태도 (비임상)', p.cognitive.skipped, RISK_LABELS[p.cognitive.risk - 1], (p.cognitive.risk / 5) * 100);
        metersHtml += buildPreviewRow('판단 방식 (비임상)', p.cognitive.skipped, THINKING_LABELS[p.cognitive.thinking - 1], (p.cognitive.thinking / 5) * 100);
        if (p.family.skipped || p.family.values.length === 0) {
          metersHtml += '<div class="lens-meter-row"><div class="lens-meter-top"><strong>가족·돌봄 환경</strong></div><div class="skipped-note">' +
            (p.family.skipped ? '비공개 (건너뜀)' : '선택 안 함') + '</div></div>';
        } else {
          metersHtml += '<div class="lens-meter-row"><div class="lens-meter-top"><strong>가족·돌봄 환경</strong></div>' +
            '<div class="chip-row">' +
            p.family.values.map(function (v) { return '<span class="chip chip-accent">' + esc(v) + '</span>'; }).join('') +
            '</div></div>';
        }
        metersHtml += buildPreviewRow('경제적 체감 여유', p.income.skipped, '체감 ' + p.income.value + '분위', (p.income.value / 10) * 100);

        document.getElementById('profilePreviewMeters').innerHTML = metersHtml;
      }

      function buildPreviewRow(label, skipped, text, pct) {
        if (skipped) {
          return '<div class="lens-meter-row"><div class="lens-meter-top"><strong>' + esc(label) + '</strong></div>' +
            '<div class="skipped-note">비공개 (건너뜀)</div></div>';
        }
        return '<div class="lens-meter-row">' +
          '<div class="lens-meter-top"><strong>' + esc(label) + '</strong><span class="meter-val">' + esc(text) + '</span></div>' +
          '<div class="lens-meter-track"><div class="lens-meter-fill w-p' + (Math.round(Math.max(10, Math.min(100, pct)) / 5) * 5) + '"></div></div>' +
          '</div>';
      }

      function saveProfile() {
        safeWrite(STORAGE_KEYS.profile, state.profile);
        renderProfileModule();
      }

      /* ===================== MODULE 3: SIMULATOR ===================== */
      function getCurrentTopic() {
        for (var i = 0; i < SIMULATOR_TOPICS.length; i++) {
          if (SIMULATOR_TOPICS[i].id === state.activeTopicId) return SIMULATOR_TOPICS[i];
        }
        return SIMULATOR_TOPICS[0];
      }

      function suggestLensFromProfile(topic) {
        var p = state.profile;
        var scores = {};
        for (var i = 0; i < topic.lenses.length; i++) {
          scores[topic.lenses[i].id] = 0;
        }
        topic.lenses.forEach(function (l) {
          if (l.matchHint === 'incomeLow' && !p.income.skipped && p.income.value <= 4) scores[l.id] += 3;
          if (l.matchHint === 'familyCare' && !p.family.skipped && p.family.values.indexOf('부모·가족 돌봄 책임') !== -1) scores[l.id] += 3;
          if (l.matchHint === 'familyCare' && !p.family.skipped && p.family.values.indexOf('자녀 양육 중') !== -1) scores[l.id] += 2;
          if (l.matchHint === 'socialMarket' && !p.social.skipped && p.social.value <= 2) scores[l.id] += 3;
          if (l.matchHint === 'socialEquity' && !p.social.skipped && p.social.value >= 4) scores[l.id] += 3;
          if (l.matchHint === 'worldviewTradition' && !p.worldview.skipped && p.worldview.value <= 2) scores[l.id] += 3;
          if (l.matchHint === 'riskCautious' && !p.cognitive.skipped && p.cognitive.risk <= 2) scores[l.id] += 2;
          if (l.matchHint === 'riskBold' && !p.cognitive.skipped && p.cognitive.risk >= 4) scores[l.id] += 2;
          if (l.matchHint === 'thinkingAnalytical' && !p.cognitive.skipped && p.cognitive.thinking >= 4) scores[l.id] += 2;
        });
        var best = topic.lenses[0].id;
        var bestScore = -1;
        for (var j = 0; j < topic.lenses.length; j++) {
          if (scores[topic.lenses[j].id] > bestScore) {
            bestScore = scores[topic.lenses[j].id];
            best = topic.lenses[j].id;
          }
        }
        return { lensId: best, matched: bestScore > 0 };
      }

      function renderSimulator() {
        var topic = getCurrentTopic();

        // Topic buttons
        var topicHtml = '';
        for (var i = 0; i < SIMULATOR_TOPICS.length; i++) {
          var t = SIMULATOR_TOPICS[i];
          topicHtml += '<button type="button" class="topic-card-btn ' + (t.id === topic.id ? 'active' : '') +
            '" data-topic-id="' + esc(t.id) + '">' +
            '<span class="topic-cat">' + esc(t.category) + '</span>' +
            '<span class="topic-name">' + esc(t.title) + '</span>' +
            '</button>';
        }
        document.getElementById('topicSelector').innerHTML = topicHtml;

        // Fact box
        document.getElementById('factBox').innerHTML =
          '<span class="fact-label">변하지 않는 사실 (중립 기준선)</span>' +
          '<p class="fact-text">' + esc(topic.fact) + '</p>';

        // Ensure valid lens ids
        var leftObj = null;
        var rightObj = null;
        for (var l = 0; l < topic.lenses.length; l++) {
          if (topic.lenses[l].id === state.leftLensId) leftObj = topic.lenses[l];
          if (topic.lenses[l].id === state.rightLensId) rightObj = topic.lenses[l];
        }
        if (!leftObj) {
          leftObj = topic.lenses[0];
          state.leftLensId = leftObj.id;
        }
        if (!rightObj || rightObj.id === leftObj.id) {
          rightObj = topic.lenses[topic.lenses.length - 1];
          if (rightObj.id === leftObj.id && topic.lenses.length > 1) rightObj = topic.lenses[1];
          state.rightLensId = rightObj.id;
        }

        // Lens cards
        var lensHtml = '';
        for (var k = 0; k < topic.lenses.length; k++) {
          var lens = topic.lenses[k];
          var cls = lens.id === leftObj.id ? 'is-mine' : (lens.id === rightObj.id ? 'is-steelman' : '');
          var badge = '';
          if (lens.id === leftObj.id) badge = '<span class="chip chip-accent">내 렌즈</span>';
          else if (lens.id === rightObj.id) badge = '<span class="chip chip-blue">반대 렌즈</span>';

          lensHtml += '<div class="lens-card ' + cls + '">' +
            '<div class="lens-card-head">' +
              '<h4>' + esc(lens.name) + '</h4>' + badge +
            '</div>' +
            '<span class="chip self-start">반응하는 위험: ' + esc(lens.risk) + '</span>' +
            '<p class="lens-detail">' + esc(lens.interpretation) + '</p>' +
            '<div class="lens-question"><strong>먼저 던지는 질문:</strong> ' + esc(lens.question) + '</div>' +
            '</div>';
        }
        document.getElementById('lensesGrid').innerHTML = lensHtml;

        // Compare selects
        var selLeft = document.getElementById('leftLensSelect');
        var selRight = document.getElementById('rightLensSelect');
        var optStrLeft = '';
        var optStrRight = '';
        for (var s = 0; s < topic.lenses.length; s++) {
          var lo = topic.lenses[s];
          optStrLeft += '<option value="' + esc(lo.id) + '" ' + (lo.id === leftObj.id ? 'selected' : '') + '>' + esc(lo.name) + '</option>';
          optStrRight += '<option value="' + esc(lo.id) + '" ' + (lo.id === rightObj.id ? 'selected' : '') + '>' + esc(lo.name) + '</option>';
        }
        selLeft.innerHTML = optStrLeft;
        selRight.innerHTML = optStrRight;

        // Slider opacity weighting
        var w = state.compareSlider; // 0 = full left, 100 = full right
        var leftOpacity = w <= 50 ? 1 : Math.max(0.42, 1 - ((w - 50) / 50) * 0.58);
        var rightOpacity = w >= 50 ? 1 : Math.max(0.42, 1 - ((50 - w) / 50) * 0.58);

        document.getElementById('sliderLeftLabel').textContent = '내 렌즈 (' + (100 - w) + '%)';
        document.getElementById('sliderRightLabel').textContent = '반대 렌즈 (' + w + '%)';
        document.getElementById('sliderMidLabel').textContent = w === 50 ? '균형 비교' : (w < 50 ? '내 시선 중심' : '반대 시선(Steel-man) 중심');

        var leftCard = document.getElementById('compareLeftCard');
        var rightCard = document.getElementById('compareRightCard');
        var leftStep = Math.round(leftOpacity * 10) * 10;
        var rightStep = Math.round(rightOpacity * 10) * 10;
        leftCard.className = 'compare-side-card side-left op-' + Math.max(40, Math.min(100, leftStep));
        rightCard.className = 'compare-side-card side-right op-' + Math.max(40, Math.min(100, rightStep));

        leftCard.innerHTML =
          '<span class="chip chip-accent mb-8">내 렌즈 · ' + esc(leftObj.name) + '</span>' +
          '<p class="compare-risk"><strong>먼저 마주하는 위험:</strong> ' + esc(leftObj.risk) + '</p>' +
          '<p class="compare-body">' + esc(leftObj.interpretation) + '</p>' +
          '<p class="compare-q-left"><strong>핵심 질문:</strong> ' + esc(leftObj.question) + '</p>';

        rightCard.innerHTML =
          '<span class="chip chip-blue mb-8">Steel-man 반대 렌즈 · ' + esc(rightObj.name) + '</span>' +
          '<p class="compare-risk"><strong>먼저 마주하는 위험:</strong> ' + esc(rightObj.risk) + '</p>' +
          '<p class="compare-body">' + esc(rightObj.interpretation) + '</p>' +
          '<p class="compare-q-right"><strong>핵심 질문:</strong> ' + esc(rightObj.question) + '</p>';

        document.getElementById('sharedValueBanner').innerHTML =
          '<strong>둘 다 지키고 싶은 공통의 가치 ·</strong> ' + esc(topic.sharedValue);
      }

      /* ===================== MODULE 4: COMMUNITY ===================== */
      var TOPIC_FILTERS = ['전체', '주거·부동산', 'AI와 일자리', '최저임금·물가', '복지·세금', '기타 일상'];

      function formatDateKR(iso) {
        try {
          var d = new Date(iso);
          if (isNaN(d.getTime())) return '최근';
          return d.getFullYear() + '.' +
            String(d.getMonth() + 1).padStart(2, '0') + '.' +
            String(d.getDate()).padStart(2, '0');
        } catch (err) {
          return '최근';
        }
      }

      function saveCommunity() {
        safeWrite(STORAGE_KEYS.community, state.posts);
        safeWrite(STORAGE_KEYS.reactions, state.userReactions);
      }

      function renderCommunity() {
        document.getElementById('communityBadge').textContent = String(state.posts.length);

        // Topic filter pills
        var pillHtml = '';
        for (var i = 0; i < TOPIC_FILTERS.length; i++) {
          var tf = TOPIC_FILTERS[i];
          pillHtml += '<button type="button" class="bias-pill ' + (state.topicFilter === tf ? 'active' : '') +
            '" data-topic-filter="' + esc(tf) + '">' + esc(tf) + '</button>';
        }
        document.getElementById('topicFilterPills').innerHTML = pillHtml;

        // Filter & Sort
        var q = state.searchQuery.trim().toLowerCase();
        var filtered = state.posts.filter(function (post) {
          if (state.topicFilter !== '전체' && post.topic !== state.topicFilter) return false;
          if (state.lensFilter !== 'ALL' && post.lensTag !== state.lensFilter) return false;
          if (q) {
            var hay = (post.nickname + ' ' + post.topic + ' ' + post.lensTag + ' ' + post.myView + ' ' + post.steelman).toLowerCase();
            if (hay.indexOf(q) === -1) return false;
          }
          return true;
        });

        filtered.sort(function (a, b) {
          if (state.sortOrder === 'broadened') {
            return (b.counts.broadened || 0) - (a.counts.broadened || 0);
          }
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

        var listEl = document.getElementById('postList');
        if (filtered.length === 0) {
          listEl.innerHTML = '<div class="empty-state">조건에 맞는 성찰 글이 없습니다. 필터를 바꾸거나 첫 글을 남겨 보세요.</div>';
          return;
        }

        var html = '';
        for (var p = 0; p < filtered.length; p++) {
          var post = filtered[p];
          var reacted = state.userReactions[post.id] || {};
          var repliesOpen = Boolean(state.openReplies[post.id]);
          var replyCount = Array.isArray(post.replies) ? post.replies.length : 0;

          var repliesHtml = '';
          if (repliesOpen) {
            var rItems = '';
            if (replyCount === 0) {
              rItems = '<p class="empty-reply">아직 남겨진 답변이 없습니다. 반대 렌즈에서 새롭게 이해한 점을 편하게 적어 보세요.</p>';
            } else {
              for (var r = 0; r < post.replies.length; r++) {
                var rep = post.replies[r];
                rItems += '<div class="reply-item">' +
                  '<div class="reply-meta">' +
                    '<strong>' + esc(rep.nickname) + '</strong>' +
                    '<span class="chip">' + esc(rep.lensTag || '비공개') + '</span>' +
                    '<span>' + esc(formatDateKR(rep.createdAt)) + '</span>' +
                  '</div>' +
                  '<div>' + esc(rep.text) + '</div>' +
                  '</div>';
              }
            }
            repliesHtml =
              '<div class="replies-box">' +
                '<div class="replies-title">반대 렌즈에서 이해한 점 (' + replyCount + ')</div>' +
                rItems +
                '<form class="reply-form" data-reply-form="' + esc(post.id) + '">' +
                  '<input type="text" name="replyNickname" maxlength="20" placeholder="닉네임 (선택)">' +
                  '<input type="text" name="replyText" maxlength="400" placeholder="이 글에서 새롭게 이해한 지점을 남겨 주세요..." required>' +
                  '<button type="submit" class="btn btn-primary btn-sm">등록</button>' +
                '</form>' +
              '</div>';
          }

          html +=
            '<article class="post-card">' +
              '<div class="post-head">' +
                '<div class="post-author-wrap">' +
                  '<span class="post-author">' + esc(post.nickname) + '</span>' +
                  '<span class="chip">' + esc(post.lensTag || '비공개') + '</span>' +
                  '<span class="chip chip-accent">' + esc(post.topic) + '</span>' +
                '</div>' +
                '<span class="post-date">' + esc(formatDateKR(post.createdAt)) + '</span>' +
              '</div>' +
              '<div class="post-body-grid">' +
                '<div class="post-col">' +
                  '<span class="post-col-label">내 시선</span>' +
                  '<div>' + esc(post.myView) + '</div>' +
                '</div>' +
                '<div class="post-col steelman-col">' +
                  '<span class="post-col-label">인정하는 반대 측의 가장 강한 논리 (Steel-man)</span>' +
                  '<div>' + esc(post.steelman) + '</div>' +
                '</div>' +
              '</div>' +
              '<div class="post-actions">' +
                '<button type="button" class="react-btn ' + (reacted.empathy ? 'active' : '') + '" data-react="empathy" data-post-id="' + esc(post.id) + '">' +
                  '🤝 공감해요 <strong>' + Number(post.counts.empathy || 0) + '</strong>' +
                '</button>' +
                '<button type="button" class="react-btn ' + (reacted.broadened ? 'active' : '') + '" data-react="broadened" data-post-id="' + esc(post.id) + '">' +
                  '💡 시야가 넓어졌어요 <strong>' + Number(post.counts.broadened || 0) + '</strong>' +
                '</button>' +
                '<button type="button" class="react-btn ' + (repliesOpen ? 'active' : '') + '" data-toggle-reply="' + esc(post.id) + '">' +
                  '💬 반대 렌즈에서 이해한 점 (' + replyCount + ')' +
                '</button>' +
              '</div>' +
              repliesHtml +
            '</article>';
        }

        listEl.innerHTML = html;
      }

      /* ===================== JSON IMPORT / EXPORT ===================== */
      function exportCommunityJson() {
        try {
          var payload = {
            app: 'standpoint-lens-community',
            version: 1,
            exportedAt: new Date().toISOString(),
            note: '민감한 개인 관점 프로필은 포함되지 않습니다.',
            posts: state.posts
          };
          var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = 'standpoint-community-snapshot.json';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
          showToast('커뮤니티 스냅샷 JSON 파일을 내보냈습니다.');
        } catch (err) {
          showToast('내보내기 중 문제가 발생했습니다.');
        }
      }

      function sanitizeImportedPosts(rawPosts) {
        if (!Array.isArray(rawPosts)) return null;
        var clean = [];
        var maxItems = Math.min(rawPosts.length, 100);
        for (var i = 0; i < maxItems; i++) {
          var p = rawPosts[i];
          if (!p || typeof p !== 'object') continue;
          if (typeof p.myView !== 'string' || typeof p.steelman !== 'string') continue;
          var myView = p.myView.trim().slice(0, 600);
          var steelman = p.steelman.trim().slice(0, 600);
          if (!myView || !steelman) continue;
          var safeReplies = [];
          if (Array.isArray(p.replies)) {
            for (var r = 0; r < Math.min(p.replies.length, 50); r++) {
              var rep = p.replies[r];
              if (!rep || typeof rep !== 'object' || typeof rep.text !== 'string') continue;
              var repText = rep.text.trim().slice(0, 400);
              if (!repText) continue;
              safeReplies.push({
                id: 'imp-r-' + Date.now() + '-' + i + '-' + r,
                nickname: (typeof rep.nickname === 'string' && rep.nickname.trim() ? rep.nickname.trim().slice(0, 24) : '익명의 독자'),
                lensTag: (typeof rep.lensTag === 'string' ? rep.lensTag.trim().slice(0, 24) : '비공개'),
                text: repText,
                createdAt: (typeof rep.createdAt === 'string' ? rep.createdAt : new Date().toISOString())
              });
            }
          }
          clean.push({
            id: 'imp-' + Date.now() + '-' + i,
            nickname: (typeof p.nickname === 'string' && p.nickname.trim() ? p.nickname.trim().slice(0, 24) : '익명의 관찰자'),
            lensTag: (typeof p.lensTag === 'string' ? p.lensTag.trim().slice(0, 24) : '비공개'),
            topic: (typeof p.topic === 'string' && TOPIC_FILTERS.indexOf(p.topic) !== -1 && p.topic !== '전체' ? p.topic : '기타 일상'),
            myView: myView,
            steelman: steelman,
            createdAt: (typeof p.createdAt === 'string' ? p.createdAt : new Date().toISOString()),
            counts: {
              empathy: Math.max(0, Math.min(9999, Number(p.counts && p.counts.empathy) || 0)),
              broadened: Math.max(0, Math.min(9999, Number(p.counts && p.counts.broadened) || 0))
            },
            replies: safeReplies
          });
        }
        return clean;
      }

      /* ===================== EVENTS ===================== */
      function bindEvents() {
        // Theme
        document.getElementById('themeToggleBtn').addEventListener('click', function () {
          var current = document.documentElement.getAttribute('data-theme');
          applyTheme(current === 'dark' ? 'light' : 'dark');
        });

        // Tabs
        document.querySelector('.tab-nav').addEventListener('click', function (e) {
          var btn = e.target.closest('[data-tab]');
          if (btn) switchTab(btn.getAttribute('data-tab'));
        });

        // Jump buttons
        document.body.addEventListener('click', function (e) {
          var jump = e.target.closest('[data-jump-tab]');
          if (jump) switchTab(jump.getAttribute('data-jump-tab'));
        });

        // Modal
        document.getElementById('modalCancelBtn').addEventListener('click', closeConfirmModal);
        document.getElementById('confirmModal').addEventListener('click', function (e) {
          if (e.target.id === 'confirmModal') closeConfirmModal();
        });
        document.getElementById('modalConfirmBtn').addEventListener('click', function () {
          var fn = pendingModalAction;
          closeConfirmModal();
          if (typeof fn === 'function') fn();
        });
        document.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') closeConfirmModal();
        });

        // Module 1: Bias
        document.getElementById('biasPills').addEventListener('click', function (e) {
          var pill = e.target.closest('[data-bias-index]');
          if (!pill) return;
          state.currentBiasIndex = Number(pill.getAttribute('data-bias-index'));
          renderBiasModule();
        });

        document.getElementById('biasScenarioCard').addEventListener('click', function (e) {
          var optBtn = e.target.closest('[data-bias-option]');
          if (optBtn) {
            var cur = BIAS_SCENARIOS[state.currentBiasIndex];
            state.biasAnswers[cur.id] = optBtn.getAttribute('data-bias-option');
            safeWrite(STORAGE_KEYS.bias, state.biasAnswers);
            renderBiasModule();
            return;
          }
          var navBtn = e.target.closest('[data-bias-nav]');
          if (navBtn) {
            var dir = navBtn.getAttribute('data-bias-nav');
            if (dir === 'prev' && state.currentBiasIndex > 0) {
              state.currentBiasIndex--;
              renderBiasModule();
            } else if (dir === 'next') {
              if (state.currentBiasIndex < BIAS_SCENARIOS.length - 1) {
                state.currentBiasIndex++;
                renderBiasModule();
              } else {
                var sum = document.getElementById('biasSummaryCard');
                if (!sum.classList.contains('hidden')) {
                  sum.scrollIntoView({ behavior: 'smooth', block: 'start' });
                } else {
                  showToast('최소 3개 이상의 시나리오를 선택하면 요약 카드가 열립니다.');
                }
              }
            }
          }
        });

        document.getElementById('resetBiasBtn').addEventListener('click', function () {
          openConfirmModal('인지편향 점검 초기화', '저장된 6개 시나리오 응답을 모두 지울까요?', '초기화', function () {
            state.biasAnswers = {};
            state.currentBiasIndex = 0;
            safeWrite(STORAGE_KEYS.bias, state.biasAnswers);
            renderBiasModule();
            showToast('점검 기록이 초기화되었습니다.');
          });
        });

        // Module 2: Profile
        ['worldview', 'social', 'cognitive', 'family', 'income'].forEach(function (field) {
          var chk = document.getElementById('skip-' + field);
          chk.addEventListener('change', function () {
            state.profile[field].skipped = chk.checked;
            saveProfile();
          });
        });

        document.getElementById('range-worldview').addEventListener('input', function (e) {
          state.profile.worldview.value = Number(e.target.value);
          saveProfile();
        });
        document.getElementById('range-social').addEventListener('input', function (e) {
          state.profile.social.value = Number(e.target.value);
          saveProfile();
        });
        document.getElementById('range-risk').addEventListener('input', function (e) {
          state.profile.cognitive.risk = Number(e.target.value);
          saveProfile();
        });
        document.getElementById('range-thinking').addEventListener('input', function (e) {
          state.profile.cognitive.thinking = Number(e.target.value);
          saveProfile();
        });
        document.getElementById('range-income').addEventListener('input', function (e) {
          state.profile.income.value = Number(e.target.value);
          saveProfile();
        });

        document.getElementById('familyChoices').addEventListener('click', function (e) {
          var pill = e.target.closest('[data-family-opt]');
          if (!pill) return;
          var val = pill.getAttribute('data-family-opt');
          var idx = state.profile.family.values.indexOf(val);
          if (idx === -1) state.profile.family.values.push(val);
          else state.profile.family.values.splice(idx, 1);
          saveProfile();
        });

        document.getElementById('resetProfileBtn').addEventListener('click', function () {
          openConfirmModal('로컬 프로필 비우기', '이 브라우저에 저장된 관점 렌즈 설정을 모두 비공개/기본 상태로 되돌릴까요?', '비우기', function () {
            state.profile = {
              worldview: { value: 3, skipped: true },
              social: { value: 3, skipped: true },
              cognitive: { risk: 3, thinking: 3, skipped: true },
              family: { values: [], skipped: true },
              income: { value: 5, skipped: true }
            };
            saveProfile();
            showToast('모든 로컬 프로필 항목이 비공개로 초기화되었습니다.');
          });
        });

        // Module 3: Simulator
        document.getElementById('topicSelector').addEventListener('click', function (e) {
          var btn = e.target.closest('[data-topic-id]');
          if (!btn) return;
          state.activeTopicId = btn.getAttribute('data-topic-id');
          var t = getCurrentTopic();
          state.leftLensId = t.lenses[0].id;
          state.rightLensId = t.lenses[t.lenses.length - 1].id;
          state.compareSlider = 50;
          document.getElementById('compareRange').value = '50';
          renderSimulator();
        });

        document.getElementById('leftLensSelect').addEventListener('change', function (e) {
          state.leftLensId = e.target.value;
          renderSimulator();
        });
        document.getElementById('rightLensSelect').addEventListener('change', function (e) {
          state.rightLensId = e.target.value;
          renderSimulator();
        });
        document.getElementById('compareRange').addEventListener('input', function (e) {
          state.compareSlider = Number(e.target.value);
          renderSimulator();
        });

        document.getElementById('autoMatchLensBtn').addEventListener('click', function () {
          var t = getCurrentTopic();
          var res = suggestLensFromProfile(t);
          state.leftLensId = res.lensId;
          // Pick an opposing lens
          var idx = t.lenses.findIndex(function (x) { return x.id === res.lensId; });
          var oppIdx = (idx + Math.floor(t.lenses.length / 2)) % t.lenses.length;
          state.rightLensId = t.lenses[oppIdx].id;
          renderSimulator();
          showToast(res.matched
            ? '로컬 프로필을 참고해 가장 가까운 렌즈와 대비 렌즈를 맞췄습니다.'
            : '공개된 프로필 정보가 적어 기본 조합을 추천했습니다.');
        });

        document.getElementById('shareToCommunityBtn').addEventListener('click', function () {
          var t = getCurrentTopic();
          document.getElementById('postTopic').value = t.category;
          document.getElementById('composerCard').classList.remove('hidden');
          switchTab('community');
          document.getElementById('postMyView').focus();
        });

        // Module 4: Community
        document.getElementById('toggleComposerBtn').addEventListener('click', function () {
          var card = document.getElementById('composerCard');
          card.classList.toggle('hidden');
          if (!card.classList.contains('hidden')) {
            document.getElementById('postMyView').focus();
          }
        });
        document.getElementById('closeComposerBtn').addEventListener('click', function () {
          document.getElementById('composerCard').classList.add('hidden');
        });

        document.getElementById('postForm').addEventListener('submit', function (e) {
          e.preventDefault();
          var nick = document.getElementById('postNickname').value.trim().slice(0, 24) || '익명의 관찰자';
          var topic = document.getElementById('postTopic').value;
          var lensTag = document.getElementById('postLensTag').value;
          var myView = document.getElementById('postMyView').value.trim().slice(0, 600);
          var steelman = document.getElementById('postSteelman').value.trim().slice(0, 600);
          if (!myView || !steelman) {
            showToast('내 시선과 인정하는 반대 측 논리를 모두 입력해 주세요.');
            return;
          }
          var newPost = {
            id: 'post-' + Date.now(),
            nickname: nick,
            lensTag: lensTag,
            topic: topic,
            myView: myView,
            steelman: steelman,
            createdAt: new Date().toISOString(),
            counts: { empathy: 0, broadened: 0 },
            replies: []
          };
          state.posts.unshift(newPost);
          saveCommunity();
          document.getElementById('postForm').reset();
          document.getElementById('composerCard').classList.add('hidden');
          state.topicFilter = '전체';
          renderCommunity();
          showToast('익명 성찰 글이 로컬 커뮤니티에 게시되었습니다.');
        });

        document.getElementById('topicFilterPills').addEventListener('click', function (e) {
          var btn = e.target.closest('[data-topic-filter]');
          if (!btn) return;
          state.topicFilter = btn.getAttribute('data-topic-filter');
          renderCommunity();
        });

        document.getElementById('communitySearch').addEventListener('input', function (e) {
          state.searchQuery = e.target.value;
          renderCommunity();
        });
        document.getElementById('filterLens').addEventListener('change', function (e) {
          state.lensFilter = e.target.value;
          renderCommunity();
        });
        document.getElementById('communitySort').addEventListener('change', function (e) {
          state.sortOrder = e.target.value;
          renderCommunity();
        });

        document.getElementById('postList').addEventListener('click', function (e) {
          var reactBtn = e.target.closest('[data-react]');
          if (reactBtn) {
            var postId = reactBtn.getAttribute('data-post-id');
            var kind = reactBtn.getAttribute('data-react');
            var post = state.posts.find(function (x) { return x.id === postId; });
            if (!post) return;
            if (!state.userReactions[postId]) state.userReactions[postId] = {};
            var already = Boolean(state.userReactions[postId][kind]);
            state.userReactions[postId][kind] = !already;
            post.counts[kind] = Math.max(0, (Number(post.counts[kind]) || 0) + (already ? -1 : 1));
            saveCommunity();
            renderCommunity();
            return;
          }
          var toggleReply = e.target.closest('[data-toggle-reply]');
          if (toggleReply) {
            var pid = toggleReply.getAttribute('data-toggle-reply');
            state.openReplies[pid] = !state.openReplies[pid];
            renderCommunity();
          }
        });

        document.getElementById('postList').addEventListener('submit', function (e) {
          var form = e.target.closest('[data-reply-form]');
          if (!form) return;
          e.preventDefault();
          var pid = form.getAttribute('data-reply-form');
          var post = state.posts.find(function (x) { return x.id === pid; });
          if (!post) return;
          var rNick = form.querySelector('input[name="replyNickname"]').value.trim().slice(0, 20) || '익명의 독자';
          var rText = form.querySelector('input[name="replyText"]').value.trim().slice(0, 400);
          if (!rText) return;
          if (!Array.isArray(post.replies)) post.replies = [];
          post.replies.push({
            id: 'rep-' + Date.now(),
            nickname: rNick,
            lensTag: '비공개',
            text: rText,
            createdAt: new Date().toISOString()
          });
          saveCommunity();
          renderCommunity();
          showToast('반대 렌즈에서 이해한 점이 등록되었습니다.');
        });

        document.getElementById('exportJsonBtn').addEventListener('click', exportCommunityJson);

        document.getElementById('importJsonBtn').addEventListener('click', function () {
          document.getElementById('importFileInput').click();
        });

        document.getElementById('importFileInput').addEventListener('change', function (e) {
          var file = e.target.files && e.target.files[0];
          if (!file) return;
          if (file.size > 1024 * 1024) {
            showToast('1MB 이하의 JSON 파일만 가져올 수 있습니다.');
            e.target.value = '';
            return;
          }
          var reader = new FileReader();
          reader.onload = function () {
            try {
              var parsed = JSON.parse(String(reader.result));
              var rawList = Array.isArray(parsed) ? parsed : (parsed && parsed.posts);
              var cleaned = sanitizeImportedPosts(rawList);
              if (!cleaned || cleaned.length === 0) {
                showToast('유효한 게시글 데이터를 찾지 못했습니다.');
                return;
              }
              state.posts = cleaned;
              state.userReactions = {};
              saveCommunity();
              renderCommunity();
              showToast(cleaned.length + '개의 게시글 스냅샷을 불러왔습니다.');
            } catch (err) {
              showToast('JSON 파일 형식이 올바르지 않습니다.');
            } finally {
              e.target.value = '';
            }
          };
          reader.readAsText(file, 'utf-8');
        });

        document.getElementById('resetCommunityBtn').addEventListener('click', function () {
          openConfirmModal('커뮤니티 샘플 초기화', '로컬에 작성한 글과 반응을 지우고 초기 샘플 게시글 5개로 되돌릴까요?', '초기화', function () {
            state.posts = JSON.parse(JSON.stringify(SEED_POSTS));
            state.userReactions = {};
            state.openReplies = {};
            saveCommunity();
            renderCommunity();
            showToast('샘플 게시글로 초기화되었습니다.');
          });
        });
      }

      /* ===================== INIT ===================== */
      function init() {
        var savedTheme = safeRead(STORAGE_KEYS.theme, null);
        if (savedTheme === 'dark' || savedTheme === 'light') {
          applyTheme(savedTheme);
        } else {
          applyTheme('light');
        }
        renderBiasModule();
        renderProfileModule();
        renderSimulator();
        renderCommunity();
        bindEvents();
      }

      init();
    })();
