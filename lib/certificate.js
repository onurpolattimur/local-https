const selfsigned = require('selfsigned');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const chalk = require('chalk');

class CertificateManager {
  constructor() {
    this.certsDir = path.join(__dirname, '../certs');
    this.ensureCertsDirectory();
  }

  ensureCertsDirectory() {
    if (!fs.existsSync(this.certsDir)) {
      fs.mkdirSync(this.certsDir, { recursive: true });
    }
  }

  getCertificatePath(domain) {
    return {
      cert: path.join(this.certsDir, `${domain}.crt`),
      key: path.join(this.certsDir, `${domain}.key`)
    };
  }

  certificateExists(domain) {
    const paths = this.getCertificatePath(domain);
    return fs.existsSync(paths.cert) && fs.existsSync(paths.key);
  }

  isMkcertInstalled() {
    try {
      execSync('mkcert -version', { stdio: 'pipe' });
      return true;
    } catch (error) {
      return false;
    }
  }

  isMkcertCAInstalled() {
    try {
      const result = execSync('mkcert -CAROOT', { encoding: 'utf8' });
      const caRoot = result.trim();
      return fs.existsSync(path.join(caRoot, 'rootCA.pem'));
    } catch (error) {
      return false;
    }
  }

  generateWithMkcert(domain) {
    const paths = this.getCertificatePath(domain);

    try {
      // Get the actual user's home directory (not root's when using sudo)
      const actualUser = process.env.SUDO_USER || process.env.USER;
      const actualHome = process.env.SUDO_USER
        ? execSync(`eval echo ~${process.env.SUDO_USER}`, { encoding: 'utf8' }).trim()
        : process.env.HOME;

      // Generate certificate with mkcert, using the actual user's CA
      execSync(`mkcert -cert-file "${paths.cert}" -key-file "${paths.key}" "${domain}" "*.${domain}"`, {
        stdio: 'pipe',
        env: {
          ...process.env,
          HOME: actualHome,
          USER: actualUser
        }
      });

      return this.loadCertificate(domain);
    } catch (error) {
      throw new Error(`Failed to generate certificate with mkcert: ${error.message}`);
    }
  }

  generateWithSelfSigned(domain) {
    const attrs = [{ name: 'commonName', value: domain }];
    const options = {
      days: 365,
      algorithm: 'sha256',
      extensions: [
        {
          name: 'basicConstraints',
          cA: true
        },
        {
          name: 'keyUsage',
          keyCertSign: true,
          digitalSignature: true,
          nonRepudiation: true,
          keyEncipherment: true,
          dataEncipherment: true
        },
        {
          name: 'extKeyUsage',
          serverAuth: true,
          clientAuth: true,
          codeSigning: true,
          timeStamping: true
        },
        {
          name: 'subjectAltName',
          altNames: [
            {
              type: 2,
              value: domain
            },
            {
              type: 2,
              value: `*.${domain}`
            }
          ]
        }
      ]
    };

    const pems = selfsigned.generate(attrs, options);
    const paths = this.getCertificatePath(domain);

    fs.writeFileSync(paths.cert, pems.cert);
    fs.writeFileSync(paths.key, pems.private);

    return {
      cert: pems.cert,
      key: pems.private,
      method: 'self-signed'
    };
  }

  deleteCertificate(domain) {
    const paths = this.getCertificatePath(domain);
    try {
      if (fs.existsSync(paths.cert)) {
        fs.unlinkSync(paths.cert);
      }
      if (fs.existsSync(paths.key)) {
        fs.unlinkSync(paths.key);
      }
    } catch (error) {
      console.warn(chalk.yellow(`⚠️  Failed to delete old certificate: ${error.message}`));
    }
  }

  generateCertificate(domain) {
    // Always delete existing certificate to regenerate with correct CA
    if (this.certificateExists(domain)) {
      console.log(chalk.gray('Removing old certificate...'));
      this.deleteCertificate(domain);
    }

    // Try mkcert first
    if (this.isMkcertInstalled() && this.isMkcertCAInstalled()) {
      try {
        const cert = this.generateWithMkcert(domain);
        return {
          ...cert,
          method: 'mkcert'
        };
      } catch (error) {
        console.warn(chalk.yellow(`⚠️  mkcert failed, falling back to self-signed: ${error.message}`));
      }
    }

    // Fallback to self-signed
    return this.generateWithSelfSigned(domain);
  }

  loadCertificate(domain) {
    const paths = this.getCertificatePath(domain);
    return {
      cert: fs.readFileSync(paths.cert, 'utf8'),
      key: fs.readFileSync(paths.key, 'utf8')
    };
  }

  getMkcertInstallInstructions() {
    const platform = process.platform;

    const instructions = {
      darwin: 'brew install mkcert && mkcert -install',
      linux: 'Visit: https://github.com/FiloSottile/mkcert#installation',
      win32: 'choco install mkcert (or visit: https://github.com/FiloSottile/mkcert#windows)'
    };

    return instructions[platform] || instructions.linux;
  }
}

module.exports = CertificateManager;
