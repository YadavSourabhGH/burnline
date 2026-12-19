import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The report page builds its metadata from a database read, and Next streams
  // metadata by default: the tags land after </head> and a script moves them
  // into place. Crawlers and Lighthouse read the first response, so they saw a
  // page with no description. Blocking metadata for every user agent puts the
  // tags in the head of the first response instead of the last.
  htmlLimitedBots: /.*/,
};

export default nextConfig;
