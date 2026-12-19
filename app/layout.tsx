import type {Metadata} from "next";
import {EB_Garamond,Sorts_Mill_Goudy} from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
// Both are open-licensed (SIL OFL) and served from this site. Garamond supplies letters that Goudy lacks, such as Ọ and Ẹ.
const goudy=Sorts_Mill_Goudy({weight:"400",style:["normal","italic"],subsets:["latin","latin-ext"],variable:"--goudy",adjustFontFallback:false});
const garamond=EB_Garamond({style:["normal","italic"],subsets:["latin","latin-ext","vietnamese"],variable:"--garamond",adjustFontFallback:false,preload:false});
// Goudy's old-style 1 reads as a capital I, which spoils dates and label numbers.
const digits=localFont({src:"./fonts/eb-garamond-latin.woff2",weight:"400 800",variable:"--digits",adjustFontFallback:false,declarations:[{prop:"unicode-range",value:"U+0030-0039"}]});
export const metadata:Metadata={title:"RELIC — A museum for everything worth remembering",description:"Explore source-backed exhibitions generated with OpenUI."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" className={`${goudy.variable} ${garamond.variable} ${digits.variable}`}><body>{children}</body></html>}
