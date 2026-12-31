module.exports = function (api) {
  const production = api.env('production');
  return {
    presets: [
      [
        'babel-preset-expo',
        {
          jsxImportSource: production ? 'react' : '@welldone-software/why-did-you-render',
        },
      ],
    ],
  };
};
