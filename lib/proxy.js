const https = require('https');
const httpProxy = require('http-proxy');
const chalk = require('chalk');

class ProxyServer {
  constructor(domain, port, targetPort) {
    this.domain = domain;
    this.port = port || 443;
    this.targetPort = targetPort;
    this.proxy = httpProxy.createProxyServer({
      target: `http://localhost:${targetPort}`,
      ws: true,
      changeOrigin: true
    });

    this.setupErrorHandling();
  }

  setupErrorHandling() {
    this.proxy.on('error', (err, req, res) => {
      console.error(chalk.red(`Proxy error: ${err.message}`));
      if (res.writeHead) {
        res.writeHead(502, { 'Content-Type': 'text/plain' });
        res.end(`Bad Gateway: Cannot connect to localhost:${this.targetPort}`);
      }
    });

    this.proxy.on('proxyReq', (proxyReq, req, res) => {
      proxyReq.setHeader('X-Forwarded-Proto', 'https');
      proxyReq.setHeader('X-Forwarded-Host', req.headers.host);
    });
  }

  start(credentials) {
    const server = https.createServer(credentials, (req, res) => {
      this.proxy.web(req, res);
    });

    server.on('upgrade', (req, socket, head) => {
      this.proxy.ws(req, socket, head);
    });

    return new Promise((resolve, reject) => {
      server.listen(this.port, (err) => {
        if (err) {
          reject(err);
        } else {
          resolve(server);
        }
      });
    });
  }
}

module.exports = ProxyServer;
