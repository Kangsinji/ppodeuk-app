// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // supabase/functions는 Deno로 실행되는 서버 코드라 앱 lint에서 제외해요.
    ignores: ['dist/*', 'supabase/functions/**'],
  },
]);
