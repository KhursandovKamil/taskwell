import { execSync } from 'node:child_process';

const javaHome = () =>
  execSync('/usr/libexec/java_home -v 25', { encoding: 'utf8' }).trim();

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export default {
  'frontend/**/*.{ts,tsx,css,scss,json,md}':
    'pnpm --dir frontend exec prettier --write',

  'backend/**/*.java': (files) => {
    const pattern = files.map(escapeRegex).join('|');
    return `env JAVA_HOME=${javaHome()} mvn -q -f backend/pom.xml -Pall spotless:apply -DspotlessFiles=${pattern}`;
  },
};
