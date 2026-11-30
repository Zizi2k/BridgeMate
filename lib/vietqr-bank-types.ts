export type VietQrBank = {
  id: number;
  name: string;
  shortName: string;
  code: string;
  bin: string;
  logo: string;
  transferSupported: number | null;
  lookupSupported: number | null;
};

export type VietQrBankResponse = {
  code: string;
  desc: string;
  data: VietQrBank[];
};
