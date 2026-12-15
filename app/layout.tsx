import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Rug Radar',
  description: 'Spot Solana rug-pull risk signals before you buy.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'sans-serif', background: '#0f1117', color: '#f0f0f0' }}>
        {children}
      </body>
    </html>
  )
}
