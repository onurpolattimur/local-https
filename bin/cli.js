#!/usr/bin/env node

const { Command } = require('commander');
const chalk = require('chalk');
const CertificateManager = require('../lib/certificate');
const ProxyServer = require('../lib/proxy');
const HostsManager = require('../lib/hosts');
const package = require('../package.json');

const program = new Command();

program
  .name('local-https')
  .description('Serve local applications over HTTPS with custom domains')
  .version(package.version)
  .argument('<domain>', 'Local domain name (e.g., test.local.com)')
  .argument('<port>', 'Target port number where your app is running')
  .option('-p, --proxy-port <port>', 'HTTPS proxy port (default: 443)', '443')
  .action(async (domain, port, options) => {
    try {
      console.log(chalk.blue.bold('\n🚀 Local HTTPS Server\n'));

      // Validate port
      const targetPort = parseInt(port);
      const proxyPort = parseInt(options.proxyPort);

      if (isNaN(targetPort) || targetPort < 1 || targetPort > 65535) {
        console.error(chalk.red('❌ Invalid target port number'));
        process.exit(1);
      }

      if (isNaN(proxyPort) || proxyPort < 1 || proxyPort > 65535) {
        console.error(chalk.red('❌ Invalid proxy port number'));
        process.exit(1);
      }

      // Check and update hosts file
      console.log(chalk.cyan('📝 Checking hosts file...'));
      const hostsManager = new HostsManager();
      await hostsManager.addEntry(domain);

      if (!hostsManager.checkEntry(domain)) {
        console.log(chalk.yellow('\n⚠️  Please add the domain to your hosts file and run the command again.\n'));
        process.exit(1);
      }

      // Generate or load certificate
      console.log(chalk.cyan('🔐 Setting up SSL certificate...'));
      const certManager = new CertificateManager();

      // Check if mkcert is available
      const hasMkcert = certManager.isMkcertInstalled();
      const hasMkcertCA = hasMkcert && certManager.isMkcertCAInstalled();

      if (!hasMkcert) {
        console.log(chalk.yellow('⚠️  mkcert not found - using self-signed certificate'));
        console.log(chalk.gray(`   Install mkcert for trusted certificates: ${certManager.getMkcertInstallInstructions()}\n`));
      } else if (!hasMkcertCA) {
        console.log(chalk.yellow('⚠️  mkcert CA not installed - using self-signed certificate'));
        console.log(chalk.gray('   Run: mkcert -install\n'));
      }

      const credentials = certManager.generateCertificate(domain);

      if (credentials.method === 'mkcert') {
        console.log(chalk.green('✓ SSL certificate ready (trusted via mkcert)'));
      } else {
        console.log(chalk.green('✓ SSL certificate ready (self-signed)'));
      }

      // Start proxy server
      console.log(chalk.cyan('🌐 Starting HTTPS proxy server...'));
      const proxy = new ProxyServer(domain, proxyPort, targetPort);
      await proxy.start(credentials);

      console.log(chalk.green.bold('\n✓ Server is running!\n'));
      console.log(chalk.white(`  Local:            http://localhost:${targetPort}`));
      console.log(chalk.white(`  HTTPS Proxy:      https://${domain}${proxyPort !== 443 ? ':' + proxyPort : ''}`));

      if (credentials.method === 'mkcert') {
        console.log(chalk.white(`  Certificate:      Trusted (mkcert)\n`));
      } else {
        console.log(chalk.white(`  Certificate:      Self-signed (Browser warnings expected)\n`));
      }

      console.log(chalk.yellow('💡 Tips:'));
      if (credentials.method !== 'mkcert') {
        console.log(chalk.gray(`  - Install mkcert to avoid browser warnings`));
        console.log(chalk.gray(`  - ${certManager.getMkcertInstallInstructions()}`));
      }
      console.log(chalk.gray(`  - Press Ctrl+C to stop the server\n`));

      // Handle graceful shutdown
      process.on('SIGINT', () => {
        console.log(chalk.yellow('\n\n👋 Shutting down server...'));
        process.exit(0);
      });

    } catch (error) {
      if (error.code === 'EACCES' || error.code === 'EADDRINUSE') {
        console.error(chalk.red(`\n❌ Error: ${error.message}`));
        if (error.code === 'EACCES') {
          console.log(chalk.yellow(`\n💡 Try running with sudo or use a port > 1024:\n`));
          console.log(chalk.white(`   sudo npx local-https ${domain} ${port}`));
          console.log(chalk.white(`   or`));
          console.log(chalk.white(`   npx local-https ${domain} ${port} -p 8443\n`));
        } else {
          console.log(chalk.yellow(`\n💡 Port ${options.proxyPort} is already in use. Try a different port with -p option.\n`));
        }
      } else {
        console.error(chalk.red('\n❌ Error:'), error.message);
      }
      process.exit(1);
    }
  });

program.parse();
