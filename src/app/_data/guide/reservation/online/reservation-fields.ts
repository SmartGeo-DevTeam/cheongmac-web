/** 예약 입력 데이터 모델. 실제 접수 API 개발 시 요청/응답 타입의 기반으로 사용하세요. */
export type ReservationRequest = {
  name: string;
  phone: string;
  birthDate: string;
  field: string;
  memo: string;
  privacyAgreed: boolean;
};
