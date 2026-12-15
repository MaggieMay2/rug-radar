import "./globals.css";

export const metadata = {
  title: "Rug Radar: rug-pull risk signals for Solana tokens",
  description:
    "Connect your wallet and see, in plain language, which Solana tokens show the warning signs of a rug pull. Data by CoinGecko.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body>{children}</body>
    </html>
  );
}
