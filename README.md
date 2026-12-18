# 손말 AI

브라우저 카메라와 MediaPipe Hand Landmarker를 사용하는 한국수어 기초 연습 페이지입니다.

[바로 사용하기](https://jeongbin-0509.github.io/sueo-ai/)

- 지숫자 1~9 및 지문자 자음 8개 연습
- 실시간 21개 손 관절 추적, 손 모양별 피드백 및 1초 동작 유지 확인
- 기기 내부 WebAssembly 추론, 영상 업로드/저장 없음
- 브라우저 localStorage에 연습 완료 상태 저장

이 프로젝트는 정적 HTML/CSS/JavaScript로 구현되어 있습니다. 카메라 사용에는 HTTPS 또는 localhost가 필요합니다.

## 학습 자료 및 기술

- 국립국어원 한국수어 문화학교 운영 결과보고서 중 지숫자(부록 67쪽), 자음 지문자(부록 73쪽).
- [국립국어원 한국수어사전](https://sldict.korean.go.kr/)
- [MediaPipe Hand Landmarker 문서](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Web)
- 손 관절 모델 및 MediaPipe Tasks Vision 0.10.32는 Apache-2.0 라이선스입니다. 라이선스는 vendor/LICENSE에 있습니다.
- 손 모양 일치도는 모델의 관절 위치와 기하학적 규칙을 비교한 연습 지표입니다. 손 모양 외의 수어 의미, 위치, 움직임, 표정까지 평가하지는 않습니다.
