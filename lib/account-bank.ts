import {vietQrBanks} from './vietqr-banks.ts';
export type AccountBank={bankBin:string;bankName:string;accountNumber:string;accountName?:string};
export function accountBank(input:any,directory:readonly {bin:string;name:string;transferSupported:boolean|number|null}[]=vietQrBanks):AccountBank{
 const bankBin=typeof input?.bankBin==='string'?input.bankBin.trim():'',accountNumber=typeof input?.accountNumber==='string'?input.accountNumber.trim():'';
 const accountName=typeof input?.accountName==='string'?input.accountName.trim():'';if(input?.accountName!==undefined&&typeof input.accountName!=='string'||accountName.length>100||/[\x00-\x1f\x7f]/.test(accountName))throw Error('BANK_INVALID');
 if(!bankBin&&!accountNumber){if(accountName)throw Error('BANK_INVALID');return {bankBin:'',bankName:'',accountNumber:''};}
 const bank=directory.find(item=>item.bin===bankBin&&(item.transferSupported===true||item.transferSupported===1));
 if(!bank||!/^\d{4,19}$/.test(accountNumber))throw Error('BANK_INVALID');
 return {bankBin,bankName:bank.name,accountNumber,...accountName?{accountName}:{}};
}
export const payslipThanks='Cảm ơn bạn đã đồng hành cùng chúng tôi';

export function canEditAccountBank(isAdmin:boolean,viewerId:string,targetId:string){return isAdmin||viewerId===targetId}
