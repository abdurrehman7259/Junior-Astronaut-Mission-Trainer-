import { Html, Head, Main, NextScript } from 'next/document';

// The data the game reads on start (see src/app/data.js). Preloading fetches it alongside the scripts.
const START_DATA = ['donki-events', 'donki-mars-events', 'mars-site', 'osdr-facts', 'radlab-dose'];

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <meta
          name="description"
          content="Moon Base Cadets: run a Moon or Mars base for 10 days while real NASA solar events hit your base."
        />
        <meta name="referrer" content="no-referrer" />
        {START_DATA.map((name) => (
          <link key={name} rel="preload" href={`/data/${name}.json`} as="fetch" crossOrigin="anonymous" />
        ))}
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
