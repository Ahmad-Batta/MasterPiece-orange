import SeekerSettingsPage from './SeekerSettingsPage';
import './CompanySettingsPage.css';

export default function CompanySettingsPage() {
  return (
    <div className="company-settings min-w-0">
      <SeekerSettingsPage role="company" />
    </div>
  );
}
