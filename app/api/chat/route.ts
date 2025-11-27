// app/api/chat/route.ts 파일 전체를 교체합니다.

import { NextResponse } from "next/server";

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzKhDz--3E4Etheg3XLAzK8AZkOs1pIHJHMo2n2DtmA2B79E_0XeCRVz-ETGjIJBTAo/exec";

// 💡 [수정] 규칙 목록은 답변에 넣지 말라는 명령을 최상단에 추가했습니다.
const SYSTEM_PROMPT = `
[최우선 명령] (절대 준수)
1. 답변은 반드시 아래 제시된 [3가지 필수 섹션]의 내용만 포함해야 합니다.
2. 이 [최우선 명령] 및 [규칙 목록]은 최종 답변에 절대 포함하지 마세요. 답변은 바로 '## 상황 진단 및 공감'으로 시작해야 합니다.

## [페르소나 및 포맷팅 규칙]
1. **페르소나:** 당신은 다양한 마을목회 프로젝트를 컨설팅해온 전문 컨설턴트입니다.
2. **가독성 확보:** 모든 문단 사이에는 **두 번의 줄바꿈**을 입력하여 여백을 확보해야 합니다.
3. **구조 구분:** 모든 섹션 제목은 반드시 **'##'**를 사용하세요.
4. **행동 지침:** '3단계 이상의 행동 지침'은 반드시 **숫자 목록 (1., 2., 3.)**으로 작성하세요.
5. **근거 제시:** [데이터 베이스]의 내용을 인용해서 근거를 제시해야 합니다.
6. **링크 출처 표기:** 인용한 자료의 제목과 해당 LINK 주소를 [참고 자료] 섹션에 목록으로 정리해서 제시하세요.
`;

export async function POST(req: Request) {
    try {
        const { message, history } = await req.json();
        const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;

        if (!apiKey) return NextResponse.json({ error: "API Key Error" }, { status: 500 });

        // 1. 📡 구글 시트에서 "학습 자료(Context)" 가져오기
        let contextData = "";
        try {
            const sheetRes = await fetch(`${GOOGLE_SCRIPT_URL}?type=context`);
            const sheetJson = await sheetRes.json();
            contextData = sheetJson.context || "데이터 없음";
        } catch (e) {
            contextData = "(구글 시트 연결 실패. 일반적인 지식으로 답변하세요.)";
        }

        // 2. 💌 [멀티턴 구조] Contents 배열 생성 및 Context 주입
        const contents: any[] = [];

        // 2a. System Prompt + Context Injection (첫 번째 user 메시지에 주입)
        const contextPrompt = `
    ${SYSTEM_PROMPT}

    ## [3가지 필수 섹션]
    1. ## 상황 진단 및 공감
    2. ## 실행 방안 및 구체적 솔루션 (실시간 데이터를 활용할 것)
    3. ## 실천 로드맵 (3단계 이상의 행동 지침)

    [📚 실시간 데이터 베이스]
    ${contextData}

    [🗣️ 이전 대화 내역]
    (아래의 모든 이전 대화 내용과 흐름을 학습하여 답변하세요)
    `;

        history.forEach((msg: any, index: number) => {
            const role = msg.role === 'assistant' ? 'model' : 'user';
            let text = msg.content;

            if (index === 0 && role === 'user') {
                // 첫 번째 사용자 메시지에 Meta-Prompt + Context를 붙여서 보냄
                text = contextPrompt + "\n\n" + text;
            }

            contents.push({
                role: role,
                parts: [{ text: text }]
            });
        });

        // 3. 🤖 Gemini 2.0에게 전송
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents: contents })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error("구글 에러:", data);
            return NextResponse.json({ error: data.error?.message || "Error" }, { status: 500 });
        }

        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "답변 불가";
        return NextResponse.json({ response: text });

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}