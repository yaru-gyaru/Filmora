import {NextResponse} from "next/server";
import prisma from "@/lib/db";
import {getUserId} from "@/lib/auth";
import {demoMovies} from "@/lib/demo-movies";

export async function GET(req:Request){
  const {searchParams}=new URL(req.url);
  const mode=searchParams.get("mode")||"for-you";
  const genre=searchParams.get("genre")||"Все";
  const seed=searchParams.get("movie");
  try{
    const userId=await getUserId();
    const prefs=userId?await prisma.preference.findUnique({where:{userId}}):null;
    const ratings=userId?await prisma.rating.findMany({where:{userId},include:{movie:true}}):[];
    const excluded=ratings.map(r=>r.movieId);
    const favGenres=new Set([...(prefs?.genres||[]),...ratings.filter(r=>r.value>=4).flatMap(r=>r.movie.genres)]);
    let movies=await prisma.movie.findMany({where:{id:{notIn:excluded},...(genre!=="Все"?{genres:{has:genre}}:{})}});
    if(movies.length){
      if(mode==="hidden")movies=movies.filter(m=>m.votes<12000&&m.rating>=7.5);
      if(seed){const source=await prisma.movie.findUnique({where:{id:seed}});if(source)movies=movies.filter(m=>m.id!==seed).sort((a,b)=>(b.genres.filter(g=>source.genres.includes(g)).length*2+b.cast.filter(c=>source.cast.includes(c)).length)-(a.genres.filter(g=>source.genres.includes(g)).length*2+a.cast.filter(c=>source.cast.includes(c)).length));}
      else movies=movies.sort((a,b)=>(b.genres.filter(g=>favGenres.has(g)).length*3+b.rating/10)-(a.genres.filter(g=>favGenres.has(g)).length*3+a.rating/10));
      return NextResponse.json(movies.slice(0,12).map(m=>({...m,reason:favGenres.size?"Совпадает с жанрами фильмов, которые вам понравились":"Демонстрационная рекомендация по жанру и настроению"})));
    }
  }catch{/* Fall back to the built-in sample catalog when the database is unavailable. */}
  let sample=demoMovies.filter(m=>genre==="Все"||m.genres.includes(genre));
  if(mode==="hidden")sample=sample.filter(m=>m.rating>=7.8).sort((a,b)=>a.votes-b.votes);
  if(seed){const source=demoMovies.find(m=>m.id===seed);if(source)sample=sample.filter(m=>m.id!==seed).sort((a,b)=>(b.genres.filter(g=>source.genres.includes(g)).length*2)-(a.genres.filter(g=>source.genres.includes(g)).length*2));}
  return NextResponse.json(sample.slice(0,12).map(m=>({...m,reason:"Демо-подбор по жанру и атмосфере фильма"})));
}
