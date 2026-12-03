export function departmentSelection(input:unknown):string[]{
 if(!Array.isArray(input)||!input.length||input.length>50)throw Error('DEPARTMENT_REQUIRED');
 const ids=input.map(value=>{if(typeof value!=='string'||!value.trim()||value.length>36)throw Error('DEPARTMENT_REQUIRED');return value.trim()});
 return [...new Set(ids)];
}
export function attendanceDepartments(userId:string,memberships:{userId:string;departmentId:string}[],entries:{departmentId:string}[]){
 return [...new Set([...memberships.filter(row=>row.userId===userId).map(row=>row.departmentId),...entries.map(row=>row.departmentId)])].sort();
}
