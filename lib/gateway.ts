import OpenAI from "openai";
export const isLive=()=>Boolean(process.env.THESYS_API_KEY?.trim());
export const gateway=()=>new OpenAI({apiKey:process.env.THESYS_API_KEY,baseURL:process.env.OPENUI_BASE_URL||"https://api.thesys.dev/v1",timeout:45000,maxRetries:0});
export const model=()=>process.env.OPENUI_MODEL||"openai/gpt-6.2-sol";
/** One limiter per kind of call, so labelling a photo can never block an exhibition. */
export function callLimiter(){let window={minute:0,count:0};return()=>{const minute=Math.floor(Date.now()/60000);if(window.minute!==minute)window={minute,count:0};const max=Math.max(1,Math.min(100,Number(process.env.RELIC_LIVE_CALLS_PER_MINUTE)||12));if(window.count>=max)return false;window.count++;return true}}
