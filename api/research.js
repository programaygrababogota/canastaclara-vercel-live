const {validTerm,collectResearch}=require('../lib/research');
module.exports=async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:{message:'GET requerido'}});}
 const {q,alias='',code=''}=req.query;
 if(!validTerm(q)||(alias!==''&&!validTerm(alias))||typeof code!=='string'||(code&&!/^e\d{3,4}[a-z]{0,3}$/i.test(code)))return res.status(400).json({error:{message:'Consulta inválida'}});
 const data=await collectResearch(q.trim(),alias.trim(),code.toLowerCase());
 res.setHeader('Cache-Control',data.sources.some(s=>s.status!=='ok')?'no-store':'public, s-maxage=900, stale-while-revalidate=300');
 return res.status(200).json(data);
};
