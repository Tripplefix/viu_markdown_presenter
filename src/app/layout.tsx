import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'VIU Markdown Presenter',
  description: 'Create presentation slides with Markdown using Marp',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
