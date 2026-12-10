import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import OpenAI from "https://esm.sh/openai@4";
const cors={ "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods":"POST, OPTIONS" };
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
 if(req.method!=="POST") return Response.json({error:"Method not allowed"},{status:405,headers:cors});
 const authorization=req.headers.get("Authorization");
 if(!authorization) return Response.json({error:"Authentication required"},{status:401,headers:cors});
 const supabase=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_ANON_KEY")!,{global:{headers:{Authorization:authorization}}});
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user) return Response.json({error:"Invalid session"},{status:401,headers:cors});
 const apiKey=Deno.env.get("OPENAI_API_KEY");
 if(!apiKey) return Response.json({error:"AI service is not configured"},{status:503,headers:cors});
 let body:{message?:string;timezone?:string;locale?:string};
 try{body=await req.json();}catch{return Response.json({error:"Invalid JSON"},{status:400,headers:cors});}
 if(typeof body.message!=="string"||!body.message.trim()||body.message.length>12000) return Response.json({error:"Message must be between 1 and 12000 characters"},{status:400,headers:cors});
 const openai=new OpenAI({apiKey});
 // Intent analysis only for this milestone. No database writes are performed.
 const completion=await openai.chat.completions.create({
  model:"gpt-4.1-mini",response_format:{type:"json_object"},
  messages:[
   {role:"system",content:"You are Plan, a personal organisation assistant. Analyse the user's message and return JSON with summary (string), language (en|fr|es|other), candidate_actions (array of objects with kind, title, date_or_time, confidence), needs_clarification (boolean), clarification_question (string|null). Do not claim anything has been saved. Preserve ambiguity. Never request or process passwords or authentication secrets."},
   {role:"user",content:JSON.stringify({message:body.message,timezone:body.timezone??"UTC",locale:body.locale??"en"})}
  ]
 });
 const raw=completion.choices[0]?.message?.content;
 if(!raw) return Response.json({error:"AI returned no structured result"},{status:502,headers:cors});
 let result:unknown;
 try{result=JSON.parse(raw);}catch{return Response.json({error:"AI returned invalid structured data"},{status:502,headers:cors});}
 return Response.json({result,persisted:false},{headers:cors});
});