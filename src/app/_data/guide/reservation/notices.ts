export const notices = (phone:string) => [
  {
    id: 'confirmation',
    text: '온라인 예약은 실시간 예약이 아니며, 담당자 전화 확인 후 확정됩니다.',
  },
  {
    id: 'schedule',
    text: '예약 완료 후에도 진료 상황에 따라 일정이 변경 될 수 있습니다. 변경 될 경우 개별 연락드립니다.',
    subText: `(${phone})`,
  },
  {
    id: 'cancellation',
    text: '예약 취소/변경은 최소 하루 전까지 미리 연락주세요. (온라인 예약 3회 위약 시, 3개월간 온라인 예약 불가)',
  },
];
