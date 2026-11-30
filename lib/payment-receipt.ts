import {PDFDocument,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {xlsxWorkbook,type Sheet} from './payroll-export.ts';
import {xlsxLogos} from './xlsx-logos.ts';
export function paymentReceipts(rows:any[]){
 const batches=new Map<string,any>();
 for(const row of rows){if(row.voided)continue;const receipt=batches.get(row.batchId)||{batchId:row.batchId,recipientId:row.recipientId,departmentId:row.departmentId,worker:row.metadata?.worker||'',employeeCode:row.metadata?.employeeCode||'',departmentName:row.metadata?.departmentName||'',kind:row.kind,paidAt:row.paidAt,note:row.note||'',periods:[],amount:0};receipt.amount+=row.amount;receipt.periods.push(row.period);batches.set(row.batchId,receipt)}
 return [...batches.values()];
}
const label=(row:any)=>row.kind==='advance'?'PHIẾU ỨNG LƯƠNG':'PHIẾU THANH TOÁN LƯƠNG';
const money=(value:number)=>value.toLocaleString('vi-VN')+' đ';
const fields=(row:any)=>[['Mã phiếu',row.batchId],['Mã nhân viên',row.employeeCode],['Họ tên',row.worker],['Phòng ban',row.departmentName],['Kỳ lương',[...new Set(row.periods)].join(', ')],['Ngày chi',row.paidAt],['Số tiền đã chi',money(row.amount)],['Ghi chú',row.note]];
export async function paymentReceiptXlsx(receipts:any[],branding:Record<string,any>={}){
 const cell=(value:any,style=3)=>({value,style});const logos:Record<number,string>={};
 const sheets:Sheet[]=[{name:'Danh_sach_chi_tra',widths:[38,18,30,30,22,18,20,70],landscape:true,rows:[['Mã phiếu','Mã NV','Họ tên','Phòng ban','Loại chi','Ngày chi','Số tiền đã chi','Ghi chú'].map(v=>cell(v,2)),...receipts.map(r=>[r.batchId,r.employeeCode,r.worker,r.departmentName,r.kind==='advance'?'Ứng lương':'Thanh toán lương',r.paidAt,r.amount,r.note].map(v=>cell(v))),['TỔNG','','','','','',receipts.reduce((sum,r)=>sum+r.amount,0),''].map(v=>cell(v))]}];
 for(const [i,row] of receipts.entries()){const brand=branding[row.departmentId]||{};const rows=[[],[],[cell(brand.departmentTitle||row.departmentName||'BridgeMate',1)],[cell(label(row),1)],...fields(row).flatMap(([key,value])=>(String(value).match(/[\s\S]{1,500}/g)||['']).map((part,index)=>[cell(index===0?key:'Ghi chú tiếp'),cell(part)])),[],[cell('Người lập phiếu'),cell('Người nhận')],[cell(brand.preparedBy||''),cell(row.worker)]];sheets.push({name:'Phieu_'+(i+1),widths:[38,75],rows,merges:['A3:B3','A4:B4']});if(brand.logo)logos[sheets.length]=brand.logo}
 return xlsxLogos(await xlsxWorkbook(sheets),logos);
}
export async function paymentReceiptPdf(receipts:any[],branding:Record<string,any>={}){
 const doc=await PDFDocument.create();doc.registerFontkit(fontkit);const font=await doc.embedFont(await readFile(join(process.cwd(),'public/fonts/form-noto-sans.ttf')),{subset:true});
 for(const row of receipts){const brand=branding[row.departmentId]||{};let page=doc.addPage([595.28,841.89]),y=790;
 const line=(text:string,size=11,x=42)=>{page.drawText(text,{x,y,font,size,color:rgb(.1,.2,.17)});y-=20};
 const wrapped=(value:string,size=11)=>{let chunk='';for(const word of String(value).replace(/[\r\n\t]/g,' ').split(/\s+/)){const words=word.length>65?word.match(/.{1,50}/g)!:[word];for(const part of words){const next=chunk?chunk+' '+part:part;if(font.widthOfTextAtSize(next,size)>510&&chunk){if(y<105){page=doc.addPage([595.28,841.89]);y=790}line(chunk,size);chunk=part}else chunk=next}}if(chunk){if(y<105){page=doc.addPage([595.28,841.89]);y=790}line(chunk,size)}};
 if(brand.logo){const image=await doc.embedPng(Buffer.from(brand.logo.split(',')[1],'base64'));const size=image.scale(Math.min(90/image.width,50/image.height));page.drawImage(image,{x:42,y:760,...size});y=735}
 wrapped(brand.departmentTitle||row.departmentName||'BridgeMate',15);y-=12;wrapped(label(row),17);y-=12;
 for(const [key,value] of fields(row))wrapped(key+': '+value);
 if(y<180){page=doc.addPage([595.28,841.89]);y=790}y-=30;line('Người lập phiếu                                       Người nhận');y-=35;wrapped((brand.preparedBy||'')+'                         '+row.worker);
 }
 return doc.save();
}
