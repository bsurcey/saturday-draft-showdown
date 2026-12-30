// Optional Netlify AI Gateway adapter. No model call unless the server explicitly opts in.
// The public route, authorization, eligible-event checks and shared cache belong to stage 3.
export function gatewayEditor({enabled=false,model=process.env.FRIPP_MATCHUP_MODEL,clientFactory}={}){
 if(!enabled||!model)return null;
 return async ({system,input})=>{
   const client=clientFactory?await clientFactory():await (async()=>{
     const {default:OpenAI}=await import('openai');
     return new OpenAI({timeout:15000,maxRetries:0});
   })();
   const response=await client.chat.completions.create({model,max_completion_tokens:1300,response_format:{type:'json_object'},
     messages:[{role:'system',content:system},{role:'user',content:JSON.stringify(input)}]});
   const choice=response.choices?.[0];
   if(choice?.finish_reason!=='stop'||!choice.message?.content)throw Error('Incomplete editorial response');
   return choice.message.content;
 };
}
