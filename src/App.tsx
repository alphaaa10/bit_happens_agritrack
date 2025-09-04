import React, { useState } from 'react';
import { UserRole } from './types';
import { RoleSelection } from './components/RoleSelection';
import { FarmerDashboard } from './components/farmer/FarmerDashboard';
import { DistributorDashboard } from './components/distributor/DistributorDashboard';
import { RetailerDashboard } from './components/retailer/RetailerDashboard';
import { ConsumerScan } from './components/consumer/ConsumerScan';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { DataManager } from './utils/dataManager';

function App() {
  const [currentRole, setCurrentRole] = useState<UserRole | null>(null);

  React.useEffect(() => {
    DataManager.initializeData();

    // Check for URL parameters for direct access
    const urlParams = new URLSearchParams(window.location.search);
    const batchParam = urlParams.get('batch');
    if (batchParam) {
      setCurrentRole('consumer');
    }
  }, []);

  const handleRoleSelect = (role: UserRole) => {
    setCurrentRole(role);
  };

  const handleBack = () => {
    setCurrentRole(null);
    // Clear URL parameters when going back
    window.history.replaceState({}, document.title, window.location.pathname);
  };

  const getInitialBatchId = () => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('batch') || undefined;
  };

  if (!currentRole) {
    return <RoleSelection onRoleSelect={handleRoleSelect} />;
  }

  switch (currentRole) {
    case 'farmer':
      return <FarmerDashboard onBack={handleBack} />;
    case 'distributor':
      return <DistributorDashboard onBack={handleBack} />;
    case 'retailer':
      return <RetailerDashboard onBack={handleBack} />;
    case 'consumer':
      return <ConsumerScan onBack={handleBack} initialBatchId={getInitialBatchId()} />;
    case 'admin':
      return <AdminDashboard onBack={handleBack} />;
    default:
      return <RoleSelection onRoleSelect={handleRoleSelect} />;
  }
}

export default App;