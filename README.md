# 손말 AI

브라우저 카메라와 MediaPipe Hand Landmarker를 사용하는 한국수어 기초 연습 페이지입니다.

[바로 사용하기](https://jeongbin-0509.github.io/sueo-ai/)

- 생활수어 7개(안녕하세요, 감사합니다, 사랑해요, 미안해요, 만나다, 먹다, 집), 지숫자 1~9 및 지문자 자음 8개 연습
- 실시간 양손 21개 관절 추적 및 얼굴·어깨 위치 추정, 생활수어 동작 순서 확인, 지숫자·지문자 1초 동작 유지
- 기기 내부 WebAssembly 추론, 영상 업로드/저장 없음
- 브라우저 localStorage에 연습 완료 상태 저장

이 프로젝트는 정적 HTML/CSS/JavaScript로 구현되어 있습니다. 카메라 사용에는 HTTPS 또는 localhost가 필요합니다.

## 학습 자료 및 기술

- 국립국어원 한국수어 문화학교 운영 결과보고서 중 지숫자(부록 67쪽), 자음 지문자(부록 73쪽).
- [서울복지포털 수어 표준사전](https://wis.seoul.go.kr/wfs/dhs/udr/signDictionary.do) (생활수어 동작 설명)
- [국립국어원 한국수어사전](https://sldict.korean.go.kr/)
- [MediaPipe Hand Landmarker 문서](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Web)
- 손·자세 관절 모델 및 MediaPipe Tasks Vision 0.10.32는 Apache-2.0 라이선스입니다. 라이선스는 vendor/LICENSE에 있습니다.
- 지숫자와 지문자의 손 모양 일치도는 관절 위치를 기하학 규칙으로 비교한 값입니다. 생활수어는 손 모양, 몸 위치와 동작 순서의 일부를 확인하는 연습 도구입니다. 표정, 수어 문법과 자유로운 문장 통역은 별도 학습이 필요합니다.
