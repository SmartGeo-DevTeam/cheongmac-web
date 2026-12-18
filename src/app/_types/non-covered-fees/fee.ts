export type FeeInclusion = 'O' | 'X' | '';

export type NonCoveredFee = {
  category: string;
  subcategory: string;
  code: string;
  name: string;
  classification: string;
  /** 단위: 천원. 범위와 소수점 표시를 보존합니다. */
  price: string;
  materialIncluded: FeeInclusion;
  medicationIncluded: FeeInclusion;
  note: string;
  updatedAt: string;
};

export type NonCoveredFeeGroup = {
  id: string;
  title?: string;
  rows: NonCoveredFee[];
};
