import {vietQrBanks} from './vietqr-banks.ts';
export type AccountBank={bankBin:string;bankName:string;accountNumber:string};
export function accountBank(input:any):AccountBank{
 const bankBin=typeof input?.bankBin==='string'?input.bankBin.trim():'',accountNumber=typeof input?.accountNumber==='string'?input.accountNumber.trim():'';
 if(!bankBin&&!accountNumber)return {bankBin:'',bankName:'',accountNumber:''};
 const bank=vietQrBanks.find(item=>item.bin===bankBin&&item.transferSupported);
 if(!bank||!/^\d{4,19}$/.test(accountNumber))throw Error('BANK_INVALID');
 return {bankBin,bankName:bank.name,accountNumber};
}
export const payslipThanks='Cảm ơn bạn đã đồng hành cùng chúng tôi';
