const webpack = require('webpack');
const config = require('./webpack.config.js');

const compiler = webpack(config({}, { mode: 'production' }));

compiler.run((err, stats) => {
  if (err) {
    console.error(err);
    process.exit(1);
  }

  if (stats && stats.hasErrors()) {
    console.error(stats.compilation.errors);
    process.exit(1);
  }

  if (stats) {
    console.log(stats.toString({ colors: true }));
    console.log('Build completed successfully!');
  }
});

