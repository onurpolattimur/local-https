const fs = require('fs');
const { execSync } = require('child_process');
const os = require('os');
const chalk = require('chalk');
const readline = require('readline');

class HostsManager {
  constructor() {
    this.hostsPath = os.platform() === 'win32'
      ? 'C:\\Windows\\System32\\drivers\\etc\\hosts'
      : '/etc/hosts';
    this.marker = '# local-https managed';
  }

  needsUpdate(domain) {
    try {
      const hostsContent = fs.readFileSync(this.hostsPath, 'utf8');
      const entry = `127.0.0.1 ${domain}`;
      return !hostsContent.includes(entry);
    } catch (err) {
      return true;
    }
  }

  getUpdateCommand(domain) {
    const entry = `127.0.0.1 ${domain} ${this.marker}`;

    if (os.platform() === 'win32') {
      return `echo ${entry} >> ${this.hostsPath}`;
    } else {
      return `echo "${entry}" | sudo tee -a ${this.hostsPath}`;
    }
  }

  async prompt(question) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    return new Promise((resolve) => {
      rl.question(question, (answer) => {
        rl.close();
        resolve(answer.toLowerCase().trim());
      });
    });
  }

  async addEntryAutomatically(domain) {
    const entry = `127.0.0.1 ${domain} ${this.marker}`;

    try {
      if (os.platform() === 'win32') {
        // Windows - requires admin privileges
        execSync(`echo ${entry} >> ${this.hostsPath}`, { stdio: 'inherit' });
      } else {
        // macOS/Linux - use sudo
        execSync(`echo "${entry}" | sudo tee -a ${this.hostsPath} > /dev/null`, { stdio: 'inherit' });
      }
      return true;
    } catch (error) {
      console.error(chalk.red(`\n❌ Failed to update hosts file: ${error.message}`));
      return false;
    }
  }

  async addEntry(domain) {
    if (!this.needsUpdate(domain)) {
      console.log(chalk.green(`✓ Domain ${domain} already exists in hosts file`));
      return true;
    }

    console.log(chalk.yellow(`\n⚠️  Domain ${domain} needs to be added to your hosts file.`));

    const answer = await this.prompt(chalk.cyan('\nWould you like to add it automatically? (y/n): '));

    if (answer === 'y' || answer === 'yes') {
      console.log(chalk.cyan('\n📝 Adding entry to hosts file...'));
      if (os.platform() !== 'win32') {
        console.log(chalk.gray('(You may be prompted for your password)\n'));
      }

      const success = await this.addEntryAutomatically(domain);

      if (success) {
        console.log(chalk.green('✓ Hosts file updated successfully'));
        return true;
      } else {
        console.log(chalk.yellow('\n💡 Please add it manually:'));
        console.log(chalk.white(this.getUpdateCommand(domain)));
        return false;
      }
    } else {
      console.log(chalk.yellow('\n💡 Please add it manually:'));
      console.log(chalk.white(this.getUpdateCommand(domain)));
      console.log();
      return false;
    }
  }

  checkEntry(domain) {
    return !this.needsUpdate(domain);
  }
}

module.exports = HostsManager;
