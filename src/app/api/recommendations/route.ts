import {NextResponse} from "next/server";
import prisma from "@/lib/db";
import {getUserId} from "@/lib/auth";
import {demoMovies} from "@/lib/demo-movies";

export async function GET(req:Request){
  const {searchParams}=new URL(req.url);
  const mode=searchParams.get("mode")||"for-you";
  const genre=searchParams.get("genre")||"Все";
  const seed=searchParams.get("movie");
  const mood=searchParams.get("mood")||"";
  const group=searchParams.get("group")||"";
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
  if(mode==="hidden")sample=sample.filter(m=>m.votes<18000&&m.rating>=7.7).sort((a,b)=>b.rating-a.rating);
  else if(mode==="mood"){
    const map:Record<string,string[]>={"Уютно":["Комедия","Семейный","Мелодрама"],"Вдохновиться":["Драма","Приключения","История"],"Напряжённо":["Триллер","Детектив","Боевик"],"Помечтать":["Фэнтези","Фантастика","Анимация"]};
    const wanted=map[mood]||map["Уютно"];sample=sample.filter(m=>m.genres.some(g=>wanted.includes(g))).sort((a,b)=>b.rating-a.rating);
  }else if(mode==="together"&&group){const shared=group.split(",").filter(Boolean);sample=sample.filter(m=>shared.every(g=>m.genres.includes(g))).sort((a,b)=>b.rating-a.rating);}
  else if(mode==="together")sample=sample.filter(m=>m.rating>=7.8).sort((a,b)=>b.rating-a.rating);
  else if(seed){const source=demoMovies.find(m=>m.id===seed);if(source)sample=sample.filter(m=>m.id!==seed).sort((a,b)=>(b.genres.filter(g=>source.genres.includes(g)).length*3+b.cast.filter(c=>source.cast.includes(c)).length)-(a.genres.filter(g=>source.genres.includes(g)).length*3+a.cast.filter(c=>source.cast.includes(c)).length));}
  else sample=sample.sort((a,b)=>b.rating-a.rating);
  return NextResponse.json(sample.slice(0,12).map(m=>({...m,reason:mode==="hidden"?"Высокая оценка и пока мало зрительских голосов":mode==="together"?"Хорошо подходит для общего просмотра":mode==="mood"?`Подходит под настроение «${mood||"Уютно"}»`:seed?"Похож по жанру и актёрскому составу":"Популярный фильм с высоким рейтингом"})));
}
