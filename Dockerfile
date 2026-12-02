# Serves the site exactly as GitHub Pages would: plain files, no build.
# The unprivileged image runs nginx as an ordinary user on port 8080.
FROM nginxinc/nginx-unprivileged:1.27.5-alpine
COPY --chown=nginx:nginx index.html courses.js /usr/share/nginx/html/
COPY --chown=nginx:nginx assets /usr/share/nginx/html/assets
COPY --chown=nginx:nginx courses /usr/share/nginx/html/courses
EXPOSE 8080
