'use client';
import {actionFetch} from '../lib/action-feedback';
import {useEffect,useState} from 'react';
import {AppIcon} from './ui/icon';
import {Button} from './ui/button';
import styles from './team-ranking.module.scss';
import {RankBadge,TeamRankingTable} from './team-ranking-table';
import type {RankName,RankingRow} from '../lib/ranking';
const names:Record<RankName,[string,string]>={diamond:['Diamond','Kim cương'],gold:['Gold','Vàng'],platinum:['Platinum','Bạch kim'],ruby:['Ruby','Ruby']};
export default function TeamRanking({teamId,userId,lang,refreshKey,compact=false,embedded=false}:{teamId:string;userId:string;lang:string;refreshKey:string;compact?:boolean;embedded?:boolean}){
 const vi=lang==='vi',t=(en:string,v:string)=>vi?v:en;
 const [rows,setRows]=useState<RankingRow[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0),[open,setOpen]=useState(!compact);
 useEffect(()=>{const controller=new AbortController();setLoading(true);setError(false);actionFetch(`/api/teams/${teamId}/ranking`,{cache:'no-store',signal:controller.signal}).then(async r=>{const j=await r.json();if(!r.ok)throw Error();if(!controller.signal.aborted)setRows(j.data.rows)}).catch(()=>{if(!controller.signal.aborted)setError(true)}).finally(()=>{if(!controller.signal.aborted)setLoading(false)});return()=>controller.abort()},[teamId,refreshKey,retry]);
 const mine=rows.find(p=>p.id===userId);
 return <section className={`${styles.panel} ${compact?styles.compact:''} ${embedded?styles.embedded:''}`}><div className={styles.heading}><Button type="button" variant="ghost" className={styles.toggle} aria-expanded={open} onClick={()=>setOpen(!open)}><span className={styles.headingIcon}><AppIcon name="users" size={1.1}/></span><span className={styles.headingCopy}><strong>{t('Team leaderboard','Bảng xếp hạng team')}</strong><small>{mine?t('Your score: ','Điểm của bạn: ')+mine.points+' · '+(mine.rank?names[mine.rank][vi?1:0]:t('Unranked','Chưa có hạng')):t('10 points per completed task for each participant','Mỗi người cùng làm nhận 10 điểm khi nhiệm vụ hoàn thành')}</small></span><AppIcon className={styles.expand} name="chevron-down" size={1}/></Button><Button type="button" variant="outline" size="icon" className={styles.refresh} disabled={loading} aria-label={t('Refresh leaderboard','Tải lại bảng xếp hạng')} onClick={()=>setRetry(n=>n+1)}><AppIcon name="loader-circle" className={loading?styles.spinning:''} size={1}/></Button></div>
 {open&&<><div className={styles.legend}>{(['diamond','gold','platinum','ruby'] as RankName[]).map((rank,i)=><RankBadge rank={rank} label={`${i+1}. ${names[rank][vi?1:0]}`} key={rank}/>)}</div><p className={styles.rules}>{t('Each participant receives 10 points the first time a task is completed. Reopening or deleting it keeps earned points and never awards them again. Equal scores share a position; zero points are unranked. Subtasks do not earn separate points.','Mỗi người cùng làm nhận 10 điểm ở lần hoàn thành đầu tiên của nhiệm vụ. Mở lại hoặc xóa nhiệm vụ vẫn giữ điểm đã nhận, không cộng lặp. Đồng điểm đồng hạng; chưa có điểm thì chưa có hạng. Việc nhỏ không cộng điểm riêng.')}</p>
 {loading&&<p role="status" className={styles.rules}>{t('Updating…','Đang cập nhật…')}</p>}{error?<p className={styles.error} role="alert">{t('Could not load the leaderboard. Please refresh.','Không tải được bảng xếp hạng. Vui lòng tải lại.')}</p>:<TeamRankingTable rows={rows} userId={userId} lang={lang} t={t} showEmpty={!loading}/>}</>}
 </section>
}
