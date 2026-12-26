# Frame-accurate cloud video clip cutter (YouTube, TikTok, Instagram Reels, Facebook, X, 1,000+ sites).
# Zero local FFmpeg or full-file downloads required.
FROM node:22-alpine

WORKDIR /app
COPY package.json index.js index.d.ts LICENSE README.md ./
COPY bin ./bin
RUN chmod +x /app/bin/cli.js \
    && ln -s /app/bin/cli.js /usr/local/bin/video-clip-suprsonic \
    && mkdir -p /clips && chown node:node /clips

USER node
WORKDIR /clips
ENTRYPOINT ["video-clip-suprsonic"]
CMD ["--help"]
