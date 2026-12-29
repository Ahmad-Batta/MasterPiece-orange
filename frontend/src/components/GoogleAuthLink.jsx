import { useTranslation } from 'react-i18next';
import { m as motion } from 'motion/react';

function googleRedirectUrl(role) {
  const configuredApi = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
  const apiOrigin = configuredApi.replace(/\/api\/?$/, '').replace(/\/$/, '');
  return `${apiOrigin}/api/auth/google/redirect?role=${encodeURIComponent(role)}`;
}

export default function GoogleAuthLink({ role = 'seeker' }) {
  const { t } = useTranslation();
  return (
    <motion.a className="button-secondary h-12 w-full" href={googleRedirectUrl(role)} whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.15 }}>
      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.35 12.2c0-.68-.06-1.36-.18-2.02H12v3.83h5.24a4.48 4.48 0 0 1-1.94 2.94v2.44h3.14c1.84-1.69 2.91-4.18 2.91-7.19Z"/><path fill="#34A853" d="M12 21.5c2.62 0 4.82-.87 6.43-2.35l-3.14-2.44c-.87.58-1.98.93-3.29.93-2.53 0-4.68-1.71-5.45-4.01H3.31v2.51A9.5 9.5 0 0 0 12 21.5Z"/><path fill="#FBBC05" d="M6.55 13.63a5.71 5.71 0 0 1 0-3.26V7.86H3.31a9.5 9.5 0 0 0 0 8.28l3.24-2.51Z"/><path fill="#EA4335" d="M12 6.36c1.38 0 2.62.47 3.59 1.42l2.69-2.69A9.17 9.17 0 0 0 12 2.5a9.5 9.5 0 0 0-8.69 5.36l3.24 2.51c.77-2.3 2.92-4.01 5.45-4.01Z"/></svg>
      {t('auth.google')}
    </motion.a>
  );
}
