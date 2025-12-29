const path = require('path');
const CopyWebpackPlugin = require('copy-webpack-plugin');

module.exports = (env, argv) => {
  const isProduction = argv.mode === 'production';

  return {
    entry: {
      'background/service-worker': './src/background/service-worker.ts',
      'content/content': './src/content/content.ts',
      'popup/popup': './src/popup/popup.ts',
      'options/options': './src/options/options.ts',
    },
    output: {
      path: path.resolve(__dirname, 'public'),
      filename: '[name].js',
      clean: {
        keep: /assets\/icons\/.*\.(png|jpg|jpeg|gif|svg|ico)$/,
      },
    },
    resolve: {
      extensions: ['.ts', '.js'],
      alias: {
        '@shared': path.resolve(__dirname, 'src/shared'),
        '@content': path.resolve(__dirname, 'src/content'),
        '@background': path.resolve(__dirname, 'src/background'),
        '@popup': path.resolve(__dirname, 'src/popup'),
      },
    },
    module: {
      rules: [
        {
          test: /\.ts$/,
          use: 'ts-loader',
          exclude: /node_modules/,
        },
        {
          test: /\.css$/,
          use: ['style-loader', 'css-loader'],
        },
      ],
    },
    plugins: [
      new CopyWebpackPlugin({
        patterns: [
          { from: 'manifest.json', to: 'manifest.json' },
          { from: 'src/popup/popup.html', to: 'popup/popup.html' },
          { from: 'src/options/options.html', to: 'options/options.html' },
          { from: 'src/popup/styles/popup.css', to: 'popup/styles/popup.css', noErrorOnMissing: true },
          { from: 'src/options/styles/options.css', to: 'options/styles/options.css', noErrorOnMissing: true },
          { 
            from: 'src/assets/icons', 
            to: 'assets/icons', 
            noErrorOnMissing: true,
            globOptions: {
              ignore: ['**/README.md']
            }
          },
        ],
      }),
    ],
    devtool: isProduction ? 'source-map' : 'inline-source-map',
    optimization: {
      minimize: isProduction,
    },
  };
};

