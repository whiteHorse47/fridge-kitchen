FROM python:3.13-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    FRIDGE_DB=/data/accounts.sqlite3 \
    PORT=8765

WORKDIR /app
COPY requirements.txt ./
RUN python -m pip install --no-cache-dir --disable-pip-version-check -r requirements.txt \
    && groupadd --system --gid 10001 kitchen \
    && useradd --system --uid 10001 --gid kitchen --no-create-home kitchen \
    && install -d -m 0700 -o kitchen -g kitchen /data

COPY index.html ./
COPY assets/ ./assets/
COPY css/ ./css/
COPY js/ ./js/
COPY server/app.py server/wsgi.py ./server/

USER kitchen:kitchen
VOLUME ["/data"]
EXPOSE 8765
CMD ["gunicorn", "--workers", "1", "--worker-class", "gthread", "--threads", "4", "server.wsgi:create_app()"]
