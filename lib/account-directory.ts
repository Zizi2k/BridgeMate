import {searchEmployee} from './department-policy.ts';

export type AccountDirectoryEntry={id:string;name:string;email:string;employeeCode?:string;employeeName?:string};
export function filterAccountDirectory<T extends AccountDirectoryEntry>(rows:T[],query:string):T[]{
 const needle=searchEmployee(query);
 return needle?rows.filter(row=>searchEmployee([row.name,row.email,row.employeeCode,row.employeeName].filter(Boolean).join(' ')).includes(needle)):rows;
}

// The existing API is paginated. Collect every page so the picker never hides later accounts.
export async function loadAccountDirectory<T extends {id:string}>(fetchPage:(page:number)=>Promise<{rows:T[];hasMore:boolean}>):Promise<T[]>{
 const accounts=new Map<string,T>();
 for(let page=1;page<=10000;page++){
  const result=await fetchPage(page),previous=accounts.size;
  if(!Array.isArray(result.rows)||typeof result.hasMore!=='boolean')throw Error('ACCOUNT_DIRECTORY_INVALID');
  for(const row of result.rows){if(!row||typeof row.id!=='string'||!row.id)throw Error('ACCOUNT_DIRECTORY_INVALID');accounts.set(row.id,row);}
  if(!result.hasMore)return [...accounts.values()];
  if(accounts.size===previous)throw Error('ACCOUNT_DIRECTORY_INCOMPLETE');
 }
 throw Error('ACCOUNT_DIRECTORY_INCOMPLETE');
}
