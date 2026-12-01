export type ManagementCommissionConfig={departmentId:string;enabled:boolean;hourlyFee:number};
export function managementCommissionInput(input:Record<string,unknown>){
 if(typeof input.enabled!=='boolean'||!Number.isSafeInteger(input.hourlyFee)||Number(input.hourlyFee)<0||Number(input.hourlyFee)>1e9)throw Error('INVALID_MANAGEMENT_COMMISSION');
 return {enabled:input.enabled,hourlyFee:Number(input.hourlyFee)};
}
export const commissionConfigKey=(departmentId:string)=>'mc-'+departmentId.replaceAll('-','');
export function departmentFee(configs:ManagementCommissionConfig[],departmentId:string){const config=configs.find(item=>item.departmentId===departmentId);return config?.enabled?config.hourlyFee:0}
export function netWorkDetails(details:any[],fee:number){
 return details.map(item=>{const deduction=Math.round(Math.max(0,Number(item.minutes)||0)*fee/60);return {...item,rate:Math.max(0,item.rate-(item.basis==='hour'?fee:deduction)),earned:Math.max(0,item.earned-deduction)}});
}
export function applyManagementCommission<T extends Record<string,any>>(rows:T[],configs:ManagementCommissionConfig[],ownerAdmin:boolean):T[]{
 return rows.map(row=>{
  const fee=departmentFee(configs,row.departmentId||''),gross=Number(row.total)||0;
  const amount=Math.min(Math.max(0,gross),Math.round(Math.max(0,Number(row.hours)||0)*fee));
  const net=gross-amount;
  const {managementCommission:ignored,managementGrossTotal:ignoredGross,managementHourlyFee:ignoredRate,requestHash:ignoredHash,...clean}=row;
  const data={...clean,total:net,balance:net-(Number(row.advance)||0)-(Number(row.paid)||0),
   ...typeof row.rate==='number'&&!ownerAdmin?{rate:row.source==='daily-work'&&row.workDetails?.length?netWorkDetails(row.workDetails,fee)[0].rate:Math.max(0,row.rate-fee)}:{},
   ...!ownerAdmin&&typeof row.profit==='number'?{profit:(Number(row.revenue)||0)-net}:{},
   ...!ownerAdmin&&Array.isArray(row.workDetails)?{workDetails:netWorkDetails(row.workDetails,fee)}:{},
   ...ownerAdmin&&fee>0?{managementCommission:amount,managementGrossTotal:gross,managementHourlyFee:fee}:{},
  };
  return data as unknown as T;
 });
}
