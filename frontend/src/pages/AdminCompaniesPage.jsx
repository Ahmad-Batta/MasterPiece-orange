import AdminAccountsManagement from './AdminAccountsManagement';

export default function AdminCompaniesPage({ providerType }) {
  return <AdminAccountsManagement view="companies" providerType={providerType} />;
}
