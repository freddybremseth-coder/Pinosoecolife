/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: import.meta.dirname
  },
  async redirects() {
    // The sitemap and all public canonical tags use the www hostname.
    // Redirect public pages only; keep API, portal and preview hosts untouched.
    const publicPaths = [
      "/", "/eiendommer/:path*", "/tomter/:path*", "/omrader/:path*",
      "/livet-i-innlandet/:path*", "/selvforsynt-liv/:path*", "/magasin/:path*",
      "/kjopsprosessen/:path*", "/om-freddy", "/bolig-i-pinoso", "/nybygg-i-pinoso",
      "/tomt-i-pinoso", "/bygge-hus-i-pinoso", "/bolig-i-alicante-innland",
      "/villa-med-stor-tomt-i-spania", "/sitemap.xml", "/robots.txt",
    ];
    const areaMoves = [
      ...["pinoso","monovar","la-romana","hondon-dalene","hondon-de-las-nieves","aspe","novelda","monforte-del-cid","biar","villena","sax","jumilla","castalla","banyeres-de-mariola","busot"].map(slug => [
        "/livet-i-innlandet/" + slug, "/omrader/" + (slug === "hondon-dalene" ? "hondon-dalen" : slug)
      ]),
      ["/omrader/aspe-monforte", "/omrader"],
      ["/omrader/hondon-dalene", "/omrader/hondon-dalen"],
    ];
    const editorialMoves = [
  [
    "du-kjoper-rommet-rundt-huset",
    "/magasin/10000-m2-hva-gjor-du-med-plassen"
  ],
  [
    "privatliv-er-den-nye-luksusen",
    "/magasin/10000-m2-hva-gjor-du-med-plassen"
  ],
  [
    "fra-supermarked-til-egen-hage",
    "/selvforsynt-liv/dyrk-egen-mat"
  ],
  [
    "ferske-egg-frukttraer-mer-selvberget-liv",
    "/selvforsynt-liv"
  ],
  [
    "fra-blank-tomt-til-eget-landskap",
    "/selvforsynt-liv/planlegg-tomten"
  ],
  [
    "regenerativt-jordbruk",
    "/selvforsynt-liv/regenerativt-jordbruk"
  ],
  [
    "trygg-kjopsprosess",
    "/kjopsprosessen"
  ],
  [
    "costa-blanca-nord",
    "/kjopsprosessen/kjope-tomt-i-spania"
  ],
  [
    "10000-m2-i-praksis-for-du-bygger",
    "/kjopsprosessen/kjope-tomt-i-spania"
  ]
];
    return [
      ...editorialMoves.flatMap(([slug, destination]) => ["magasin", "artikler", "boligartikler", "guider"].flatMap(prefix => {
        const source = `/${prefix}/${slug}`;
        return [
          { source, has: [{ type: "host", value: "pinosoecolife\\.com" }], destination: "https://www.pinosoecolife.com" + destination, permanent: true },
          { source, destination, permanent: true },
        ];
      })),
      ...areaMoves.flatMap(([source, destination]) => [
        { source, has: [{ type: "host", value: "pinosoecolife\\.com" }], destination: "https://www.pinosoecolife.com" + destination, permanent: true },
        { source, destination, permanent: true },
      ]),
      { source: "/tomt-i-pinoso", has: [{ type: "host", value: "pinosoecolife\\.com" }], destination: "https://www.pinosoecolife.com/kjopsprosessen/kjope-tomt-i-spania", permanent: true },
      { source: "/tomt-i-pinoso", destination: "/kjopsprosessen/kjope-tomt-i-spania", permanent: true },
      ...["/bygge-hus-i-pinoso", "/nybygg-i-pinoso"].flatMap((source) => [
        { source, has: [{ type: "host", value: "pinosoecolife\\.com" }], destination: "https://www.pinosoecolife.com/kjopsprosessen/bygge-hus-i-spania", permanent: true },
        { source, destination: "/kjopsprosessen/bygge-hus-i-spania", permanent: true },
      ]),
      { source: "/bolig-i-pinoso", has: [{ type: "host", value: "pinosoecolife\\.com" }], destination: "https://www.pinosoecolife.com/kjopsprosessen/kjope-hus-i-spania", permanent: true },
      { source: "/bolig-i-pinoso", destination: "/kjopsprosessen/kjope-hus-i-spania", permanent: true },
      ...publicPaths.map((source) => ({
        source,
        has: [{ type: "host", value: "pinosoecolife\\.com" }],
        destination: `https://www.pinosoecolife.com${source}`,
        permanent: true,
      })),
      // Legacy PHP homepage (both apex and www) is the same content as /.
      { source: "/index.php", destination: "/", permanent: true },
      { source: "/artikler", destination: "/magasin", permanent: true },
      { source: "/artikler/:slug", destination: "/magasin/:slug", permanent: true },
      { source: "/boligartikler", destination: "/magasin", permanent: true },
      { source: "/boligartikler/:slug", destination: "/magasin/:slug", permanent: true },
      { source: "/guider", destination: "/magasin", permanent: true },
      { source: "/guider/:slug", destination: "/magasin/:slug", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "realtyflow.chatgenius.pro" }
    ]
  }
};

export default nextConfig;
