import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata={title:'SkyRadar — Global Flight Intelligence',description:'Explore aircraft positions on a 3D globe.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang='en'><body>{children}</body></html>}
