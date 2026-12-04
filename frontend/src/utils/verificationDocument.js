import api from '../api/axios';

export async function downloadVerificationDocument(companyId) {
  const { data } = await api.get(`/admin/companies/${companyId}/verification-document`, { responseType: 'blob' });
  const extension = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' }[data.type];
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = extension ? `verification-document.${extension}` : 'verification-document';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
