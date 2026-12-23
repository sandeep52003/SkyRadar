import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'SkyRadar — India Flight Tracking',
  description: 'Explore live aircraft positions across India and surrounding regions on a 3D globe.',
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang='en'><body>{children}</body></html>;
}
