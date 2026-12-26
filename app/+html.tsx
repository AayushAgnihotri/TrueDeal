import { ScrollViewStyleReset } from 'expo-router/html';
import type { ReactNode } from 'react';

export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no"
        />
        <title>TrueDeal — The Art of Better Decisions</title>
        <meta
          name="description"
          content="Think beyond the price tag. Compare total ownership costs, find break-even flip points, simulate multi-year cash flow, and make better decisions with deterministic math."
        />
        <meta property="og:title" content="TrueDeal — The Art of Better Decisions" />
        <meta
          property="og:description"
          content="Every important decision has a bigger picture. Understand the costs, explore the trade-offs, and see what happens next."
        />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="https://truedeal.app/og-image.png" />
        <link rel="canonical" href="https://truedeal.app/" />
        <meta name="theme-color" content="#020202" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: responsiveBackground }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

const responsiveBackground = `
body {
  background-color: #F9F7DB;
}
@media (prefers-color-scheme: dark) {
  body {
    background-color: #020202;
  }
}`;
