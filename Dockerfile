FROM node:22-alpine
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY server.js ./
COPY public ./public
RUN mkdir -p stream
# In Docker both ports must bind all interfaces inside the container;
# only publish them to localhost on the host (see docker-compose.yml).
ENV STREAMSIM_RTMP_BIND=0.0.0.0 STREAMSIM_WEB_BIND=0.0.0.0
EXPOSE 8787 1935
CMD ["node", "server.js"]
