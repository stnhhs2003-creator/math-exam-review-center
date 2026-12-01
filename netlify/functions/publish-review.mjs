import {randomBytes} from 'node:crypto';
export default async function(req,context){
 const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
 if(!context.user)return reply({error:'請先登入教師帳號'},401);
 if(req.method!=='POST')return reply({error:'不支援此方法'},405);
 if(req.headers.get('origin')!==new URL(req.url).origin)return reply({error:'來源驗證失敗'},403);
 const token=Netlify.env.get('REVIEW_PUBLISH_TOKEN');
 if(!token)return reply({error:'尚未設定教材發布專用授權 REVIEW_PUBLISH_TOKEN'},503);
 try{
 const raw=await req.text();if(Buffer.byteLength(raw)>1000000)return reply({error:'教材過大'},413);
 const b=JSON.parse(raw);if(!Array.isArray(b.questions)||b.questions.length<1||b.questions.length>100||!b.questions.every(q=>['number','stem','answer','explain'].every(k=>typeof q[k]==='string'&&q[k].trim())))return reply({error:'教材內容不完整'},400);
 const data={title:String(b.title||'數學檢討'),questions:b.questions.map(q=>({number:q.number,stem:q.stem,answer:q.answer,explain:q.explain,figure:typeof q.figure==='string'&&/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(q.figure)?q.figure:''}))};
 const id=randomBytes(8).toString('hex');const api='https://api.github.com/repos/stnhhs2003-creator/math-exam-review-center/contents/r/'+id+'.json';
 const res=await fetch(api,{method:'PUT',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'math-review-publisher'},body:JSON.stringify({message:'Publish approved review '+id,content:Buffer.from(JSON.stringify(data)).toString('base64'),branch:'main'}),signal:AbortSignal.timeout(12000)});
 if(!res.ok)return reply({error:'教材發布失敗，請確認發布授權及 GitHub 狀態（'+res.status+'）'},502);
 return reply({id});
 }catch{return reply({error:'教材發布失敗，請確認網路及教材格式'},502)}
}