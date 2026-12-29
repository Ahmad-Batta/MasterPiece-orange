import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Opportunity details only need the first bilingual name for each course code.
const courseNames = {
  name: 'course-names',
  enforce: 'pre',
  transform(source, id) {
    if (!id.endsWith('hu_it_study_plans.json?course-names')) return;

    const plans = JSON.parse(source);
    const names = new Map();
    for (const plan of plans.majors) {
      for (const { code, name_ar, name_en } of plan.courses) {
        if (!names.has(code)) names.set(code, { name_ar, name_en });
      }
    }
    return JSON.stringify([...names]);
  },
};

export default defineConfig({
  plugins: [react(), courseNames],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const modulePath = id.replaceAll(String.fromCharCode(92), '/');
          // Cache both dictionaries together so switching and English fallback stay synchronous.
          if (modulePath.includes('/src/locales/')) return 'translations';
          if (modulePath.includes('/node_modules/gsap/')) return 'animation-gsap';
          if (modulePath.includes('/node_modules/motion')) return 'animation-motion';
        },
      },
    },
  },
});
