FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 JIULIU_CONTAINER=1 PYTHONUNBUFFERED=1
WORKDIR /opt/jiuliu
COPY app/ ./app/
COPY launch.py .
RUN mkdir -p /data && chown 10001:10001 /data
USER 10001:10001
CMD ["python","-I","-B","-u","launch.py","--data","/data","--port","8765","--no-browser"]
