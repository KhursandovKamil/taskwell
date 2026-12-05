import { execSync } from 'node:child_process';

const javaHome = () =>
  execSync('/usr/libexec/java_home -v 25', { encoding: 'utf8' }).trim();

const exports = [
  'api', 'code', 'file', 'parser', 'tree', 'util',
].map((p) => `--add-exports=jdk.compiler/com.sun.tools.javac.${p}=ALL-UNNAMED`);

export default {
  'frontend/**/*.{ts,tsx,css,scss,json,md}':
    'pnpm --dir frontend exec prettier --write',

  'backend/**/*.java': (files) =>
    `${javaHome()}/bin/java ${exports.join(' ')} -jar backend/tools/google-java-format.jar --replace ${files.map((f) => `"${f}"`).join(' ')}`,
};
