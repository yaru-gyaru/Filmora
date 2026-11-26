import type {Metadata} from "next";import "./globals.css";
export const metadata:Metadata={title:"Filmora — найдём ваш фильм",description:"Персональные рекомендации фильмов для вашего вечера"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ru"><body>{children}</body></html>}
