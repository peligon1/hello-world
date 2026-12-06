FROM python:3.13-slim
RUN pip install --no-cache-dir unifi-network-mcp==0.53.2 unifi-mcp-relay==0.3.23 \
 && apt-get update && apt-get install -y --no-install-recommends jq && rm -rf /var/lib/apt/lists/*
COPY run.sh /run.sh
RUN chmod +x /run.sh
CMD ["/run.sh"]
