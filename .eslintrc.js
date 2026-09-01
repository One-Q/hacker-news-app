module.exports = {
  root: true,
  extends: '@react-native',
  rules: {
    'react-native/no-unused-styles': 'warn',
    'react-native/no-raw-text': 'warn',
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    indent: ['warn', 2, { SwitchCase: 1 }],
    semi: ['warn', 'always'],
  },
};
