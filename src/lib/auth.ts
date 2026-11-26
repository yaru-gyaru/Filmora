import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
const key = new TextEncoder().encode(process.env.SESSION_SECRET || "development-only-change-this-secret-now");
export async function setSession(userId:string){const token=await new SignJWT({userId}).setProtectedHeader({alg:"HS256"}).setExpirationTime("7d").sign(key);(await cookies()).set("filmora_session",token,{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",path:"/",maxAge:604800});}
export async function getUserId(){try{const token=(await cookies()).get("filmora_session")?.value;if(!token)return null;return (await jwtVerify(token,key)).payload.userId as string;}catch{return null;}}
