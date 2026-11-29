// rspack build config for the @taskwell/app SPA.
// html-webpack-plugin and postcss-loader are used as in a webpack setup.
//
// SWC loader for .ts/.tsx mirrors tsconfig.json (target ES2022, module ESNext,
// moduleResolution bundler, jsx react-jsx, strict).
const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { DefinePlugin } = require('@rspack/core');

const APP_ROOT = __dirname; // packages/app
const UI_SRC = path.resolve(APP_ROOT, '../../packages/design-system/src');

module.exports = {
  context: APP_ROOT,
  entry: './src/index.tsx',
  output: {
    path: path.resolve(APP_ROOT, 'dist'),
    filename: '[name].[contenthash:8].js',
    chunkFilename: '[name].[contenthash:8].js',
    clean: true,
    publicPath: 'auto',
  },
  resolve: {
    // `@ui` is not a valid npm package name, so it cannot resolve through
    // plain node_modules package resolution. rspack resolves it through the
    // node_modules symlink created by scripts/ensure-ui-alias.js (like webpack)
    // and through this explicit alias, which is deterministic and independent
    // of symlink resolution.
    alias: {
      '@ui': UI_SRC,
    },
    extensions: ['.tsx', '.ts', '.js', '.jsx', '.mjs', '.json'],
  },
  module: {
    rules: [
      {
        test: /\.(ts|tsx)$/,
        exclude: /node_modules/,
        use: [
          {
            loader: 'builtin:swc-loader',
            options: {
              jsc: {
                target: 'es2022',
                parser: {
                  syntax: 'typescript',
                  tsx: true,
                },
                transform: {
                  react: {
                    runtime: 'automatic',
                  },
                },
              },
            },
          },
        ],
      },
      // CSS Modules for *.module.css files: postcss-loader transforms
      // (tailwind/autoprefixer), css-loader scopes classes and emits a JS module,
      // style-loader injects the result into <style> tags in the DOM.
      //
      // Note: no .module.css files exist in the codebase today; this rule keeps
      // the convention working if any are added later.
      {
        test: /\.module\.css$/,
        use: [
          'style-loader',
          {
            loader: 'css-loader',
            options: { modules: true },
          },
          'postcss-loader',
        ],
      },
      // Plain CSS (incl. src/index.css and node_modules CSS such as
      // bootstrap/bootstrap-icons imported by @ui): postcss-loader
      // (tailwindcss + autoprefixer from postcss.config.js) transforms the
      // CSS, css-loader emits it as a JS module, style-loader injects it
      // into <style> tags in the DOM.
      {
        test: /\.css$/,
        exclude: /\.module\.css$/,
        use: ['style-loader', 'css-loader', 'postcss-loader'],
      },
      // Assets: inline small files as data URIs, emit larger ones to dist/.
      {
        test: /\.(png|jpe?g|gif|svg|webp|ico|woff|woff2|eot|ttf|otf)$/,
        type: 'asset',
        parser: {
          dataUrlCondition: {
            maxSize: 8 * 1024,
          },
        },
      },
    ],
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: './index.html',
      filename: 'index.html',
      inject: 'body',
    }),
    // Expose import.meta.env.BASE_API_URL so src/api/client.ts (which reads it
    // with a fallback of http://localhost:8080) resolves at build time.
    new DefinePlugin({
      'import.meta.env.BASE_API_URL': JSON.stringify(
        process.env.BASE_API_URL ?? 'http://localhost:8080',
      ),
    }),
  ],
  devServer: {
    host: '0.0.0.0',
    port: 3000,
    hot: true,
    historyApiFallback: true,
    compress: true,
  },
  mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
  devtool: process.env.NODE_ENV === 'production' ? false : 'eval-cheap-module-source-map',
  optimization: {
    minimize: process.env.NODE_ENV === 'production',
    splitChunks: {
      chunks: 'all',
    },
  },
};
