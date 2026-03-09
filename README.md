# local-https

Serve local applications over HTTPS with custom domains. Perfect for local development that requires HTTPS.

## Features

- 🔐 Trusted SSL certificates with mkcert (no browser warnings!)
- 🔄 Automatic fallback to self-signed certificates
- 🚀 Simple one-command setup
- 🌐 Custom local domain support
- 🔄 WebSocket support
- 📝 Automatic hosts file management
- 📦 No global installation required

## Installation

No installation needed! Use with `npx`:

```bash
npx local-https <domain> <port>
```

### Recommended: Install mkcert for Trusted Certificates

To avoid browser security warnings, install [mkcert](https://github.com/FiloSottile/mkcert):

**macOS:**
```bash
brew install mkcert
mkcert -install
```

**Linux:**
```bash
# See: https://github.com/FiloSottile/mkcert#installation
```

**Windows:**
```bash
choco install mkcert
mkcert -install
```

Once installed, `local-https` will automatically use mkcert to generate trusted certificates!

## Usage

### Basic Usage

```bash
npx local-https test.local.com 3000
```

This will:
1. Prompt you to add `test.local.com` to your hosts file (automatically if you confirm)
2. Generate a trusted SSL certificate using mkcert (or self-signed if mkcert is not available)
3. Start an HTTPS proxy on port 443 (default)
4. Forward all requests to `http://localhost:3000`

### Custom HTTPS Port

If you don't have permission to use port 443 or it's already in use:

```bash
npx local-https test.local.com 3000 -p 8443
```

Then access your app at `https://test.local.com:8443`

### Examples

```bash
# React app running on port 3000
npx local-https myapp.local.com 3000

# Next.js app on port 3000 with custom HTTPS port
npx local-https nextapp.local.com 3000 -p 8443

# Express API on port 4000
npx local-https api.local.com 4000
```

## Setup

### 1. (Optional) Install mkcert

For the best experience without browser warnings:

```bash
# macOS
brew install mkcert && mkcert -install

# Windows
choco install mkcert && mkcert -install

# Linux - see https://github.com/FiloSottile/mkcert#installation
```

### 2. Update Hosts File

The tool will automatically prompt you to add an entry to your hosts file. Simply answer 'y' when asked, and it will handle it for you (requires sudo password on macOS/Linux).

Or manually add it:

**macOS/Linux:**
```bash
sudo sh -c 'echo "127.0.0.1 test.local.com # local-https managed" >> /etc/hosts'
```

**Windows (as Administrator):**
```cmd
echo 127.0.0.1 test.local.com # local-https managed >> C:\Windows\System32\drivers\etc\hosts
```

### 3. Run with Appropriate Permissions

For port 443 (default HTTPS port), you'll need sudo on macOS/Linux:

```bash
sudo npx local-https test.local.com 3000
```

Or use a port > 1024 without sudo:

```bash
npx local-https test.local.com 3000 -p 8443
```

### 4. Browser Access

**With mkcert (recommended):** Just visit `https://test.local.com` - no warnings! ✨

**Without mkcert:** You'll see a security warning (safe for local dev):
- **Chrome**: Click "Advanced" → "Proceed to test.local.com (unsafe)"
- **Firefox**: Click "Advanced" → "Accept the Risk and Continue"
- **Safari**: Click "Show Details" → "visit this website"

## How It Works

1. **Hosts File**: Adds your custom domain to `/etc/hosts` pointing to `127.0.0.1`
2. **Certificate Generation**:
   - First tries to use mkcert for trusted certificates
   - Falls back to self-signed certificates if mkcert is not available
3. **HTTPS Server**: Starts an HTTPS server with the generated certificate
4. **Proxy**: Forwards all requests to your local application running on the specified port
5. **WebSocket Support**: Automatically handles WebSocket connections for real-time apps

## Options

```
Arguments:
  domain              Local domain name (e.g., test.local.com)
  port                Target port number where your app is running

Options:
  -p, --proxy-port    HTTPS proxy port (default: 443)
  -V, --version       Output the version number
  -h, --help          Display help for command
```

## Troubleshooting

### Port 443 requires sudo

```bash
sudo npx local-https test.local.com 3000
```

Or use a different port:

```bash
npx local-https test.local.com 3000 -p 8443
```

### Browser still shows warning with mkcert

Make sure you've run `mkcert -install`:

```bash
mkcert -install
```

Then delete the old certificate and regenerate:

```bash
# If certificates were created with sudo, you need sudo to remove them
sudo rm -rf certs/

# Then run the command again
npx local-https test.local.com 3000
```

**Note:** If you ran the tool with `sudo`, the certificates might have been created with root user's mkcert CA instead of your user's CA. Always delete old certs after installing mkcert.

### Domain not resolving

Make sure you've added the domain to your hosts file:

```bash
cat /etc/hosts | grep test.local.com
```

### Target app not running

Make sure your application is running on the specified port before starting local-https:

```bash
# Start your app first
npm run dev

# Then in another terminal
npx local-https test.local.com 3000
```

## Use Cases

- Testing OAuth flows that require HTTPS
- Service workers and PWA development
- Testing secure cookies
- WebRTC development
- Testing HTTPS-only browser APIs
- Cross-domain cookie testing

## License

MIT
