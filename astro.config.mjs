import { defineConfig } from 'astro/config';

export default defineConfig({
  vite: {
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [{ name: 'three-core', test: /\/three\/build\/three\.core\.js$/ }],
          },
        },
      },
    },
    server: {
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/ISHAN_NARAYAN_SHUKA_RESUME.pdf'],
      },
    },
  },
});
