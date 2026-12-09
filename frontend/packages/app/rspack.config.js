const dotenv = require('dotenv');
const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { DefinePlugin } = require('@rspack/core');

const APP_ROOT = __dirname;

dotenv.config({ path: path.resolve(APP_ROOT, '.env') });

const configEnvs = Object.fromEntries(
  Object.entries(process.env).filter(([, value]) => value !== undefined),
);

const define = {
  'globalThis.CONFIG_ENVS': JSON.stringify(configEnvs),
};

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
    extensions: ['.tsx', '.ts', '.js', '.jsx', '.mjs', '.json'],
    alias: {
      '@': path.resolve(APP_ROOT, 'src'),
      '@api': path.resolve(APP_ROOT, 'src/api'),
      '@config': path.resolve(APP_ROOT, 'src/config'),
      '@consts': path.resolve(APP_ROOT, 'src/consts'),
      '@hooks': path.resolve(APP_ROOT, 'src/hooks'),
      '@modules': path.resolve(APP_ROOT, 'src/modules'),
      '@routes': path.resolve(APP_ROOT, 'src/routes'),
      '@sagas': path.resolve(APP_ROOT, 'src/sagas'),
      '@store': path.resolve(APP_ROOT, 'src/store'),
      '@types': path.resolve(APP_ROOT, 'src/types'),
      '@ui': path.resolve(APP_ROOT, 'src/ui'),
    },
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
      {
        test: /\.css$/,
        exclude: /\.module\.css$/,
        use: ['style-loader', 'css-loader', 'postcss-loader'],
      },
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
    new DefinePlugin(define),
  ],
  devServer: {
    host: '0.0.0.0',
    port: 3000,
    hot: true,
    historyApiFallback: true,
    compress: true,
  },
  mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
  devtool:
    process.env.NODE_ENV === 'production'
      ? false
      : 'eval-cheap-module-source-map',
  optimization: {
    minimize: process.env.NODE_ENV === 'production',
    splitChunks: {
      chunks: 'all',
    },
  },
};
