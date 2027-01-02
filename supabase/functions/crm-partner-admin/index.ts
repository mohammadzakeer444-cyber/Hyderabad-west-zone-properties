import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const allowedOrigin = "https://hyderabad-west-zone-properties.mohammadzakeer444.workers.dev";
const cors = {"Access-Control-Allow-Origin":allowedOrigin,"Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Vary":"Origin"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:cors});
Deno.serve(async(req:Request)=>{
 const origin=req.headers.get("origin");
 if(origin&&origin!==allowedOrigin) return reply({error:"Origin not allowed."},403);
 if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
 if(req.method!=="POST") return reply({error:"Method not allowed"},405);
 try{
  const contentType=req.headers.get("content-type")||"";
  if(!contentType.toLowerCase().includes("application/json")) return reply({error:"Content-Type must be application/json."},415);
  const rawBody=await req.text();
  if(new TextEncoder().encode(rawBody).byteLength>16384) return reply({error:"Request payload is too large."},413);
  let body:Record<string,unknown>;
  try{
   const parsed:unknown=JSON.parse(rawBody);
   if(!parsed||typeof parsed!=="object"||Array.isArray(parsed)) throw new Error("Invalid JSON object");
   body=parsed as Record<string,unknown>;
  }catch{return reply({error:"Please submit a valid JSON request."},400);}
  const url=Deno.env.get("SUPABASE_URL");
  const readNamedKey=(variable:string,prefix:string,legacyVariable:string)=>{
   const raw=Deno.env.get(variable);
   if(raw){
    try{
     const keys=JSON.parse(raw);
     if(typeof keys?.default==="string"&&keys.default.startsWith(prefix)) return keys.default;
    }catch{console.error(variable+" is not valid JSON");}
   }
   return Deno.env.get(legacyVariable)||"";
  };
  const service=readNamedKey("SUPABASE_SECRET_KEYS","sb_secret_","SUPABASE_SERVICE_ROLE_KEY");
  const anon=readNamedKey("SUPABASE_PUBLISHABLE_KEYS","sb_publishable_","SUPABASE_ANON_KEY");
  const auth=req.headers.get("Authorization")||"", token=auth.replace(/^Bearer\s+/i,"");
  if(!url||!service||!anon||!token) return reply({error:"Unauthorized"},401);
  const userRes=await fetch(url+"/auth/v1/user",{headers:{apikey:anon,Authorization:"Bearer "+token}});
  if(!userRes.ok) return reply({error:"Invalid session. Please sign in again."},401);
  const roleRes=await fetch(url+"/rest/v1/rpc/crm_current_role",{method:"POST",headers:{apikey:anon,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:"{}"});
  if(!roleRes.ok) return reply({error:"Could not verify administrator access."},500);
  if(await roleRes.json()!=="admin") return reply({error:"Administrator access required."},403);
  const action=String(body.action||"");
  const adminHeaders={apikey:service,"Content-Type":"application/json"};
  const manage=async(p_action:string,p_user_id?:string,p_enabled?:boolean)=>{
   const r=await fetch(url+"/rest/v1/rpc/crm_admin_manage_partner",{method:"POST",headers:adminHeaders,body:JSON.stringify({p_action,p_user_id:p_user_id||null,p_enabled:p_enabled??null})});
   if(!r.ok){const d=await r.text();console.error("Partner access RPC failed",r.status,d);throw new Error("Partner access update failed.");}
   return await r.json();
  };
  if(action==="list"){
   const data=await manage("list");
   const partners=Array.isArray(data?.partners)?data.partners:[];
   const u=await fetch(url+"/auth/v1/admin/users?page=1&per_page=1000",{headers:adminHeaders});
   const ud=u.ok?await u.json():{users:[]};
   const byId=new Map((ud.users||[]).map((x:any)=>[x.id,{email:x.email||"",last_sign_in_at:x.last_sign_in_at||null}]));
   return reply({partners:partners.map((x:any)=>({...x,...(byId.get(x.user_id)||{})}))});
  }
  if(action==="invite"){
   const email=String(body.email||"").trim().toLowerCase();
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({error:"Valid email address required."},400);
   const redirect="https://hyderabad-west-zone-properties.mohammadzakeer444.workers.dev/partner.html";
   const invite=await fetch(url+"/auth/v1/invite?redirect_to="+encodeURIComponent(redirect),{method:"POST",headers:adminHeaders,body:JSON.stringify({email})});
   const data=await invite.json();
   if(!invite.ok) return reply({error:data.msg||data.message||data.error_description||"Invitation could not be sent."},400);
   const id=data.id||data.user?.id;
   if(!id) return reply({error:"Invite sent but user ID was not returned. Check partner list."},502);
   await manage("upsert",id,true);
   return reply({ok:true,email,message:"Partner invitation sent."},201);
  }
  if(action==="assign_lead"){
   const leadId=String(body.lead_id||""), partnerId=body.partner_id===null||body.partner_id===""?null:String(body.partner_id);
   const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
   if(!uuid.test(leadId)||(partnerId!==null&&!uuid.test(partnerId))) return reply({error:"Invalid lead or partner ID."},400);
   const r=await fetch(url+"/rest/v1/rpc/crm_admin_assign_lead",{method:"POST",headers:adminHeaders,body:JSON.stringify({p_lead_id:leadId,p_partner_id:partnerId})});
   if(!r.ok){const d=await r.text();console.error("Lead assignment failed",r.status,d);return reply({error:"Lead assignment could not be saved."},400);}
   return reply(await r.json());
  }
  if(action==="set_enabled"){
   const id=String(body.user_id||""), enabled=body.enabled;
   if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||typeof enabled!=="boolean") return reply({error:"Invalid partner update."},400);
   await manage("set_enabled",id,enabled);
   return reply({ok:true,user_id:id,enabled});
  }
  return reply({error:"Unknown action."},400);
 }catch(e){console.error("crm-partner-admin",e);return reply({error:"Request could not be completed."},500);}
});